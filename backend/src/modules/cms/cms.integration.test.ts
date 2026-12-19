import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import request from "supertest";
import { afterAll, beforeEach, describe, expect, it } from "vitest";
import { app } from "../../app";
import { User } from "../../models";
import { hashPassword } from "../../utils/security";
import { resetCmsSeedStateForTests } from "./cms.seed";

const testMediaDir = fs.mkdtempSync(path.join(os.tmpdir(), "skillbarter-cms-test-"));
process.env.MEDIA_STORAGE_DIR = testMediaDir;

// Minimal valid 1x1 PNG buffer
const VALID_PNG_BYTES = Buffer.from([
  0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a,
  0x00, 0x00, 0x00, 0x0d, 0x49, 0x48, 0x44, 0x52,
  0x00, 0x00, 0x00, 0x01, 0x00, 0x00, 0x00, 0x01,
  0x08, 0x06, 0x00, 0x00, 0x00, 0x1f, 0x15, 0xc4,
  0x89, 0x00, 0x00, 0x00, 0x0a, 0x49, 0x44, 0x41,
  0x54, 0x78, 0x9c, 0x63, 0x00, 0x01, 0x00, 0x00,
  0x05, 0x00, 0x01, 0x0d, 0x0a, 0x2d, 0xb4, 0x00,
  0x00, 0x00, 0x00, 0x49, 0x45, 0x4e, 0x44, 0xae,
  0x42, 0x60, 0x82,
]);

const VALID_PDF_BYTES = Buffer.from("%PDF-1.4\n1 0 obj\n<<>>\nendobj\ntrailer\n<<>>\n%%EOF\n");

async function createAndSignInRole(
  role: "user" | "content_admin" | "publisher" | "hr_admin" | "support_admin" | "admin" | "owner",
  email: string
) {
  const password = "CmsPassword123";
  const passwordHash = await hashPassword(password);
  const user = await User.create({
    email,
    passwordHash,
    displayName: `${role.replace("_", " ")} tester`,
    role,
    isEmailVerified: true,
    onboardingCompleted: true,
  });

  const loginRes = await request(app).post("/api/v1/auth/login").send({ email, password });
  expect(loginRes.status).toBe(200);
  return {
    user,
    token: loginRes.body.data.accessToken as string,
  };
}

describe("CMS Backend Integration, RBAC & Workflows", () => {
  beforeEach(() => {
    resetCmsSeedStateForTests();
  });

  afterAll(() => {
    fs.rmSync(testMediaDir, { recursive: true, force: true });
  });

  it("serves baseline public CMS pages with honest zero-fake-testimonial defaults", async () => {
    const slugs = ["home", "about", "services", "blog", "careers", "contact", "clients", "testimonials", "faq", "privacy-policy", "terms-of-service"];
    for (const slug of slugs) {
      const res = await request(app).get(`/api/v1/cms/pages/${slug}`);
      expect(res.status).toBe(200);
      expect(res.body.data.page.slug).toBe(slug);
      expect(res.body.data.page.status).toBe("PUBLISHED");
    }

    const testimonialsRes = await request(app).get("/api/v1/cms/testimonials");
    expect(testimonialsRes.status).toBe(200);
    expect(testimonialsRes.body.data.items).toEqual([]);

    const clientsRes = await request(app).get("/api/v1/cms/clients");
    expect(clientsRes.status).toBe(200);
    expect(clientsRes.body.data.items).toEqual([]);
  });

  it("enforces strict RBAC across content_admin, publisher, hr_admin, support_admin, owner, and ordinary users", async () => {
    const [member, contentAdmin, publisher, hrAdmin, supportAdmin, owner] = await Promise.all([
      createAndSignInRole("user", "member@cms.test"),
      createAndSignInRole("content_admin", "content@cms.test"),
      createAndSignInRole("publisher", "publisher@cms.test"),
      createAndSignInRole("hr_admin", "hr@cms.test"),
      createAndSignInRole("support_admin", "support@cms.test"),
      createAndSignInRole("owner", "owner@cms.test"),
    ]);

    // Unauthenticated & ordinary user denied by default
    expect((await request(app).get("/api/v1/cms/admin/dashboard")).status).toBe(401);
    expect(
      (await request(app).get("/api/v1/cms/admin/dashboard").set("Authorization", `Bearer ${member.token}`)).status
    ).toBe(403);

    // Content admin creates a draft page, cannot publish or view HR/enquiries
    const createPageRes = await request(app)
      .post("/api/v1/cms/admin/pages")
      .set("Authorization", `Bearer ${contentAdmin.token}`)
      .send({
        slug: "workshop-guide",
        title: "Workshop Collaboration Guide",
        pageType: "custom",
        summary: "How cohorts organize group skill swaps",
        sections: [
          {
            id: "wg-hero",
            type: "hero",
            title: "Workshop Guide",
            body: "<p>Safe body</p><script>alert(1)</script>",
            visible: true,
            order: 0,
            backgroundStyle: "light",
          },
        ],
      });
    expect(createPageRes.status).toBe(201);
    const pageId = createPageRes.body.data.page.id as string;
    expect(createPageRes.body.data.page.sections[0].body).not.toContain("<script>");

    // Draft is NOT visible publicly
    expect((await request(app).get("/api/v1/cms/pages/workshop-guide")).status).toBe(404);
    // Content admin CAN preview draft, anonymous visitor CANNOT
    expect((await request(app).get("/api/v1/cms/pages/workshop-guide?preview=true")).status).toBe(404);
    expect(
      (
        await request(app)
          .get("/api/v1/cms/pages/workshop-guide?preview=true")
          .set("Authorization", `Bearer ${contentAdmin.token}`)
      ).status
    ).toBe(200);

    // Content admin CANNOT publish, HR-manage, or view enquiries
    expect(
      (
        await request(app)
          .post(`/api/v1/cms/admin/pages/${pageId}/publish`)
          .set("Authorization", `Bearer ${contentAdmin.token}`)
          .send({ action: "publish" })
      ).status
    ).toBe(403);
    expect(
      (await request(app).get("/api/v1/cms/admin/careers/applications").set("Authorization", `Bearer ${contentAdmin.token}`))
        .status
    ).toBe(403);
    expect(
      (await request(app).get("/api/v1/cms/admin/enquiries").set("Authorization", `Bearer ${contentAdmin.token}`)).status
    ).toBe(403);

    // Publisher CAN publish, CANNOT edit/delete pages or access HR/enquiries
    expect(
      (
        await request(app)
          .post("/api/v1/cms/admin/pages")
          .set("Authorization", `Bearer ${publisher.token}`)
          .send({ slug: "nope", title: "Nope", sections: [] })
      ).status
    ).toBe(403);
    expect(
      (
        await request(app)
          .post(`/api/v1/cms/admin/pages/${pageId}/publish`)
          .set("Authorization", `Bearer ${publisher.token}`)
          .send({ action: "publish" })
      ).status
    ).toBe(200);

    // Published page is now public
    const publicRes = await request(app).get("/api/v1/cms/pages/workshop-guide");
    expect(publicRes.status).toBe(200);
    expect(publicRes.body.data.page.title).toBe("Workshop Collaboration Guide");

    // Archive hides the page publicly again
    const archiveRes = await request(app)
      .post(`/api/v1/cms/admin/pages/${pageId}/publish`)
      .set("Authorization", `Bearer ${publisher.token}`)
      .send({ action: "archive" });
    expect(archiveRes.status).toBe(200);
    expect((await request(app).get("/api/v1/cms/pages/workshop-guide")).status).toBe(404);

    // HR admin & Support admin isolation
    expect(
      (await request(app).get("/api/v1/cms/admin/enquiries").set("Authorization", `Bearer ${hrAdmin.token}`)).status
    ).toBe(403);
    expect(
      (await request(app).get("/api/v1/cms/admin/careers/applications").set("Authorization", `Bearer ${supportAdmin.token}`))
        .status
    ).toBe(403);

    // Owner can grant support_admin role to member
    const promoteRes = await request(app)
      .patch(`/api/v1/admin/users/${member.user._id.toString()}`)
      .set("Authorization", `Bearer ${owner.token}`)
      .send({ role: "support_admin" });
    expect(promoteRes.status).toBe(200);
    expect(promoteRes.body.data.user.role).toBe("support_admin");
  });

  it("handles media uploads safely, blocks spoofed files, and supports full HR careers & support enquiry workflows", async () => {
    const [contentAdmin, hrAdmin, supportAdmin, publisher] = await Promise.all([
      createAndSignInRole("content_admin", "media-content@cms.test"),
      createAndSignInRole("hr_admin", "talent-hr@cms.test"),
      createAndSignInRole("support_admin", "inbox-support@cms.test"),
      createAndSignInRole("publisher", "pub-mod@cms.test"),
    ]);

    // Upload valid PNG
    const validUpload = await request(app)
      .post("/api/v1/cms/admin/media/upload")
      .set("Authorization", `Bearer ${contentAdmin.token}`)
      .field("category", "hero")
      .field("altText", "Hero banner")
      .attach("file", VALID_PNG_BYTES, { filename: "hero.png", contentType: "image/png" });
    expect(validUpload.status).toBe(201);
    const asset = validUpload.body.data.asset;
    expect(asset.width).toBe(1);
    expect(asset.height).toBe(1);

    const mediaGet = await request(app).get(asset.url);
    expect(mediaGet.status).toBe(200);
    expect(mediaGet.headers["content-type"]).toBe("image/png");

    // Reject disguised HTML/SVG upload
    const badUpload = await request(app)
      .post("/api/v1/cms/admin/media/upload")
      .set("Authorization", `Bearer ${contentAdmin.token}`)
      .attach("file", Buffer.from("<svg onload=alert(1)></svg>"), {
        filename: "fake.png",
        contentType: "image/png",
      });
    expect(badUpload.status).toBe(400);

    // HR creates & publishes a job opening
    const careerCreate = await request(app)
      .post("/api/v1/cms/admin/careers")
      .set("Authorization", `Bearer ${hrAdmin.token}`)
      .send({
        slug: "fullstack-engineer",
        title: "Full-Stack TypeScript Engineer",
        department: "Engineering",
        location: "Remote",
        employmentType: "full_time",
        summary: "Build resilient SkillBarter APIs and Next.js experiences.",
        description: "<p>Lead architecture across Express, MongoDB, and Next.js App Router.</p>",
        requirements: ["TypeScript", "React", "MongoDB"],
      });
    expect(careerCreate.status).toBe(201);
    const careerId = careerCreate.body.data.career.id as string;

    const careerPublish = await request(app)
      .post(`/api/v1/cms/admin/careers/${careerId}/publish`)
      .set("Authorization", `Bearer ${hrAdmin.token}`)
      .send({ action: "publish" });
    expect(careerPublish.status).toBe(200);

    // Applicant submits application + PDF resume
    const applyRes = await request(app)
      .post("/api/v1/cms/careers/fullstack-engineer/apply")
      .field("fullName", "Asha Rao")
      .field("email", "asha@example.com")
      .field("phone", "+919876543210")
      .field("linkedinUrl", "https://linkedin.com/in/asha")
      .field("relevantExperience", "4 years building React and Node.js applications.")
      .field("coverLetter", "Excited to contribute to equitable peer learning infrastructure.")
      .attach("resume", VALID_PDF_BYTES, { filename: "asha-resume.pdf", contentType: "application/pdf" });
    expect(applyRes.status).toBe(201);
    const applicationId = applyRes.body.data.applicationId as string;

    // Duplicate email rejected
    const dupApply = await request(app)
      .post("/api/v1/cms/careers/fullstack-engineer/apply")
      .field("fullName", "Asha Rao")
      .field("email", "asha@example.com")
      .field("phone", "+919876543210")
      .field("relevantExperience", "4 years building React and Node.js applications.")
      .field("coverLetter", "Second attempt should fail cleanly.")
      .attach("resume", VALID_PDF_BYTES, { filename: "asha-resume.pdf", contentType: "application/pdf" });
    expect(dupApply.status).toBe(409);

    // HR lists applications, downloads private resume cleanly, and notes/shortlists candidate
    const appsList = await request(app)
      .get("/api/v1/cms/admin/careers/applications")
      .set("Authorization", `Bearer ${hrAdmin.token}`);
    expect(appsList.status).toBe(200);
    expect(appsList.body.data).toHaveLength(1);
    const resumeAssetId = appsList.body.data[0].resumeAssetId as string;

    // Private resume is blocked via public media endpoint
    expect((await request(app).get(`/api/v1/cms/media/${resumeAssetId}`)).status).toBe(403);

    // Authenticated HR admin downloads resume
    const resumeDownload = await request(app)
      .get(`/api/v1/cms/admin/careers/applications/${applicationId}/resume`)
      .set("Authorization", `Bearer ${hrAdmin.token}`);
    expect(resumeDownload.status).toBe(200);
    expect(resumeDownload.headers["content-type"]).toBe("application/pdf");

    const updateApp = await request(app)
      .patch(`/api/v1/cms/admin/careers/applications/${applicationId}`)
      .set("Authorization", `Bearer ${hrAdmin.token}`)
      .send({ status: "SHORTLISTED", note: "Strong Next.js architecture fit", notifyApplicant: false });
    expect(updateApp.status).toBe(200);
    expect(updateApp.body.data.application.status).toBe("SHORTLISTED");

    // Support enquiry honeypot vs valid flow
    const spamRes = await request(app)
      .post("/api/v1/cms/contact")
      .send({
        name: "Bot",
        email: "bot@example.com",
        subject: "Spam",
        category: "general",
        message: "This has a filled honeypot field.",
        websiteHoneypot: "http://spam.test",
      });
    expect(spamRes.status).toBe(400);

    const enquiryRes = await request(app)
      .post("/api/v1/cms/contact")
      .send({
        name: "Karthik Nair",
        email: "karthik@example.com",
        subject: "University Partnership Enquiry",
        category: "partnerships",
        message: "We would love to pilot SkillBarter across our engineering student club.",
      });
    expect(enquiryRes.status).toBe(201);
    const enquiryId = enquiryRes.body.data.enquiryId as string;

    const enquiryUpdate = await request(app)
      .patch(`/api/v1/cms/admin/enquiries/${enquiryId}`)
      .set("Authorization", `Bearer ${supportAdmin.token}`)
      .send({ status: "IN_PROGRESS", note: "Scheduled intro call with campus coordinator." });
    expect(enquiryUpdate.status).toBe(200);
    expect(enquiryUpdate.body.data.enquiry.status).toBe("IN_PROGRESS");

    // Testimonial moderation flow
    const submitTesti = await request(app)
      .post("/api/v1/cms/testimonials")
      .send({
        authorName: "Meera Patel",
        authorRole: "Product Designer",
        company: "Studio",
        rating: 5,
        quote: "Exchanged Figma portfolio critiques for TypeScript mentoring cleanly.",
      });
    expect(submitTesti.status).toBe(201);
    const testiId = submitTesti.body.data.testimonial.id as string;

    // Pending testimonial stays hidden publicly
    expect((await request(app).get("/api/v1/cms/testimonials")).body.data.items).toHaveLength(0);

    // Publisher approves -> visible publicly
    const approveTesti = await request(app)
      .patch(`/api/v1/cms/admin/testimonials/${testiId}`)
      .set("Authorization", `Bearer ${publisher.token}`)
      .send({ status: "APPROVED", showOnHomepage: true });
    expect(approveTesti.status).toBe(200);
    expect((await request(app).get("/api/v1/cms/testimonials")).body.data.items).toHaveLength(1);
  });

  it("supports non-destructive draft editing, preview, and publication on the live homepage", async () => {
    const contentAdmin = await createAndSignInRole("content_admin", "home-content@example.com");
    const publisher = await createAndSignInRole("publisher", "home-publisher@example.com");

    const pagesRes = await request(app)
      .get("/api/v1/cms/admin/pages")
      .set("Authorization", `Bearer ${contentAdmin.token}`);
    expect(pagesRes.status).toBe(200);
    const homePage = (pagesRes.body.data as Array<{ id: string; slug: string; sections: Array<{ id: string; title: string }> }>).find(
      (p) => p.slug === "home"
    )!;
    const firstSection = homePage.sections[0]!;
    const originalHeading = firstSection.title;

    // Save draft change without altering live published homepage
    const draftRes = await request(app)
      .patch(`/api/v1/cms/admin/pages/${homePage.id}`)
      .set("Authorization", `Bearer ${contentAdmin.token}`)
      .send({
        saveAsDraft: true,
        sections: [{ ...firstSection, title: "Draft Homepage Headline" }, ...homePage.sections.slice(1)],
      });
    expect(draftRes.status).toBe(200);
    expect(draftRes.body.data.page.hasPendingDraft).toBe(true);

    // Public sees original heading; authorized preview sees draft heading
    const liveBefore = await request(app).get("/api/v1/cms/pages/home");
    expect(liveBefore.status).toBe(200);
    expect(liveBefore.body.data.page.sections[0].title).toBe(originalHeading);

    const previewRes = await request(app)
      .get("/api/v1/cms/pages/home?preview=true")
      .set("Authorization", `Bearer ${contentAdmin.token}`);
    expect(previewRes.status).toBe(200);
    expect(previewRes.body.data.page.sections[0].title).toBe("Draft Homepage Headline");

    // Publisher publishes -> live homepage shows new heading
    const pubRes = await request(app)
      .post(`/api/v1/cms/admin/pages/${homePage.id}/publish`)
      .set("Authorization", `Bearer ${publisher.token}`)
      .send({ action: "publish" });
    expect(pubRes.status).toBe(200);
    expect(pubRes.body.data.page.hasPendingDraft).toBe(false);

    const liveAfter = await request(app).get("/api/v1/cms/pages/home");
    expect(liveAfter.status).toBe(200);
    expect(liveAfter.body.data.page.sections[0].title).toBe("Draft Homepage Headline");
  });
});
