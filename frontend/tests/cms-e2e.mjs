import assert from "node:assert/strict";
import { chromium } from "playwright";

const BASE_URL = (process.env.BASE_URL || "http://127.0.0.1:3006").replace(/\/+$/, "");
const API_URL = (process.env.BACKEND_API_URL || "http://127.0.0.1:4005").replace(/\/+$/, "");

async function signInRoleUser(email) {
  const res = await fetch(`${API_URL}/api/v1/auth/login`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email, password: "E2eCmsPassword123!" }),
  });
  assert.equal(res.status, 200, `Failed to sign in ${email}`);
  const body = await res.json();
  return body.data;
}

const browser = await chromium.launch({
  headless: true,
  args: ["--disable-gpu"],
});

try {
  // Sign in pre-seeded in-memory DB test accounts via real /api/v1/auth/login
  const [memberCreds, contentCreds, publisherCreds, supportCreds] = await Promise.all([
    signInRoleUser("e2e-member@cms.local"),
    signInRoleUser("e2e-content@cms.local"),
    signInRoleUser("e2e-publisher@cms.local"),
    signInRoleUser("e2e-support@cms.local"),
  ]);

  // 1. All 10 core pages respond with 200 and expected headings
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 800 } });
  const page = await ctx.newPage();

  for (const [path, headingRegex] of [
    ["/", /Teach what you know/i],
    ["/about", /Equitable knowledge exchange|About SkillBarter/i],
    ["/services", /Services|Purpose-built tools/i],
    ["/blog", /Practical perspectives|Blog/i],
    ["/careers", /Help build the infrastructure|Careers/i],
    ["/contact", /Get in touch|Contact Us/i],
    ["/clients", /Clients, Partners/i],
    ["/testimonials", /Real experiences|Testimonials/i],
    ["/faq", /Answers to common questions|Frequently Asked Questions/i],
    ["/privacy-policy", /Privacy Policy/i],
    ["/terms-of-service", /Terms of Service/i],
  ]) {
    const res = await page.goto(`${BASE_URL}${path}`, { waitUntil: "domcontentloaded" });
    assert.equal(res?.status(), 200, `Expected HTTP 200 on ${path}`);
    await page.getByRole("heading", { name: headingRegex }).first().waitFor({ state: "visible", timeout: 10000 });
  }
  console.log("PASS: All 10 public CMS-backed website pages rendered cleanly.");

  // 2. Contact form UI submission -> persisted -> visible to Support Admin in /admin/cms
  await page.goto(`${BASE_URL}/contact`, { waitUntil: "domcontentloaded" });
  await page.getByLabel("Full Name *").fill("Priya Sharma");
  await page.getByLabel("Email Address *").fill("priya.e2e@example.com");
  await page.getByLabel("Subject *").fill("E2E Partnership Request");
  await page.getByLabel("Message *").fill("Hello SkillBarter team, testing live CMS enquiry persistence end-to-end.");
  await page.getByRole("button", { name: "Submit Enquiry" }).click();
  await page.getByText("Enquiry Received").waitFor({ state: "visible", timeout: 10000 });

  // 3. Testimonial submission -> hidden publicly -> approved by Publisher -> visible publicly
  await page.goto(`${BASE_URL}/testimonials`, { waitUntil: "domcontentloaded" });
  await page.getByLabel("Your Name *").fill("Rohan E2E");
  await page.getByLabel("Your Role / Discipline *").fill("UI Mentor");
  await page.getByLabel("Summary Quote *").fill("Matched with an awesome TypeScript mentor within ten minutes!");
  await page.getByRole("button", { name: "Submit Testimonial for Review" }).click();
  await page.getByText("submitted for moderation").waitFor({ state: "visible", timeout: 10000 });
  await page.reload({ waitUntil: "domcontentloaded" });
  assert.equal(await page.getByText("Rohan E2E").count(), 0, "Pending testimonial must remain hidden publicly");
  await ctx.close();

  // 4. Content Admin creates draft page -> anonymous visitor gets 404 -> Publisher publishes -> visible -> Archive hides
  const contentCtx = await browser.newContext({ viewport: { width: 1280, height: 800 } });
  const contentPage = await contentCtx.newPage();
  await contentPage.goto(`${BASE_URL}/login`, { waitUntil: "domcontentloaded" });
  await contentPage.evaluate((token) => localStorage.setItem("skillbarter_token", token), contentCreds.accessToken);
  await contentPage.goto(`${BASE_URL}/admin/cms`, { waitUntil: "domcontentloaded" });
  await contentPage.getByRole("button", { name: "Pages & Legal" }).click();
  await contentPage.getByRole("button", { name: "New" }).click();
  await contentPage.getByLabel("New page title").fill("Community Playbook");
  await contentPage.getByLabel("New page URL slug").fill("community-playbook");
  await contentPage.getByRole("button", { name: "Create" }).click();
  await contentPage.getByText('Page "Community Playbook" created as Draft.').waitFor({ state: "visible", timeout: 10000 });

  // Draft returns 404 to anonymous visitor
  const anonCtx = await browser.newContext();
  const anonPage = await anonCtx.newPage();
  const draftRes = await anonPage.goto(`${BASE_URL}/community-playbook`);
  assert.equal(draftRes?.status(), 404, "Draft CMS page must return 404 publicly");
  await contentCtx.close();

  // Publisher logs in via UI session, approves testimonial, previews & publishes page
  const pubCtx = await browser.newContext({ viewport: { width: 1280, height: 800 } });
  const pubPage = await pubCtx.newPage();
  await pubPage.goto(`${BASE_URL}/login`, { waitUntil: "domcontentloaded" });
  await pubPage.evaluate((token) => localStorage.setItem("skillbarter_token", token), publisherCreds.accessToken);
  await pubPage.goto(`${BASE_URL}/admin/cms`, { waitUntil: "domcontentloaded" });
  await pubPage.getByRole("button", { name: "Pages & Legal" }).click();
  await pubPage.getByRole("button", { name: /Community Playbook/i }).click();
  await pubPage.getByRole("button", { name: "Publish", exact: true }).click();
  await pubPage.getByText("Page status updated to PUBLISHED.").waitFor({ state: "visible", timeout: 10000 });

  // Public visitor now sees Community Playbook!
  const publishedRes = await anonPage.goto(`${BASE_URL}/community-playbook`, { waitUntil: "domcontentloaded" });
  assert.equal(publishedRes?.status(), 200, "Published CMS page must return HTTP 200 publicly");
  await anonPage.getByRole("heading", { name: "Community Playbook" }).first().waitFor({ state: "visible", timeout: 10000 });

  // Archive hides it again!
  await pubPage.getByRole("button", { name: "Archive", exact: true }).click();
  await pubPage.getByText("Page status updated to ARCHIVED.").waitFor({ state: "visible", timeout: 10000 });
  const archivedRes = await anonPage.goto(`${BASE_URL}/community-playbook`);
  assert.equal(archivedRes?.status(), 404, "Archived CMS page must return 404 publicly");

  // Publisher approves Rohan E2E testimonial -> visible on /testimonials!
  await pubPage.getByRole("button", { name: /Clients, Reviews & FAQs/i }).click();
  await pubPage.getByRole("button", { name: /Testimonials Moderation/i }).click();
  await pubPage.getByRole("button", { name: "Approve" }).first().click();
  await pubPage.getByText("Testimonial approved.").waitFor({ state: "visible", timeout: 10000 });

  await anonPage.goto(`${BASE_URL}/testimonials`, { waitUntil: "domcontentloaded" });
  await anonPage.getByText("Matched with an awesome TypeScript mentor within ten minutes!").waitFor({ state: "visible", timeout: 10000 });

  await pubCtx.close();

  // 5. Support Admin sees Priya Sharma enquiry in /admin/cms
  const supCtx = await browser.newContext({ viewport: { width: 1280, height: 800 } });
  const supPage = await supCtx.newPage();
  await supPage.goto(`${BASE_URL}/login`, { waitUntil: "domcontentloaded" });
  await supPage.evaluate((token) => localStorage.setItem("skillbarter_token", token), supportCreds.accessToken);
  await supPage.goto(`${BASE_URL}/admin/cms`, { waitUntil: "domcontentloaded" });
  await supPage.getByRole("button", { name: "Contact Enquiries" }).click();
  await supPage.getByText("E2E Partnership Request").waitFor({ state: "visible", timeout: 10000 });
  await supCtx.close();

  // 6. Ordinary member redirected away from /admin/cms
  const memCtx = await browser.newContext({ viewport: { width: 1280, height: 800 } });
  const memPage = await memCtx.newPage();
  await memPage.goto(`${BASE_URL}/login`, { waitUntil: "domcontentloaded" });
  await memPage.evaluate((token) => localStorage.setItem("skillbarter_token", token), memberCreds.accessToken);
  await memPage.goto(`${BASE_URL}/admin/cms`, { waitUntil: "domcontentloaded" });
  await memPage.waitForURL((u) => u.pathname === "/dashboard", { timeout: 10000 });
  await memCtx.close();
  await anonCtx.close();

  // 7. Homepage non-destructive Save Draft -> Preview -> Publish -> Live Refresh verification
  const ownerCreds = await signInRoleUser("e2e-owner@cms.local");
  const homeAdminCtx = await browser.newContext({ viewport: { width: 1280, height: 800 } });
  const homeAdminPage = await homeAdminCtx.newPage();
  await homeAdminPage.goto(`${BASE_URL}/login`, { waitUntil: "domcontentloaded" });
  await homeAdminPage.evaluate((token) => localStorage.setItem("skillbarter_token", token), ownerCreds.accessToken);
  await homeAdminPage.goto(`${BASE_URL}/admin/cms`, { waitUntil: "domcontentloaded" });
  await homeAdminPage.getByRole("button", { name: "Pages & Legal" }).click();
  await homeAdminPage.getByRole("button", { name: /Teach what you know.*PUBLISHED/i }).click();
  await homeAdminPage.getByLabel("Page Title").waitFor({ state: "visible", timeout: 10000 });
  const headingInput = homeAdminPage.getByLabel("Heading").first();
  await headingInput.fill("Dynamic Skill Exchange Headline");
  await homeAdminPage.getByRole("button", { name: "Save Draft" }).click();
  await homeAdminPage.getByText(/Draft changes saved/i).waitFor({ state: "visible", timeout: 10000 });

  // Live homepage must still display the original heading until published
  const liveBeforeCtx = await browser.newContext();
  const liveBeforePage = await liveBeforeCtx.newPage();
  await liveBeforePage.goto(`${BASE_URL}/`, { waitUntil: "domcontentloaded" });
  assert.equal(await liveBeforePage.getByText("Dynamic Skill Exchange Headline").count(), 0, "Staged homepage draft must not leak before Publish");

  // Authorized admin preview displays draft heading + banner
  await homeAdminPage.goto(`${BASE_URL}/?preview=true`, { waitUntil: "domcontentloaded" });
  await homeAdminPage.getByText("CMS Preview Mode").waitFor({ state: "visible", timeout: 10000 });
  await homeAdminPage.getByRole("heading", { name: "Dynamic Skill Exchange Headline" }).waitFor({ state: "visible", timeout: 10000 });

  // Publish -> live homepage displays updated heading across reloads
  await homeAdminPage.goto(`${BASE_URL}/admin/cms`, { waitUntil: "domcontentloaded" });
  await homeAdminPage.getByRole("button", { name: "Pages & Legal" }).click();
  await homeAdminPage.getByRole("button", { name: /Teach what you know.*PUBLISHED/i }).click();
  await homeAdminPage.getByRole("button", { name: "Publish", exact: true }).click();
  await homeAdminPage.getByText("Page status updated to PUBLISHED.").waitFor({ state: "visible", timeout: 10000 });

  await liveBeforePage.goto(`${BASE_URL}/`, { waitUntil: "domcontentloaded" });
  await liveBeforePage.getByRole("heading", { name: "Dynamic Skill Exchange Headline" }).waitFor({ state: "visible", timeout: 10000 });
  await liveBeforePage.reload({ waitUntil: "domcontentloaded" });
  await liveBeforePage.getByRole("heading", { name: "Dynamic Skill Exchange Headline" }).waitFor({ state: "visible", timeout: 10000 });

  // Edit & publish a second time back to original heading
  await homeAdminPage.goto(`${BASE_URL}/admin/cms`, { waitUntil: "domcontentloaded" });
  await homeAdminPage.getByRole("button", { name: "Pages & Legal" }).click();
  await homeAdminPage.getByRole("button", { name: /Teach what you know.*PUBLISHED/i }).click();
  await homeAdminPage.getByLabel("Page Title").waitFor({ state: "visible", timeout: 10000 });
  await homeAdminPage.getByLabel("Heading").first().fill("Teach what you know.\nLearn what you need.");
  await homeAdminPage.getByRole("button", { name: "Publish", exact: true }).click();
  await homeAdminPage.getByText("Page status updated to PUBLISHED.").waitFor({ state: "visible", timeout: 10000 });

  await liveBeforePage.goto(`${BASE_URL}/`, { waitUntil: "domcontentloaded" });
  await liveBeforePage.getByRole("heading", { name: /Teach what you know/i }).waitFor({ state: "visible", timeout: 10000 });

  await liveBeforeCtx.close();
  await homeAdminCtx.close();

  console.log("PASS: Full end-to-end CMS browser workflows & RBAC verification passed.");
} finally {
  await browser.close();
}
