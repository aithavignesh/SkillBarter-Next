import mongoose from "mongoose";
import { hasCmsPermission, type CareerCreateInput, type CareerUpdateInput } from "@skillbarter/shared";
import {
  BlogPost,
  Career,
  CmsAuditLog,
  CmsPage,
  ContactEnquiry,
  JobApplication,
  MediaAsset,
  ServiceItem,
  Testimonial,
  User,
} from "../../models";
import { env } from "../../config/env";
import { AppError } from "../../middleware/errorHandler";
import { sanitizeRichHtml } from "../../utils/htmlSanitizer";
import { cmsContentService } from "./cms.content.service";
import { ensureInitialCmsData } from "./cms.seed";
import {
  ensureValidObjectId,
  escapeRegex,
  mapApplicationDto,
  mapCareerDto,
  mapEnquiryDto,
  promoteDueScheduledContent,
  recordCmsAudit,
} from "./cms.helpers";
import { escapeHtml } from "../../utils/email";
import { loadMediaBuffer, sendCmsTransactionalEmail, triggerNextRevalidation } from "./cms.storage";

export class CmsEngagementService {
  // ---------------- CMS DASHBOARD & AUDIT ----------------
  async getDashboardSummary(viewerRole: string) {
    await ensureInitialCmsData();
    await promoteDueScheduledContent();

    const canSeeCareers = hasCmsPermission(viewerRole, "cms:careers:manage");
    const canSeeEnquiries = hasCmsPermission(viewerRole, "cms:enquiries:manage");

    const [
      totalPages,
      publishedPages,
      draftPages,
      scheduledPages,
      archivedPages,
      totalBlogPosts,
      publishedBlogPosts,
      activeJobs,
      totalApplications,
      pendingEnquiries,
      pendingTestimonials,
      totalMediaAssets,
      recentPages,
      recentPosts,
      recentServices,
      recentLogs,
    ] = await Promise.all([
      CmsPage.countDocuments({ deletedAt: null }),
      CmsPage.countDocuments({ status: "PUBLISHED", deletedAt: null }),
      CmsPage.countDocuments({ status: { $in: ["DRAFT", "IN_REVIEW"] }, deletedAt: null }),
      CmsPage.countDocuments({ status: "SCHEDULED", deletedAt: null }),
      CmsPage.countDocuments({ status: "ARCHIVED", deletedAt: null }),
      BlogPost.countDocuments({ deletedAt: null }),
      BlogPost.countDocuments({ status: "PUBLISHED", deletedAt: null }),
      Career.countDocuments({ status: "PUBLISHED", deletedAt: null }),
      canSeeCareers ? JobApplication.countDocuments() : Promise.resolve(0),
      canSeeEnquiries ? ContactEnquiry.countDocuments({ status: { $in: ["NEW", "IN_PROGRESS"] } }) : Promise.resolve(0),
      Testimonial.countDocuments({ status: "PENDING", deletedAt: null }),
      MediaAsset.countDocuments({ deletedAt: null, isPrivate: false }),
      CmsPage.find({ deletedAt: null }).sort({ updatedAt: -1 }).limit(4).select("title status updatedAt").lean(),
      BlogPost.find({ deletedAt: null }).sort({ updatedAt: -1 }).limit(4).select("title status updatedAt").lean(),
      ServiceItem.find({ deletedAt: null }).sort({ updatedAt: -1 }).limit(2).select("name status updatedAt").lean(),
      CmsAuditLog.find().sort({ timestamp: -1 }).limit(12).lean(),
    ]);

    const recentlyUpdated = [
      ...recentPages.map((p) => ({
        entityType: "page",
        id: p._id.toString(),
        title: p.title,
        status: p.status,
        updatedAt: p.updatedAt.toISOString(),
      })),
      ...recentPosts.map((p) => ({
        entityType: "blog_post",
        id: p._id.toString(),
        title: p.title,
        status: p.status,
        updatedAt: p.updatedAt.toISOString(),
      })),
      ...recentServices.map((s) => ({
        entityType: "service",
        id: s._id.toString(),
        title: s.name,
        status: s.status,
        updatedAt: s.updatedAt.toISOString(),
      })),
    ]
      .sort((a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime())
      .slice(0, 8);

    return {
      totalPages,
      publishedPages,
      draftPages,
      scheduledPages,
      archivedPages,
      totalBlogPosts,
      publishedBlogPosts,
      activeJobs,
      totalApplications,
      pendingEnquiries,
      pendingTestimonials,
      totalMediaAssets,
      recentlyUpdated,
      recentActivity: recentLogs.map((log) => ({
        id: log._id.toString(),
        actorName: log.actorName,
        action: log.action,
        targetType: log.targetType,
        targetId: log.targetId,
        summary: log.summary,
        timestamp: log.timestamp.toISOString(),
      })),
    };
  }

  async adminListAuditLogs(params: { page?: number; limit?: number; targetType?: string }) {
    const pageNum = Math.max(1, Number(params.page || 1));
    const limit = Math.min(100, Math.max(1, Number(params.limit || 25)));
    const filter: Record<string, unknown> = {};
    if (params.targetType && params.targetType !== "all") filter.targetType = params.targetType;

    const [docs, total] = await Promise.all([
      CmsAuditLog.find(filter).sort({ timestamp: -1 }).skip((pageNum - 1) * limit).limit(limit).lean(),
      CmsAuditLog.countDocuments(filter),
    ]);

    return {
      items: docs.map((log) => ({
        id: log._id.toString(),
        actorName: log.actorName,
        actorRole: log.actorRole,
        action: log.action,
        targetType: log.targetType,
        targetId: log.targetId,
        summary: log.summary,
        timestamp: log.timestamp.toISOString(),
      })),
      meta: { page: pageNum, limit, total, totalPages: Math.ceil(total / limit) },
    };
  }

  // ---------------- CAREERS & JOB APPLICATIONS ----------------
  async listPublicCareers(params: { employmentType?: string; search?: string }) {
    const filter: Record<string, unknown> = { status: "PUBLISHED", deletedAt: null };
    if (params.employmentType && params.employmentType !== "all") {
      filter.employmentType = params.employmentType;
    }
    if (params.search?.trim()) {
      const rx = escapeRegex(params.search.trim().slice(0, 80));
      filter.$or = [
        { title: { $regex: rx, $options: "i" } },
        { department: { $regex: rx, $options: "i" } },
        { location: { $regex: rx, $options: "i" } },
      ];
    }
    const docs = await Career.find(filter).sort({ publishedAt: -1, createdAt: -1 });
    return docs.map(mapCareerDto);
  }

  async getPublicCareerBySlug(slug: string) {
    const doc = await Career.findOne({ slug: slug.trim().toLowerCase(), status: "PUBLISHED", deletedAt: null });
    if (!doc) throw new AppError("Open position not found", 404, "CAREER_NOT_FOUND");
    return mapCareerDto(doc);
  }

  async submitJobApplication(
    slug: string,
    input: {
      fullName: string;
      email: string;
      phone: string;
      linkedinUrl?: string;
      portfolioUrl?: string;
      relevantExperience: string;
      coverLetter: string;
      websiteHoneypot?: string;
    },
    file?: Express.Multer.File,
    ip?: string
  ) {
    if (input.websiteHoneypot && input.websiteHoneypot.trim().length > 0) {
      throw new AppError("Submission rejected", 400, "SPAM_DETECTED");
    }
    if (!file) {
      throw new AppError("Please upload your resume (PDF or DOCX)", 400, "RESUME_REQUIRED");
    }

    const career = await Career.findOne({
      slug: slug.trim().toLowerCase(),
      status: "PUBLISHED",
      deletedAt: null,
    });
    if (!career) {
      throw new AppError("This position is no longer accepting applications", 404, "CAREER_NOT_OPEN");
    }
    if (career.applicationDeadline && career.applicationDeadline.getTime() < Date.now()) {
      throw new AppError("The application deadline for this role has passed", 400, "DEADLINE_PASSED");
    }

    const existing = await JobApplication.findOne({ careerId: career._id, email: input.email.toLowerCase() });
    if (existing) {
      throw new AppError("An application with this email has already been submitted for this role", 409, "DUPLICATE_APPLICATION");
    }

    const resumeAsset = await cmsContentService.uploadMediaAsset(file, {
      category: "resumes",
      isPrivate: true,
      mode: "resume",
      ip,
    });

    const application = await JobApplication.create({
      careerId: career._id,
      careerTitle: career.title,
      fullName: input.fullName,
      email: input.email.toLowerCase(),
      phone: input.phone,
      resumeAssetId: resumeAsset._id,
      resumeFilename: resumeAsset.originalName,
      linkedinUrl: input.linkedinUrl || "",
      portfolioUrl: input.portfolioUrl || "",
      relevantExperience: input.relevantExperience,
      coverLetter: input.coverLetter,
      status: "NEW",
    });

    const confirmationEmailSent = await sendCmsTransactionalEmail({
      to: application.email,
      subject: `Application received: ${career.title} — SkillBarter`,
      text: `Hi ${application.fullName}, we received your application for ${career.title}. Our hiring team will review it and follow up by email.`,
      html: `<p>Hi ${escapeHtml(application.fullName)},</p><p>Thank you for applying for <strong>${escapeHtml(career.title)}</strong> at SkillBarter. Our team has received your resume and application.</p>`,
    });

    if (env.CAREERS_NOTIFICATION_EMAIL) {
      await sendCmsTransactionalEmail({
        to: env.CAREERS_NOTIFICATION_EMAIL,
        subject: `New application: ${career.title} (${application.fullName})`,
        text: `${application.fullName} (${application.email}) applied for ${career.title}. Sign in to the Admin CMS to review.`,
        html: `<p><strong>${escapeHtml(application.fullName)}</strong> (${escapeHtml(application.email)}) applied for <strong>${escapeHtml(career.title)}</strong>.</p>`,
      });
    }

    return {
      applicationId: application._id.toString(),
      status: application.status,
      confirmationEmailSent,
    };
  }

  async adminListCareers() {
    const docs = await Career.find({ deletedAt: null }).sort({ updatedAt: -1 });
    return docs.map(mapCareerDto);
  }

  async adminCreateCareer(actor: { id: string; displayName: string; role: string }, input: CareerCreateInput, ip?: string) {
    const existing = await Career.findOne({ slug: input.slug, deletedAt: null });
    if (existing) throw new AppError("Job slug already exists", 409, "DUPLICATE_SLUG");

    const doc = await Career.create({
      ...input,
      description: sanitizeRichHtml(input.description || ""),
      applicationDeadline: input.applicationDeadline ? new Date(input.applicationDeadline) : undefined,
      status: "DRAFT",
      createdBy: new mongoose.Types.ObjectId(actor.id),
      updatedBy: new mongoose.Types.ObjectId(actor.id),
    });

    await recordCmsAudit({
      actorId: actor.id,
      actorName: actor.displayName,
      actorRole: actor.role,
      action: "CMS_CAREER_CREATED",
      targetType: "career",
      targetId: doc._id.toString(),
      summary: `Created career opening "${doc.title}"`,
      ipAddress: ip,
    });

    return mapCareerDto(doc);
  }

  async adminUpdateCareer(actor: { id: string; displayName: string; role: string }, id: string, input: CareerUpdateInput, ip?: string) {
    const oid = ensureValidObjectId(id, "career");
    const doc = await Career.findOne({ _id: oid, deletedAt: null });
    if (!doc) throw new AppError("Career opening not found", 404, "NOT_FOUND");
    if (input.slug && input.slug !== doc.slug) {
      const conflict = await Career.findOne({ slug: input.slug, _id: { $ne: oid }, deletedAt: null });
      if (conflict) throw new AppError("Another job opening uses this slug", 409, "DUPLICATE_SLUG");
    }

    const patch: Record<string, unknown> = {
      ...input,
      updatedBy: new mongoose.Types.ObjectId(actor.id),
    };
    if (input.description !== undefined) patch.description = sanitizeRichHtml(String(input.description));
    if (input.applicationDeadline === "") patch.applicationDeadline = undefined;
    else if (input.applicationDeadline) patch.applicationDeadline = new Date(String(input.applicationDeadline));

    Object.assign(doc, patch);
    await doc.save();

    await recordCmsAudit({
      actorId: actor.id,
      actorName: actor.displayName,
      actorRole: actor.role,
      action: "CMS_CAREER_UPDATED",
      targetType: "career",
      targetId: doc._id.toString(),
      summary: `Updated career opening "${doc.title}"`,
      ipAddress: ip,
    });

    if (doc.status === "PUBLISHED") void triggerNextRevalidation(["/careers", `/careers/${doc.slug}`]);
    return mapCareerDto(doc);
  }

  async adminPublishCareer(
    actor: { id: string; displayName: string; role: string },
    id: string,
    action: "publish" | "close" | "unpublish" | "archive",
    ip?: string
  ) {
    const oid = ensureValidObjectId(id, "career");
    const doc = await Career.findOne({ _id: oid, deletedAt: null });
    if (!doc) throw new AppError("Career opening not found", 404, "NOT_FOUND");

    doc.status =
      action === "publish"
        ? "PUBLISHED"
        : action === "close"
          ? "CLOSED"
          : action === "archive"
            ? "ARCHIVED"
            : "DRAFT";
    if (action === "publish") doc.publishedAt = new Date();
    doc.updatedBy = new mongoose.Types.ObjectId(actor.id);
    await doc.save();

    await recordCmsAudit({
      actorId: actor.id,
      actorName: actor.displayName,
      actorRole: actor.role,
      action: `CMS_CAREER_${action.toUpperCase()}`,
      targetType: "career",
      targetId: doc._id.toString(),
      summary: `Set career "${doc.title}" to ${doc.status}`,
      ipAddress: ip,
    });

    void triggerNextRevalidation(["/careers", `/careers/${doc.slug}`]);
    return mapCareerDto(doc);
  }

  async adminDeleteCareer(actor: { id: string; displayName: string; role: string }, id: string, ip?: string) {
    const oid = ensureValidObjectId(id, "career");
    const doc = await Career.findOne({ _id: oid, deletedAt: null });
    if (!doc) throw new AppError("Career opening not found", 404, "NOT_FOUND");
    doc.deletedAt = new Date();
    doc.status = "ARCHIVED";
    doc.slug = `${doc.slug}-deleted-${Date.now().toString(36)}`;
    await doc.save();
    await recordCmsAudit({
      actorId: actor.id,
      actorName: actor.displayName,
      actorRole: actor.role,
      action: "CMS_CAREER_DELETED",
      targetType: "career",
      targetId: doc._id.toString(),
      summary: `Deleted career opening "${doc.title}"`,
      ipAddress: ip,
    });
    void triggerNextRevalidation(["/careers"]);
  }

  async adminListApplications(params: { careerId?: string; status?: string; search?: string; page?: number; limit?: number }) {
    const pageNum = Math.max(1, Number(params.page || 1));
    const limit = Math.min(100, Math.max(1, Number(params.limit || 20)));
    const filter: Record<string, unknown> = {};
    if (params.careerId && params.careerId !== "all") {
      filter.careerId = ensureValidObjectId(params.careerId, "career");
    }
    if (params.status && params.status !== "all") filter.status = params.status;
    if (params.search?.trim()) {
      const rx = escapeRegex(params.search.trim().slice(0, 80));
      filter.$or = [
        { fullName: { $regex: rx, $options: "i" } },
        { email: { $regex: rx, $options: "i" } },
        { careerTitle: { $regex: rx, $options: "i" } },
      ];
    }

    const [docs, total] = await Promise.all([
      JobApplication.find(filter).sort({ createdAt: -1 }).skip((pageNum - 1) * limit).limit(limit),
      JobApplication.countDocuments(filter),
    ]);

    return {
      items: docs.map(mapApplicationDto),
      meta: { page: pageNum, limit, total, totalPages: Math.ceil(total / limit) },
    };
  }

  async adminUpdateApplication(
    actor: { id: string; displayName: string; role: string },
    id: string,
    input: { status?: string; note?: string; notifyApplicant?: boolean; notificationMessage?: string },
    ip?: string
  ) {
    const oid = ensureValidObjectId(id, "application");
    const appDoc = await JobApplication.findById(oid);
    if (!appDoc) throw new AppError("Job application not found", 404, "NOT_FOUND");

    if (input.status) {
      appDoc.status = input.status as typeof appDoc.status;
    }
    if (input.note?.trim()) {
      appDoc.internalNotes.push({
        note: input.note.trim(),
        authorId: new mongoose.Types.ObjectId(actor.id),
        authorName: actor.displayName,
        createdAt: new Date(),
      });
    }

    let notificationSent = false;
    if (input.notifyApplicant && input.status) {
      const customMsg = input.notificationMessage?.trim()
        ? input.notificationMessage.trim()
        : `Your application status for ${appDoc.careerTitle} has been updated to ${input.status}.`;
      notificationSent = await sendCmsTransactionalEmail({
        to: appDoc.email,
        subject: `Application update: ${appDoc.careerTitle} — SkillBarter`,
        text: `Hi ${appDoc.fullName}, ${customMsg}`,
        html: `<p>Hi ${escapeHtml(appDoc.fullName)},</p><p>${escapeHtml(customMsg)}</p>`,
      });
      if (notificationSent) {
        appDoc.lastNotifiedStatus = appDoc.status;
      }
    }

    await appDoc.save();

    await recordCmsAudit({
      actorId: actor.id,
      actorName: actor.displayName,
      actorRole: actor.role,
      action: "CMS_APPLICATION_UPDATED",
      targetType: "job_application",
      targetId: appDoc._id.toString(),
      summary: `Updated application for "${appDoc.fullName}" -> ${appDoc.status}`,
      details: { notificationSent },
      ipAddress: ip,
    });

    return { application: mapApplicationDto(appDoc), notificationSent };
  }

  async adminDownloadApplicationResume(applicationId: string) {
    const oid = ensureValidObjectId(applicationId, "application");
    const appDoc = await JobApplication.findById(oid);
    if (!appDoc || !appDoc.resumeAssetId) {
      throw new AppError("Resume not found for this application", 404, "RESUME_NOT_FOUND");
    }
    const asset = await MediaAsset.findOne({ _id: appDoc.resumeAssetId, deletedAt: null });
    if (!asset) throw new AppError("Resume asset not found", 404, "RESUME_MISSING");
    const buffer = await loadMediaBuffer(asset.storageProvider, asset.storageKey);
    if (!buffer) throw new AppError("Resume file unavailable in storage", 404, "RESUME_MISSING");
    return { asset, buffer };
  }

  // ---------------- CONTACT ENQUIRIES ----------------
  async submitContactEnquiry(input: {
    name: string;
    email: string;
    phone?: string;
    subject: string;
    category: "general" | "support" | "partnerships" | "enterprise" | "press" | "legal" | "other";
    message: string;
    websiteHoneypot?: string;
  }) {
    if (input.websiteHoneypot && input.websiteHoneypot.trim().length > 0) {
      throw new AppError("Submission rejected", 400, "SPAM_DETECTED");
    }

    const enquiry = await ContactEnquiry.create({
      name: input.name,
      email: input.email.toLowerCase(),
      phone: input.phone || "",
      subject: input.subject,
      category: input.category,
      message: input.message,
      status: "NEW",
    });

    let notificationSent = false;
    if (env.CONTACT_NOTIFICATION_EMAIL) {
      notificationSent = await sendCmsTransactionalEmail({
        to: env.CONTACT_NOTIFICATION_EMAIL,
        subject: `[${enquiry.category.toUpperCase()}] ${enquiry.subject}`,
        text: `From: ${enquiry.name} (${enquiry.email})\nPhone: ${enquiry.phone || "N/A"}\n\n${enquiry.message}`,
        html: `<p><strong>From:</strong> ${escapeHtml(enquiry.name)} (${escapeHtml(enquiry.email)})</p><p><strong>Phone:</strong> ${escapeHtml(enquiry.phone || "N/A")}</p><p>${escapeHtml(enquiry.message)}</p>`,
      });
    }

    return {
      enquiryId: enquiry._id.toString(),
      status: enquiry.status,
      notificationSent,
    };
  }

  async adminListEnquiries(params: { status?: string; category?: string; search?: string; page?: number; limit?: number }) {
    const pageNum = Math.max(1, Number(params.page || 1));
    const limit = Math.min(100, Math.max(1, Number(params.limit || 20)));
    const filter: Record<string, unknown> = {};
    if (params.status && params.status !== "all") filter.status = params.status;
    if (params.category && params.category !== "all") filter.category = params.category;
    if (params.search?.trim()) {
      const rx = escapeRegex(params.search.trim().slice(0, 80));
      filter.$or = [
        { name: { $regex: rx, $options: "i" } },
        { email: { $regex: rx, $options: "i" } },
        { subject: { $regex: rx, $options: "i" } },
        { message: { $regex: rx, $options: "i" } },
      ];
    }

    const [docs, total] = await Promise.all([
      ContactEnquiry.find(filter).sort({ createdAt: -1 }).skip((pageNum - 1) * limit).limit(limit),
      ContactEnquiry.countDocuments(filter),
    ]);

    return {
      items: docs.map(mapEnquiryDto),
      meta: { page: pageNum, limit, total, totalPages: Math.ceil(total / limit) },
    };
  }

  async adminUpdateEnquiry(
    actor: { id: string; displayName: string; role: string },
    id: string,
    input: { status?: string; assignedTo?: string | null; note?: string; replyMessage?: string },
    ip?: string
  ) {
    const oid = ensureValidObjectId(id, "enquiry");
    const doc = await ContactEnquiry.findById(oid);
    if (!doc) throw new AppError("Contact enquiry not found", 404, "NOT_FOUND");

    if (input.status) doc.status = input.status as typeof doc.status;
    if (input.assignedTo === null || input.assignedTo === "") {
      doc.assignedTo = undefined;
      doc.assignedToName = undefined;
    } else if (input.assignedTo) {
      const assigneeOid = ensureValidObjectId(input.assignedTo, "assignee");
      const assignee = await User.findById(assigneeOid).select("displayName role");
      if (!assignee || !["owner", "admin", "support_admin"].includes(assignee.role)) {
        throw new AppError("Enquiries can only be assigned to support or admin staff", 400, "INVALID_ASSIGNEE");
      }
      doc.assignedTo = assignee._id;
      doc.assignedToName = assignee.displayName;
    }

    if (input.note?.trim()) {
      doc.internalNotes.push({
        note: input.note.trim(),
        authorId: new mongoose.Types.ObjectId(actor.id),
        authorName: actor.displayName,
        createdAt: new Date(),
      });
    }

    let replyEmailSent = false;
    if (input.replyMessage?.trim()) {
      replyEmailSent = await sendCmsTransactionalEmail({
        to: doc.email,
        subject: `Re: ${doc.subject} — SkillBarter`,
        text: `Hi ${doc.name},\n\n${input.replyMessage.trim()}\n\n— SkillBarter Support`,
        html: `<p>Hi ${escapeHtml(doc.name)},</p><p>${escapeHtml(input.replyMessage.trim())}</p><p>— SkillBarter Support</p>`,
      });
      if (replyEmailSent) {
        doc.replySentAt = new Date();
        doc.lastReplyMessage = input.replyMessage.trim();
        if (doc.status === "NEW") doc.status = "IN_PROGRESS";
      }
    }

    await doc.save();

    await recordCmsAudit({
      actorId: actor.id,
      actorName: actor.displayName,
      actorRole: actor.role,
      action: "CMS_ENQUIRY_UPDATED",
      targetType: "contact_enquiry",
      targetId: doc._id.toString(),
      summary: `Updated enquiry "${doc.subject}" (${doc.status})`,
      details: { replyEmailSent },
      ipAddress: ip,
    });

    return { enquiry: mapEnquiryDto(doc), replyEmailSent };
  }
}

export const cmsEngagementService = new CmsEngagementService();
