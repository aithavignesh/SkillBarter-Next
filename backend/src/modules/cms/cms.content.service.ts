import crypto from "node:crypto";
import path from "node:path";
import mongoose from "mongoose";
import {
  hasCmsPermission,
  type BlogCategoryInput,
  type BlogPostCreateInput,
  type BlogPostUpdateInput,
  type ClientPartnerCreateInput,
  type ClientPartnerUpdateInput,
  type CmsPageCreateInput,
  type CmsPageUpdateInput,
  type CmsPublishActionInput,
  type CmsSection,
  type FaqCreateInput,
  type FaqUpdateInput,
  type ServiceItemCreateInput,
  type ServiceItemUpdateInput,
  type TestimonialAdminUpdateInput,
  type TestimonialSubmitInput,
} from "@skillbarter/shared";
import {
  BlogCategory,
  BlogPost,
  ClientPartner,
  CmsPage,
  CmsRevision,
  Exchange,
  FaqItem,
  MediaAsset,
  ServiceItem,
  Skill,
  Testimonial,
  User,
} from "../../models";
import { AppError } from "../../middleware/errorHandler";
import { sanitizeRichHtml, estimateReadingTimeMinutes } from "../../utils/htmlSanitizer";
import { ensureInitialCmsData } from "./cms.seed";
import {
  createCmsRevision,
  ensureValidObjectId,
  escapeRegex,
  mapBlogCategoryDto,
  mapBlogPostDto,
  mapClientPartnerDto,
  mapFaqDto,
  mapMediaAssetDto,
  mapPageDto,
  mapRevisionDto,
  mapServiceDto,
  mapTestimonialDto,
  promoteDueScheduledContent,
  recordCmsAudit,
} from "./cms.helpers";
import {
  loadMediaBuffer,
  removeMediaBinary,
  storeMediaBuffer,
  triggerNextRevalidation,
  validateBinaryUpload,
} from "./cms.storage";

function sanitizeSections(sections: CmsSection[]): CmsSection[] {
  return sections.map((section, idx) => ({
    ...section,
    order: section.order ?? idx,
    body: section.body ? sanitizeRichHtml(section.body) : "",
  }));
}

export class CmsContentService {
  // ---------------- PUBLIC SITE / PAGES ----------------
  async getPublicSiteOverview() {
    await ensureInitialCmsData();
    await promoteDueScheduledContent();

    const [navPages, contactPage, totalUsers, totalExchanges, completedExchanges, totalSkills] =
      await Promise.all([
        CmsPage.find({ status: "PUBLISHED", showInNav: true, deletedAt: null })
          .sort({ navOrder: 1, title: 1 })
          .select("slug title pageType navOrder")
          .lean(),
        CmsPage.findOne({ slug: "contact", status: "PUBLISHED", deletedAt: null }).lean(),
        User.countDocuments({ isSuspended: false }),
        Exchange.countDocuments(),
        Exchange.countDocuments({ status: "COMPLETED" }),
        Skill.countDocuments(),
      ]);

    const contactInfoSection = contactPage?.sections?.find((s) => s.type === "contact_info");
    const contactMeta =
      contactInfoSection?.metadata instanceof Map
        ? Object.fromEntries(contactInfoSection.metadata.entries())
        : (contactInfoSection?.metadata as Record<string, string> | undefined) || {};

    return {
      navPages: navPages.map((p) => ({
        slug: p.slug,
        title: p.title,
        pageType: p.pageType,
        href: p.slug === "home" ? "/" : `/${p.slug}`,
      })),
      contact: contactMeta,
      stats: {
        totalUsers,
        totalExchanges,
        completedExchanges,
        totalSkills,
      },
    };
  }

  async getPublicPageBySlug(slug: string, options: { preview?: boolean; viewerRole?: string } = {}) {
    await ensureInitialCmsData();
    await promoteDueScheduledContent();

    const normalizedSlug = slug.trim().toLowerCase();
    const canPreview = Boolean(
      options.preview &&
        (hasCmsPermission(options.viewerRole, "cms:content:edit") ||
          hasCmsPermission(options.viewerRole, "cms:content:publish"))
    );

    const query: Record<string, unknown> = { slug: normalizedSlug, deletedAt: null };
    if (!canPreview) {
      query.status = "PUBLISHED";
    }

    const page = await CmsPage.findOne(query);
    if (!page) {
      throw new AppError("Page not found", 404, "PAGE_NOT_FOUND");
    }
    return mapPageDto(page, { preferDraftSnapshot: canPreview });
  }

  async listAllPublicSlugs() {
    await ensureInitialCmsData();
    await promoteDueScheduledContent();

    const [pages, posts] = await Promise.all([
      CmsPage.find({ status: "PUBLISHED", deletedAt: null }).select("slug updatedAt").lean(),
      BlogPost.find({ status: "PUBLISHED", deletedAt: null }).select("slug updatedAt").lean(),
    ]);

    return {
      pages: pages.map((p) => ({ slug: p.slug, updatedAt: p.updatedAt?.toISOString() })),
      posts: posts.map((p) => ({ slug: p.slug, updatedAt: p.updatedAt?.toISOString() })),
    };
  }

  // ---------------- ADMIN PAGES ----------------
  async adminListPages(params: { status?: string; search?: string; page?: number; limit?: number }) {
    await ensureInitialCmsData();
    await promoteDueScheduledContent();

    const pageNum = Math.max(1, Number(params.page || 1));
    const limit = Math.min(100, Math.max(1, Number(params.limit || 25)));
    const filter: Record<string, unknown> = { deletedAt: null };
    if (params.status && params.status !== "all") filter.status = params.status;
    if (params.search?.trim()) {
      const rx = escapeRegex(params.search.trim().slice(0, 80));
      filter.$or = [{ title: { $regex: rx, $options: "i" } }, { slug: { $regex: rx, $options: "i" } }];
    }

    const [docs, total] = await Promise.all([
      CmsPage.find(filter).sort({ navOrder: 1, updatedAt: -1 }).skip((pageNum - 1) * limit).limit(limit),
      CmsPage.countDocuments(filter),
    ]);

    return {
      items: docs.map((doc) => mapPageDto(doc, { preferDraftSnapshot: true })),
      meta: { page: pageNum, limit, total, totalPages: Math.ceil(total / limit) },
    };
  }

  async adminGetPage(id: string) {
    await ensureInitialCmsData();
    const oid = ensureValidObjectId(id, "page");
    const page = await CmsPage.findOne({ _id: oid, deletedAt: null });
    if (!page) throw new AppError("Page not found", 404, "NOT_FOUND");
    const revisions = await CmsRevision.find({ entityType: "page", entityId: oid })
      .sort({ version: -1 })
      .limit(20)
      .lean();
    return {
      page: mapPageDto(page, { preferDraftSnapshot: true }),
      revisions: revisions.map(mapRevisionDto),
    };
  }

  async adminCreatePage(actor: { id: string; displayName: string; role: string }, input: CmsPageCreateInput, ip?: string) {
    await ensureInitialCmsData();
    const existing = await CmsPage.findOne({ slug: input.slug, deletedAt: null });
    if (existing) throw new AppError("A page with this slug already exists", 409, "DUPLICATE_SLUG");

    const page = await CmsPage.create({
      ...input,
      sections: sanitizeSections(input.sections || []),
      status: "DRAFT",
      createdBy: new mongoose.Types.ObjectId(actor.id),
      updatedBy: new mongoose.Types.ObjectId(actor.id),
    });

    await createCmsRevision({
      entityType: "page",
      entityId: page._id,
      status: page.status,
      summary: "Initial draft created",
      snapshot: mapPageDto(page) as unknown as Record<string, unknown>,
      editorId: actor.id,
      editorName: actor.displayName,
    });

    await recordCmsAudit({
      actorId: actor.id,
      actorName: actor.displayName,
      actorRole: actor.role,
      action: "CMS_PAGE_CREATED",
      targetType: "page",
      targetId: page._id.toString(),
      summary: `Created page "${page.title}" (/${page.slug})`,
      ipAddress: ip,
    });

    return mapPageDto(page);
  }

  async adminUpdatePage(
    actor: { id: string; displayName: string; role: string },
    id: string,
    input: CmsPageUpdateInput,
    ip?: string
  ) {
    const oid = ensureValidObjectId(id, "page");
    const page = await CmsPage.findOne({ _id: oid, deletedAt: null });
    if (!page) throw new AppError("Page not found", 404, "NOT_FOUND");

    if (input.slug && input.slug !== page.slug) {
      const conflict = await CmsPage.findOne({ slug: input.slug, _id: { $ne: oid }, deletedAt: null });
      if (conflict) throw new AppError("Another page already uses that slug", 409, "DUPLICATE_SLUG");
      page.slug = input.slug;
    }

    const isStagedDraft = Boolean(input.saveAsDraft && page.status === "PUBLISHED");

    if (isStagedDraft) {
      const prevDraft = page.draftSnapshot || {};
      page.draftSnapshot = {
        title: input.title !== undefined ? input.title : prevDraft.title ?? page.title,
        summary: input.summary !== undefined ? input.summary : prevDraft.summary ?? page.summary,
        seo: input.seo !== undefined ? { ...(prevDraft.seo ?? page.seo), ...input.seo } : prevDraft.seo ?? page.seo,
        sections:
          input.sections !== undefined
            ? sanitizeSections(input.sections)
            : prevDraft.sections ?? page.sections,
        showInNav: input.showInNav !== undefined ? input.showInNav : prevDraft.showInNav ?? page.showInNav,
        navOrder: input.navOrder !== undefined ? input.navOrder : prevDraft.navOrder ?? page.navOrder,
        effectiveDate:
          input.effectiveDate !== undefined
            ? input.effectiveDate
            : prevDraft.effectiveDate ?? page.effectiveDate,
        legalReviewNote:
          input.legalReviewNote !== undefined
            ? input.legalReviewNote
            : prevDraft.legalReviewNote ?? page.legalReviewNote,
        updatedAt: new Date(),
      };
      page.markModified("draftSnapshot");
    } else {
      if (input.title !== undefined) page.title = input.title;
      if (input.pageType !== undefined) page.pageType = input.pageType;
      if (input.summary !== undefined) page.summary = input.summary;
      if (input.seo !== undefined) page.seo = { ...page.seo, ...input.seo };
      if (input.sections !== undefined) page.sections = sanitizeSections(input.sections);
      if (input.showInNav !== undefined) page.showInNav = input.showInNav;
      if (input.navOrder !== undefined) page.navOrder = input.navOrder;
      if (input.effectiveDate !== undefined) page.effectiveDate = input.effectiveDate;
      if (input.legalReviewNote !== undefined) page.legalReviewNote = input.legalReviewNote;
      page.draftSnapshot = null;
    }
    page.updatedBy = new mongoose.Types.ObjectId(actor.id);

    await page.save();

    const resultingDto = mapPageDto(page, { preferDraftSnapshot: isStagedDraft });

    await createCmsRevision({
      entityType: "page",
      entityId: page._id,
      status: isStagedDraft ? "DRAFT" : page.status,
      summary: isStagedDraft ? "Saved draft changes (live version unchanged)" : "Updated page content/settings",
      snapshot: resultingDto as unknown as Record<string, unknown>,
      editorId: actor.id,
      editorName: actor.displayName,
    });

    await recordCmsAudit({
      actorId: actor.id,
      actorName: actor.displayName,
      actorRole: actor.role,
      action: isStagedDraft ? "CMS_PAGE_DRAFT_SAVED" : "CMS_PAGE_UPDATED",
      targetType: "page",
      targetId: page._id.toString(),
      summary: isStagedDraft ? `Saved staged draft for "${page.title}"` : `Updated page "${page.title}"`,
      ipAddress: ip,
    });

    if (page.status === "PUBLISHED" && !isStagedDraft) {
      void triggerNextRevalidation(["/", `/${page.slug}`]);
    }

    return resultingDto;
  }

  async adminPublishPage(
    actor: { id: string; displayName: string; role: string },
    id: string,
    input: CmsPublishActionInput,
    ip?: string
  ) {
    const oid = ensureValidObjectId(id, "page");
    const page = await CmsPage.findOne({ _id: oid, deletedAt: null });
    if (!page) throw new AppError("Page not found", 404, "NOT_FOUND");

    if (input.action === "submit_review" && !hasCmsPermission(actor.role, "cms:content:edit")) {
      throw new AppError("Content edit permission required", 403, "FORBIDDEN");
    }
    if (input.action !== "submit_review" && !hasCmsPermission(actor.role, "cms:content:publish")) {
      throw new AppError("Publisher permission required", 403, "FORBIDDEN");
    }

    switch (input.action) {
      case "publish":
        if (page.draftSnapshot && page.draftSnapshot.updatedAt) {
          const d = page.draftSnapshot;
          if (d.title !== undefined) page.title = d.title;
          if (d.summary !== undefined) page.summary = d.summary;
          if (d.seo !== undefined) page.seo = d.seo;
          if (d.sections !== undefined) page.sections = sanitizeSections(d.sections);
          if (d.showInNav !== undefined) page.showInNav = d.showInNav;
          if (d.navOrder !== undefined) page.navOrder = d.navOrder;
          if (d.effectiveDate !== undefined) page.effectiveDate = d.effectiveDate;
          if (d.legalReviewNote !== undefined) page.legalReviewNote = d.legalReviewNote;
          page.draftSnapshot = null;
        }
        page.status = "PUBLISHED";
        page.publishedAt = new Date();
        page.scheduledFor = undefined;
        page.publishedBy = new mongoose.Types.ObjectId(actor.id);
        break;
      case "unpublish":
        if (page.draftSnapshot && page.draftSnapshot.updatedAt) {
          const d = page.draftSnapshot;
          if (d.title !== undefined) page.title = d.title;
          if (d.summary !== undefined) page.summary = d.summary;
          if (d.seo !== undefined) page.seo = d.seo;
          if (d.sections !== undefined) page.sections = sanitizeSections(d.sections);
          if (d.showInNav !== undefined) page.showInNav = d.showInNav;
          if (d.navOrder !== undefined) page.navOrder = d.navOrder;
          if (d.effectiveDate !== undefined) page.effectiveDate = d.effectiveDate;
          if (d.legalReviewNote !== undefined) page.legalReviewNote = d.legalReviewNote;
          page.draftSnapshot = null;
        }
        page.status = "DRAFT";
        page.scheduledFor = undefined;
        break;
      case "submit_review":
        page.status = "IN_REVIEW";
        break;
      case "archive":
        page.status = "ARCHIVED";
        page.scheduledFor = undefined;
        break;
      case "schedule": {
        if (!input.scheduledFor) {
          throw new AppError("scheduledFor timestamp is required", 400, "MISSING_SCHEDULE_TIME");
        }
        const scheduledDate = new Date(input.scheduledFor);
        if (Number.isNaN(scheduledDate.getTime()) || scheduledDate.getTime() <= Date.now()) {
          throw new AppError("Scheduled publication time must be in the future", 400, "INVALID_SCHEDULE_TIME");
        }
        page.status = "SCHEDULED";
        page.scheduledFor = scheduledDate;
        break;
      }
    }

    page.updatedBy = new mongoose.Types.ObjectId(actor.id);
    await page.save();

    await createCmsRevision({
      entityType: "page",
      entityId: page._id,
      status: page.status,
      summary: `Publication status changed to ${page.status}${input.note ? `: ${input.note}` : ""}`,
      snapshot: mapPageDto(page) as unknown as Record<string, unknown>,
      editorId: actor.id,
      editorName: actor.displayName,
    });

    await recordCmsAudit({
      actorId: actor.id,
      actorName: actor.displayName,
      actorRole: actor.role,
      action: `CMS_PAGE_${input.action.toUpperCase()}`,
      targetType: "page",
      targetId: page._id.toString(),
      summary: `Set page "${page.title}" to ${page.status}`,
      details: { scheduledFor: input.scheduledFor, note: input.note },
      ipAddress: ip,
    });

    void triggerNextRevalidation(["/", `/${page.slug}`]);
    return mapPageDto(page);
  }

  async adminDuplicatePage(actor: { id: string; displayName: string; role: string }, id: string, ip?: string) {
    const oid = ensureValidObjectId(id, "page");
    const source = await CmsPage.findOne({ _id: oid, deletedAt: null });
    if (!source) throw new AppError("Page not found", 404, "NOT_FOUND");

    const suffix = Date.now().toString(36).slice(-4);
    const copySlug = `${source.slug}-copy-${suffix}`;

    const copy = await CmsPage.create({
      slug: copySlug,
      title: `${source.title} (Copy)`,
      pageType: "custom",
      summary: source.summary,
      status: "DRAFT",
      seo: source.seo,
      sections: source.sections,
      showInNav: false,
      navOrder: 99,
      createdBy: new mongoose.Types.ObjectId(actor.id),
      updatedBy: new mongoose.Types.ObjectId(actor.id),
    });

    await recordCmsAudit({
      actorId: actor.id,
      actorName: actor.displayName,
      actorRole: actor.role,
      action: "CMS_PAGE_DUPLICATED",
      targetType: "page",
      targetId: copy._id.toString(),
      summary: `Duplicated page "${source.title}" -> "${copy.title}"`,
      ipAddress: ip,
    });

    return mapPageDto(copy);
  }

  async adminRestorePageRevision(
    actor: { id: string; displayName: string; role: string },
    pageId: string,
    revisionId: string,
    ip?: string
  ) {
    const pOid = ensureValidObjectId(pageId, "page");
    const rOid = ensureValidObjectId(revisionId, "revision");
    const [page, revision] = await Promise.all([
      CmsPage.findOne({ _id: pOid, deletedAt: null }),
      CmsRevision.findOne({ _id: rOid, entityType: "page", entityId: pOid }),
    ]);
    if (!page || !revision) throw new AppError("Page or revision not found", 404, "NOT_FOUND");

    const snap = revision.snapshot as Partial<CmsPageCreateInput>;
    if (snap.title) page.title = snap.title;
    if (snap.summary !== undefined) page.summary = snap.summary;
    if (snap.seo) page.seo = snap.seo;
    if (Array.isArray(snap.sections)) page.sections = sanitizeSections(snap.sections);
    page.draftSnapshot = null;
    page.updatedBy = new mongoose.Types.ObjectId(actor.id);
    await page.save();

    await createCmsRevision({
      entityType: "page",
      entityId: page._id,
      status: page.status,
      summary: `Restored revision v${revision.version}`,
      snapshot: mapPageDto(page) as unknown as Record<string, unknown>,
      editorId: actor.id,
      editorName: actor.displayName,
    });

    await recordCmsAudit({
      actorId: actor.id,
      actorName: actor.displayName,
      actorRole: actor.role,
      action: "CMS_PAGE_REVISION_RESTORED",
      targetType: "page",
      targetId: page._id.toString(),
      summary: `Restored "${page.title}" to revision v${revision.version}`,
      ipAddress: ip,
    });

    if (page.status === "PUBLISHED") void triggerNextRevalidation(["/", `/${page.slug}`]);
    return mapPageDto(page);
  }

  async adminDeletePage(actor: { id: string; displayName: string; role: string }, id: string, ip?: string) {
    const oid = ensureValidObjectId(id, "page");
    const page = await CmsPage.findOne({ _id: oid, deletedAt: null });
    if (!page) throw new AppError("Page not found", 404, "NOT_FOUND");
    if (["home", "privacy-policy", "terms-of-service"].includes(page.slug)) {
      throw new AppError("Core system pages cannot be deleted; unpublish or edit instead", 400, "CORE_PAGE_PROTECTED");
    }

    page.deletedAt = new Date();
    page.status = "ARCHIVED";
    page.slug = `${page.slug}-deleted-${Date.now().toString(36)}`;
    page.updatedBy = new mongoose.Types.ObjectId(actor.id);
    await page.save();

    await recordCmsAudit({
      actorId: actor.id,
      actorName: actor.displayName,
      actorRole: actor.role,
      action: "CMS_PAGE_DELETED",
      targetType: "page",
      targetId: page._id.toString(),
      summary: `Soft-deleted page "${page.title}"`,
      ipAddress: ip,
    });

    void triggerNextRevalidation(["/"]);
  }

  // ---------------- MEDIA LIBRARY ----------------
  async adminListMedia(params: { kind?: string; category?: string; search?: string; page?: number; limit?: number }) {
    const pageNum = Math.max(1, Number(params.page || 1));
    const limit = Math.min(100, Math.max(1, Number(params.limit || 24)));
    const filter: Record<string, unknown> = { deletedAt: null, isPrivate: false };
    if (params.kind && params.kind !== "all") filter.kind = params.kind;
    if (params.category && params.category !== "all") filter.category = params.category;
    if (params.search?.trim()) {
      const rx = escapeRegex(params.search.trim().slice(0, 80));
      filter.$or = [
        { originalName: { $regex: rx, $options: "i" } },
        { altText: { $regex: rx, $options: "i" } },
        { category: { $regex: rx, $options: "i" } },
      ];
    }

    const [docs, total] = await Promise.all([
      MediaAsset.find(filter).sort({ createdAt: -1 }).skip((pageNum - 1) * limit).limit(limit),
      MediaAsset.countDocuments(filter),
    ]);

    return {
      items: docs.map(mapMediaAssetDto),
      meta: { page: pageNum, limit, total, totalPages: Math.ceil(total / limit) },
    };
  }

  async uploadMediaAsset(
    file: Express.Multer.File,
    options: {
      category?: string;
      altText?: string;
      caption?: string;
      isPrivate?: boolean;
      actor?: { id: string; displayName: string; role: string };
      mode?: "media" | "resume";
      ip?: string;
    }
  ) {
    const mode = options.mode || "media";
    const validated = validateBinaryUpload(file.buffer, file.mimetype, file.originalname, mode);
    const id = new mongoose.Types.ObjectId();
    const safeCategory = (options.category || (mode === "resume" ? "resumes" : "general"))
      .toLowerCase()
      .replace(/[^a-z0-9_-]/g, "")
      .slice(0, 40) || "general";
    const generatedName = `${id.toString()}-${crypto.randomBytes(4).toString("hex")}${validated.extension}`;
    const storageKey = `${safeCategory}/${generatedName}`;

    const stored = await storeMediaBuffer(file.buffer, storageKey, validated.mimeType);
    const publicUrl = options.isPrivate
      ? `/api/v1/cms/admin/careers/resumes/${id.toString()}`
      : stored.publicExternalUrl || `/api/v1/cms/media/${id.toString()}`;

    const asset = await MediaAsset.create({
      _id: id,
      filename: generatedName,
      originalName: path.basename(file.originalname).slice(0, 180),
      mimeType: validated.mimeType,
      sizeBytes: file.buffer.length,
      kind: validated.kind,
      category: safeCategory,
      storageProvider: stored.storageProvider,
      storageKey,
      url: publicUrl,
      altText: options.altText?.trim().slice(0, 240) || "",
      caption: options.caption?.trim().slice(0, 400) || "",
      width: validated.width,
      height: validated.height,
      variants: validated.kind === "image" ? [{ label: "original", url: publicUrl, width: validated.width, height: validated.height }] : [],
      sha256: validated.sha256,
      isPrivate: Boolean(options.isPrivate),
      uploadedBy: options.actor ? new mongoose.Types.ObjectId(options.actor.id) : undefined,
    });

    if (options.actor) {
      await recordCmsAudit({
        actorId: options.actor.id,
        actorName: options.actor.displayName,
        actorRole: options.actor.role,
        action: "CMS_MEDIA_UPLOADED",
        targetType: "media",
        targetId: asset._id.toString(),
        summary: `Uploaded media "${asset.originalName}" (${asset.kind})`,
        ipAddress: options.ip,
      });
    }

    return asset;
  }

  async adminReplaceMedia(
    actor: { id: string; displayName: string; role: string },
    id: string,
    file: Express.Multer.File,
    ip?: string
  ) {
    const oid = ensureValidObjectId(id, "media");
    const asset = await MediaAsset.findOne({ _id: oid, deletedAt: null, isPrivate: false });
    if (!asset) throw new AppError("Media asset not found", 404, "NOT_FOUND");

    const validated = validateBinaryUpload(file.buffer, file.mimetype, file.originalname, "media");
    const generatedName = `${asset._id.toString()}-${crypto.randomBytes(4).toString("hex")}${validated.extension}`;
    const nextKey = `${asset.category}/${generatedName}`;
    const stored = await storeMediaBuffer(file.buffer, nextKey, validated.mimeType);

    const oldProvider = asset.storageProvider;
    const oldKey = asset.storageKey;

    asset.filename = generatedName;
    asset.originalName = path.basename(file.originalname).slice(0, 180);
    asset.mimeType = validated.mimeType;
    asset.sizeBytes = file.buffer.length;
    asset.kind = validated.kind;
    asset.storageProvider = stored.storageProvider;
    asset.storageKey = nextKey;
    asset.url = stored.publicExternalUrl || `/api/v1/cms/media/${asset._id.toString()}`;
    asset.width = validated.width;
    asset.height = validated.height;
    asset.sha256 = validated.sha256;
    asset.variants = validated.kind === "image" ? [{ label: "original", url: asset.url, width: validated.width, height: validated.height }] : [];
    await asset.save();

    void removeMediaBinary(oldProvider, oldKey);

    await recordCmsAudit({
      actorId: actor.id,
      actorName: actor.displayName,
      actorRole: actor.role,
      action: "CMS_MEDIA_REPLACED",
      targetType: "media",
      targetId: asset._id.toString(),
      summary: `Replaced media "${asset.originalName}"`,
      ipAddress: ip,
    });

    return mapMediaAssetDto(asset);
  }

  async adminUpdateMediaMeta(
    actor: { id: string; displayName: string; role: string },
    id: string,
    input: { altText?: string; caption?: string; category?: string },
    ip?: string
  ) {
    const oid = ensureValidObjectId(id, "media");
    const asset = await MediaAsset.findOne({ _id: oid, deletedAt: null, isPrivate: false });
    if (!asset) throw new AppError("Media asset not found", 404, "NOT_FOUND");
    if (input.altText !== undefined) asset.altText = input.altText.trim().slice(0, 240);
    if (input.caption !== undefined) asset.caption = input.caption.trim().slice(0, 400);
    if (input.category !== undefined) {
      asset.category = input.category.trim().toLowerCase().replace(/[^a-z0-9_-]/g, "").slice(0, 40) || asset.category;
    }
    await asset.save();

    await recordCmsAudit({
      actorId: actor.id,
      actorName: actor.displayName,
      actorRole: actor.role,
      action: "CMS_MEDIA_UPDATED",
      targetType: "media",
      targetId: asset._id.toString(),
      summary: `Updated metadata for "${asset.originalName}"`,
      ipAddress: ip,
    });

    return mapMediaAssetDto(asset);
  }

  async adminDeleteMedia(actor: { id: string; displayName: string; role: string }, id: string, ip?: string) {
    const oid = ensureValidObjectId(id, "media");
    const asset = await MediaAsset.findOne({ _id: oid, deletedAt: null, isPrivate: false });
    if (!asset) throw new AppError("Media asset not found", 404, "NOT_FOUND");

    asset.deletedAt = new Date();
    await asset.save();
    await removeMediaBinary(asset.storageProvider, asset.storageKey);

    await recordCmsAudit({
      actorId: actor.id,
      actorName: actor.displayName,
      actorRole: actor.role,
      action: "CMS_MEDIA_DELETED",
      targetType: "media",
      targetId: asset._id.toString(),
      summary: `Deleted media "${asset.originalName}"`,
      ipAddress: ip,
    });
  }

  async getPublicMediaStream(id: string) {
    const oid = ensureValidObjectId(id, "media");
    const asset = await MediaAsset.findOne({ _id: oid, deletedAt: null });
    if (!asset) throw new AppError("Media asset not found", 404, "NOT_FOUND");
    if (asset.isPrivate) {
      throw new AppError("Private documents cannot be accessed publicly", 403, "FORBIDDEN");
    }
    const buffer = await loadMediaBuffer(asset.storageProvider, asset.storageKey);
    if (!buffer) throw new AppError("Media binary unavailable", 404, "MEDIA_MISSING");
    return { asset, buffer };
  }

  // ---------------- BLOG CATEGORIES & POSTS ----------------
  async listPublicBlog(params: { search?: string; category?: string; tag?: string; featured?: boolean; page?: number; limit?: number }) {
    await ensureInitialCmsData();
    await promoteDueScheduledContent();

    const pageNum = Math.max(1, Number(params.page || 1));
    const limit = Math.min(50, Math.max(1, Number(params.limit || 9)));
    const filter: Record<string, unknown> = { status: "PUBLISHED", deletedAt: null };
    if (params.category?.trim()) filter.categorySlug = params.category.trim().toLowerCase();
    if (params.tag?.trim()) filter.tags = params.tag.trim();
    if (params.featured) filter.isFeatured = true;
    if (params.search?.trim()) {
      const rx = escapeRegex(params.search.trim().slice(0, 80));
      filter.$or = [
        { title: { $regex: rx, $options: "i" } },
        { excerpt: { $regex: rx, $options: "i" } },
        { tags: { $regex: rx, $options: "i" } },
      ];
    }

    const [posts, total, categories] = await Promise.all([
      BlogPost.find(filter)
        .sort({ isFeatured: -1, publishedAt: -1, createdAt: -1 })
        .skip((pageNum - 1) * limit)
        .limit(limit),
      BlogPost.countDocuments(filter),
      BlogCategory.find({ deletedAt: null, isActive: true }).sort({ order: 1, name: 1 }),
    ]);

    return {
      items: posts.map(mapBlogPostDto),
      categories: categories.map(mapBlogCategoryDto),
      meta: { page: pageNum, limit, total, totalPages: Math.ceil(total / limit) },
    };
  }

  async getPublicBlogBySlug(slug: string, options: { preview?: boolean; viewerRole?: string } = {}) {
    await ensureInitialCmsData();
    await promoteDueScheduledContent();

    const canPreview = Boolean(
      options.preview &&
        (hasCmsPermission(options.viewerRole, "cms:content:edit") ||
          hasCmsPermission(options.viewerRole, "cms:content:publish"))
    );

    const query: Record<string, unknown> = { slug: slug.trim().toLowerCase(), deletedAt: null };
    if (!canPreview) query.status = "PUBLISHED";

    const post = await BlogPost.findOne(query);
    if (!post) throw new AppError("Article not found", 404, "POST_NOT_FOUND");

    const relatedDocs = await BlogPost.find({
      _id: { $ne: post._id },
      status: "PUBLISHED",
      deletedAt: null,
      $or: [{ categoryId: post.categoryId }, { tags: { $in: post.tags } }],
    })
      .sort({ publishedAt: -1 })
      .limit(3);

    return {
      post: mapBlogPostDto(post),
      related: relatedDocs.map(mapBlogPostDto),
    };
  }

  async adminListBlogCategories() {
    await ensureInitialCmsData();
    const docs = await BlogCategory.find({ deletedAt: null }).sort({ order: 1, name: 1 });
    return docs.map(mapBlogCategoryDto);
  }

  async adminCreateBlogCategory(actor: { id: string; displayName: string; role: string }, input: BlogCategoryInput, ip?: string) {
    const existing = await BlogCategory.findOne({ slug: input.slug, deletedAt: null });
    if (existing) throw new AppError("Blog category slug already exists", 409, "DUPLICATE_SLUG");
    const doc = await BlogCategory.create(input);
    await recordCmsAudit({
      actorId: actor.id,
      actorName: actor.displayName,
      actorRole: actor.role,
      action: "CMS_BLOG_CATEGORY_CREATED",
      targetType: "blog_category",
      targetId: doc._id.toString(),
      summary: `Created blog category "${doc.name}"`,
      ipAddress: ip,
    });
    return mapBlogCategoryDto(doc);
  }

  async adminDeleteBlogCategory(actor: { id: string; displayName: string; role: string }, id: string, ip?: string) {
    const oid = ensureValidObjectId(id, "category");
    const doc = await BlogCategory.findOne({ _id: oid, deletedAt: null });
    if (!doc) throw new AppError("Category not found", 404, "NOT_FOUND");
    doc.deletedAt = new Date();
    doc.isActive = false;
    doc.slug = `${doc.slug}-deleted-${Date.now().toString(36)}`;
    await doc.save();
    await recordCmsAudit({
      actorId: actor.id,
      actorName: actor.displayName,
      actorRole: actor.role,
      action: "CMS_BLOG_CATEGORY_DELETED",
      targetType: "blog_category",
      targetId: doc._id.toString(),
      summary: `Deleted blog category "${doc.name}"`,
      ipAddress: ip,
    });
  }

  async adminListBlogPosts(params: { status?: string; search?: string; category?: string; page?: number; limit?: number }) {
    await ensureInitialCmsData();
    await promoteDueScheduledContent();

    const pageNum = Math.max(1, Number(params.page || 1));
    const limit = Math.min(100, Math.max(1, Number(params.limit || 20)));
    const filter: Record<string, unknown> = { deletedAt: null };
    if (params.status && params.status !== "all") filter.status = params.status;
    if (params.category && params.category !== "all") filter.categorySlug = params.category;
    if (params.search?.trim()) {
      const rx = escapeRegex(params.search.trim().slice(0, 80));
      filter.$or = [{ title: { $regex: rx, $options: "i" } }, { slug: { $regex: rx, $options: "i" } }];
    }

    const [docs, total] = await Promise.all([
      BlogPost.find(filter).sort({ updatedAt: -1 }).skip((pageNum - 1) * limit).limit(limit),
      BlogPost.countDocuments(filter),
    ]);

    return {
      items: docs.map(mapBlogPostDto),
      meta: { page: pageNum, limit, total, totalPages: Math.ceil(total / limit) },
    };
  }

  async adminCreateBlogPost(actor: { id: string; displayName: string; role: string }, input: BlogPostCreateInput, ip?: string) {
    const [existingSlug, category] = await Promise.all([
      BlogPost.findOne({ slug: input.slug, deletedAt: null }),
      BlogCategory.findOne({ _id: ensureValidObjectId(input.categoryId, "category"), deletedAt: null }),
    ]);
    if (existingSlug) throw new AppError("A blog article with this slug already exists", 409, "DUPLICATE_SLUG");
    if (!category) throw new AppError("Blog category not found", 404, "CATEGORY_NOT_FOUND");

    const sanitizedContent = sanitizeRichHtml(input.content);
    const post = await BlogPost.create({
      ...input,
      content: sanitizedContent,
      categoryId: category._id,
      categoryName: category.name,
      categorySlug: category.slug,
      authorId: new mongoose.Types.ObjectId(actor.id),
      authorName: input.authorName?.trim() || actor.displayName,
      authorRole: input.authorRole?.trim() || "Author",
      readingTimeMinutes: estimateReadingTimeMinutes(sanitizedContent),
      status: "DRAFT",
      updatedBy: new mongoose.Types.ObjectId(actor.id),
    });

    await recordCmsAudit({
      actorId: actor.id,
      actorName: actor.displayName,
      actorRole: actor.role,
      action: "CMS_BLOG_CREATED",
      targetType: "blog_post",
      targetId: post._id.toString(),
      summary: `Created blog post "${post.title}"`,
      ipAddress: ip,
    });

    return mapBlogPostDto(post);
  }

  async adminUpdateBlogPost(actor: { id: string; displayName: string; role: string }, id: string, input: BlogPostUpdateInput, ip?: string) {
    const oid = ensureValidObjectId(id, "blog post");
    const post = await BlogPost.findOne({ _id: oid, deletedAt: null });
    if (!post) throw new AppError("Blog post not found", 404, "NOT_FOUND");

    if (input.slug && input.slug !== post.slug) {
      const conflict = await BlogPost.findOne({ slug: input.slug, _id: { $ne: oid }, deletedAt: null });
      if (conflict) throw new AppError("Another article already uses that slug", 409, "DUPLICATE_SLUG");
      post.slug = input.slug;
    }
    if (input.categoryId) {
      const category = await BlogCategory.findOne({ _id: ensureValidObjectId(input.categoryId, "category"), deletedAt: null });
      if (!category) throw new AppError("Blog category not found", 404, "CATEGORY_NOT_FOUND");
      post.categoryId = category._id;
      post.categoryName = category.name;
      post.categorySlug = category.slug;
    }
    if (input.title !== undefined) post.title = input.title;
    if (input.excerpt !== undefined) post.excerpt = input.excerpt;
    if (input.content !== undefined) {
      post.content = sanitizeRichHtml(input.content);
      post.readingTimeMinutes = estimateReadingTimeMinutes(post.content);
    }
    if (input.tags !== undefined) post.tags = input.tags;
    if (input.coverImageUrl !== undefined) post.coverImageUrl = input.coverImageUrl;
    if (input.coverImageAlt !== undefined) post.coverImageAlt = input.coverImageAlt;
    if (input.authorName !== undefined) post.authorName = input.authorName;
    if (input.authorRole !== undefined) post.authorRole = input.authorRole;
    if (input.isFeatured !== undefined) post.isFeatured = input.isFeatured;
    if (input.seo !== undefined) post.seo = { ...post.seo, ...input.seo };
    post.updatedBy = new mongoose.Types.ObjectId(actor.id);

    await post.save();

    await recordCmsAudit({
      actorId: actor.id,
      actorName: actor.displayName,
      actorRole: actor.role,
      action: "CMS_BLOG_UPDATED",
      targetType: "blog_post",
      targetId: post._id.toString(),
      summary: `Updated blog post "${post.title}"`,
      ipAddress: ip,
    });

    if (post.status === "PUBLISHED") void triggerNextRevalidation(["/", "/blog", `/blog/${post.slug}`]);
    return mapBlogPostDto(post);
  }

  async adminPublishBlogPost(actor: { id: string; displayName: string; role: string }, id: string, input: CmsPublishActionInput, ip?: string) {
    const oid = ensureValidObjectId(id, "blog post");
    const post = await BlogPost.findOne({ _id: oid, deletedAt: null });
    if (!post) throw new AppError("Blog post not found", 404, "NOT_FOUND");

    if (input.action === "submit_review" && !hasCmsPermission(actor.role, "cms:content:edit")) {
      throw new AppError("Content edit permission required", 403, "FORBIDDEN");
    }
    if (input.action !== "submit_review" && !hasCmsPermission(actor.role, "cms:content:publish")) {
      throw new AppError("Publisher permission required", 403, "FORBIDDEN");
    }

    if (input.action === "publish") {
      post.status = "PUBLISHED";
      post.publishedAt = new Date();
      post.scheduledFor = undefined;
      post.publishedBy = new mongoose.Types.ObjectId(actor.id);
    } else if (input.action === "unpublish") {
      post.status = "DRAFT";
      post.scheduledFor = undefined;
    } else if (input.action === "submit_review") {
      post.status = "IN_REVIEW";
    } else if (input.action === "archive") {
      post.status = "ARCHIVED";
      post.scheduledFor = undefined;
    } else if (input.action === "schedule") {
      if (!input.scheduledFor) throw new AppError("scheduledFor timestamp required", 400, "MISSING_SCHEDULE_TIME");
      const dt = new Date(input.scheduledFor);
      if (Number.isNaN(dt.getTime()) || dt.getTime() <= Date.now()) {
        throw new AppError("Scheduled publication must be in the future", 400, "INVALID_SCHEDULE_TIME");
      }
      post.status = "SCHEDULED";
      post.scheduledFor = dt;
    }

    post.updatedBy = new mongoose.Types.ObjectId(actor.id);
    await post.save();

    await recordCmsAudit({
      actorId: actor.id,
      actorName: actor.displayName,
      actorRole: actor.role,
      action: `CMS_BLOG_${input.action.toUpperCase()}`,
      targetType: "blog_post",
      targetId: post._id.toString(),
      summary: `Set blog post "${post.title}" to ${post.status}`,
      ipAddress: ip,
    });

    void triggerNextRevalidation(["/", "/blog", `/blog/${post.slug}`]);
    return mapBlogPostDto(post);
  }

  async adminDeleteBlogPost(actor: { id: string; displayName: string; role: string }, id: string, ip?: string) {
    const oid = ensureValidObjectId(id, "blog post");
    const post = await BlogPost.findOne({ _id: oid, deletedAt: null });
    if (!post) throw new AppError("Blog post not found", 404, "NOT_FOUND");
    post.deletedAt = new Date();
    post.status = "ARCHIVED";
    post.slug = `${post.slug}-deleted-${Date.now().toString(36)}`;
    await post.save();

    await recordCmsAudit({
      actorId: actor.id,
      actorName: actor.displayName,
      actorRole: actor.role,
      action: "CMS_BLOG_DELETED",
      targetType: "blog_post",
      targetId: post._id.toString(),
      summary: `Deleted blog post "${post.title}"`,
      ipAddress: ip,
    });

    void triggerNextRevalidation(["/", "/blog"]);
  }

  // ---------------- SERVICES & PRODUCTS ----------------
  async listPublicServices(params: { category?: string; itemType?: string }) {
    await ensureInitialCmsData();
    const filter: Record<string, unknown> = { status: "PUBLISHED", deletedAt: null };
    if (params.category && params.category !== "all") filter.category = params.category;
    if (params.itemType && params.itemType !== "all") filter.itemType = params.itemType;
    const docs = await ServiceItem.find(filter).sort({ order: 1, createdAt: 1 });
    return docs.map(mapServiceDto);
  }

  async adminListServices() {
    await ensureInitialCmsData();
    const docs = await ServiceItem.find({ deletedAt: null }).sort({ order: 1, updatedAt: -1 });
    return docs.map(mapServiceDto);
  }

  async adminCreateService(actor: { id: string; displayName: string; role: string }, input: ServiceItemCreateInput, ip?: string) {
    const existing = await ServiceItem.findOne({ slug: input.slug, deletedAt: null });
    if (existing) throw new AppError("Service slug already exists", 409, "DUPLICATE_SLUG");
    const doc = await ServiceItem.create({
      ...input,
      description: sanitizeRichHtml(input.description || ""),
      status: "DRAFT",
      createdBy: new mongoose.Types.ObjectId(actor.id),
      updatedBy: new mongoose.Types.ObjectId(actor.id),
    });
    await recordCmsAudit({
      actorId: actor.id,
      actorName: actor.displayName,
      actorRole: actor.role,
      action: "CMS_SERVICE_CREATED",
      targetType: "service",
      targetId: doc._id.toString(),
      summary: `Created service/product "${doc.name}"`,
      ipAddress: ip,
    });
    return mapServiceDto(doc);
  }

  async adminUpdateService(actor: { id: string; displayName: string; role: string }, id: string, input: ServiceItemUpdateInput, ip?: string) {
    const oid = ensureValidObjectId(id, "service");
    const doc = await ServiceItem.findOne({ _id: oid, deletedAt: null });
    if (!doc) throw new AppError("Service item not found", 404, "NOT_FOUND");
    if (input.slug && input.slug !== doc.slug) {
      const conflict = await ServiceItem.findOne({ slug: input.slug, _id: { $ne: oid }, deletedAt: null });
      if (conflict) throw new AppError("Another service uses that slug", 409, "DUPLICATE_SLUG");
    }
    Object.assign(doc, {
      ...input,
      ...(input.description !== undefined ? { description: sanitizeRichHtml(input.description) } : {}),
      updatedBy: new mongoose.Types.ObjectId(actor.id),
    });
    await doc.save();

    await recordCmsAudit({
      actorId: actor.id,
      actorName: actor.displayName,
      actorRole: actor.role,
      action: "CMS_SERVICE_UPDATED",
      targetType: "service",
      targetId: doc._id.toString(),
      summary: `Updated service "${doc.name}"`,
      ipAddress: ip,
    });
    if (doc.status === "PUBLISHED") void triggerNextRevalidation(["/", "/services"]);
    return mapServiceDto(doc);
  }

  async adminPublishService(actor: { id: string; displayName: string; role: string }, id: string, action: "publish" | "unpublish" | "archive", ip?: string) {
    const oid = ensureValidObjectId(id, "service");
    const doc = await ServiceItem.findOne({ _id: oid, deletedAt: null });
    if (!doc) throw new AppError("Service item not found", 404, "NOT_FOUND");
    doc.status = action === "publish" ? "PUBLISHED" : action === "archive" ? "ARCHIVED" : "DRAFT";
    if (action === "publish") doc.publishedAt = new Date();
    doc.updatedBy = new mongoose.Types.ObjectId(actor.id);
    await doc.save();
    await recordCmsAudit({
      actorId: actor.id,
      actorName: actor.displayName,
      actorRole: actor.role,
      action: `CMS_SERVICE_${action.toUpperCase()}`,
      targetType: "service",
      targetId: doc._id.toString(),
      summary: `Set service "${doc.name}" to ${doc.status}`,
      ipAddress: ip,
    });
    void triggerNextRevalidation(["/", "/services"]);
    return mapServiceDto(doc);
  }

  async adminDeleteService(actor: { id: string; displayName: string; role: string }, id: string, ip?: string) {
    const oid = ensureValidObjectId(id, "service");
    const doc = await ServiceItem.findOne({ _id: oid, deletedAt: null });
    if (!doc) throw new AppError("Service item not found", 404, "NOT_FOUND");
    doc.deletedAt = new Date();
    doc.status = "ARCHIVED";
    doc.slug = `${doc.slug}-deleted-${Date.now().toString(36)}`;
    await doc.save();
    await recordCmsAudit({
      actorId: actor.id,
      actorName: actor.displayName,
      actorRole: actor.role,
      action: "CMS_SERVICE_DELETED",
      targetType: "service",
      targetId: doc._id.toString(),
      summary: `Deleted service "${doc.name}"`,
      ipAddress: ip,
    });
    void triggerNextRevalidation(["/", "/services"]);
  }

  // ---------------- CLIENTS & PARTNERS ----------------
  async listPublicClients(params: { entryType?: string; featuredOnly?: boolean }) {
    const filter: Record<string, unknown> = { status: "PUBLISHED", deletedAt: null };
    if (params.entryType && params.entryType !== "all") filter.entryType = params.entryType;
    if (params.featuredOnly) filter.featuredOnHome = true;
    const docs = await ClientPartner.find(filter).sort({ order: 1, createdAt: -1 });
    return docs.map(mapClientPartnerDto);
  }

  async adminListClients() {
    const docs = await ClientPartner.find({ deletedAt: null }).sort({ order: 1, updatedAt: -1 });
    return docs.map(mapClientPartnerDto);
  }

  async adminCreateClient(actor: { id: string; displayName: string; role: string }, input: ClientPartnerCreateInput, ip?: string) {
    const existing = await ClientPartner.findOne({ slug: input.slug, deletedAt: null });
    if (existing) throw new AppError("Client/Partner slug already exists", 409, "DUPLICATE_SLUG");
    const doc = await ClientPartner.create({
      ...input,
      status: "DRAFT",
      createdBy: new mongoose.Types.ObjectId(actor.id),
      updatedBy: new mongoose.Types.ObjectId(actor.id),
    });
    await recordCmsAudit({
      actorId: actor.id,
      actorName: actor.displayName,
      actorRole: actor.role,
      action: "CMS_CLIENT_CREATED",
      targetType: "client",
      targetId: doc._id.toString(),
      summary: `Created partner/client "${doc.name}"`,
      ipAddress: ip,
    });
    return mapClientPartnerDto(doc);
  }

  async adminUpdateClient(actor: { id: string; displayName: string; role: string }, id: string, input: ClientPartnerUpdateInput, ip?: string) {
    const oid = ensureValidObjectId(id, "client");
    const doc = await ClientPartner.findOne({ _id: oid, deletedAt: null });
    if (!doc) throw new AppError("Client/Partner not found", 404, "NOT_FOUND");
    if (input.slug && input.slug !== doc.slug) {
      const conflict = await ClientPartner.findOne({ slug: input.slug, _id: { $ne: oid }, deletedAt: null });
      if (conflict) throw new AppError("Another partner uses that slug", 409, "DUPLICATE_SLUG");
    }
    Object.assign(doc, { ...input, updatedBy: new mongoose.Types.ObjectId(actor.id) });
    await doc.save();
    await recordCmsAudit({
      actorId: actor.id,
      actorName: actor.displayName,
      actorRole: actor.role,
      action: "CMS_CLIENT_UPDATED",
      targetType: "client",
      targetId: doc._id.toString(),
      summary: `Updated partner/client "${doc.name}"`,
      ipAddress: ip,
    });
    if (doc.status === "PUBLISHED") void triggerNextRevalidation(["/", "/clients"]);
    return mapClientPartnerDto(doc);
  }

  async adminPublishClient(actor: { id: string; displayName: string; role: string }, id: string, action: "publish" | "unpublish" | "archive", ip?: string) {
    const oid = ensureValidObjectId(id, "client");
    const doc = await ClientPartner.findOne({ _id: oid, deletedAt: null });
    if (!doc) throw new AppError("Client/Partner not found", 404, "NOT_FOUND");
    doc.status = action === "publish" ? "PUBLISHED" : action === "archive" ? "ARCHIVED" : "DRAFT";
    if (action === "publish") doc.publishedAt = new Date();
    doc.updatedBy = new mongoose.Types.ObjectId(actor.id);
    await doc.save();
    await recordCmsAudit({
      actorId: actor.id,
      actorName: actor.displayName,
      actorRole: actor.role,
      action: `CMS_CLIENT_${action.toUpperCase()}`,
      targetType: "client",
      targetId: doc._id.toString(),
      summary: `Set partner/client "${doc.name}" to ${doc.status}`,
      ipAddress: ip,
    });
    void triggerNextRevalidation(["/", "/clients"]);
    return mapClientPartnerDto(doc);
  }

  async adminDeleteClient(actor: { id: string; displayName: string; role: string }, id: string, ip?: string) {
    const oid = ensureValidObjectId(id, "client");
    const doc = await ClientPartner.findOne({ _id: oid, deletedAt: null });
    if (!doc) throw new AppError("Client/Partner not found", 404, "NOT_FOUND");
    doc.deletedAt = new Date();
    doc.status = "ARCHIVED";
    doc.slug = `${doc.slug}-deleted-${Date.now().toString(36)}`;
    await doc.save();
    await recordCmsAudit({
      actorId: actor.id,
      actorName: actor.displayName,
      actorRole: actor.role,
      action: "CMS_CLIENT_DELETED",
      targetType: "client",
      targetId: doc._id.toString(),
      summary: `Deleted partner/client "${doc.name}"`,
      ipAddress: ip,
    });
    void triggerNextRevalidation(["/", "/clients"]);
  }

  // ---------------- TESTIMONIALS ----------------
  async listPublicTestimonials(homepageOnly = false) {
    const filter: Record<string, unknown> = { status: "APPROVED", deletedAt: null };
    if (homepageOnly) filter.showOnHomepage = true;
    const docs = await Testimonial.find(filter).sort({ featured: -1, order: 1, createdAt: -1 });
    return docs.map(mapTestimonialDto);
  }

  async submitPublicTestimonial(input: TestimonialSubmitInput, userId?: string) {
    if (input.websiteHoneypot && input.websiteHoneypot.trim().length > 0) {
      throw new AppError("Submission rejected", 400, "SPAM_DETECTED");
    }
    const doc = await Testimonial.create({
      authorName: input.authorName,
      authorRole: input.authorRole,
      company: input.company || "",
      rating: input.rating,
      quote: input.quote,
      story: input.story || "",
      exchangeTopic: input.exchangeTopic || "",
      videoUrl: input.videoUrl || "",
      status: "PENDING",
      showOnHomepage: false,
      submittedByUserId: userId ? new mongoose.Types.ObjectId(userId) : undefined,
    });
    return mapTestimonialDto(doc);
  }

  async adminListTestimonials(status?: string) {
    const filter: Record<string, unknown> = { deletedAt: null };
    if (status && status !== "all") filter.status = status;
    const docs = await Testimonial.find(filter).sort({ status: 1, order: 1, createdAt: -1 });
    return docs.map(mapTestimonialDto);
  }

  async adminUpdateTestimonial(actor: { id: string; displayName: string; role: string }, id: string, input: TestimonialAdminUpdateInput, ip?: string) {
    const oid = ensureValidObjectId(id, "testimonial");
    const doc = await Testimonial.findOne({ _id: oid, deletedAt: null });
    if (!doc) throw new AppError("Testimonial not found", 404, "NOT_FOUND");
    if (input.status !== undefined && !hasCmsPermission(actor.role, "cms:content:publish") && !hasCmsPermission(actor.role, "cms:moderation:manage")) {
      throw new AppError("Moderation permission required", 403, "FORBIDDEN");
    }
    if (input.status === "APPROVED" && !hasCmsPermission(actor.role, "cms:content:publish")) {
      throw new AppError("Publisher or Admin permission required to approve and publish testimonials", 403, "FORBIDDEN");
    }
    Object.assign(doc, input);
    if (input.status !== undefined) {
      doc.moderatedBy = new mongoose.Types.ObjectId(actor.id);
      doc.moderatedAt = new Date();
    }
    await doc.save();

    await recordCmsAudit({
      actorId: actor.id,
      actorName: actor.displayName,
      actorRole: actor.role,
      action: "CMS_TESTIMONIAL_UPDATED",
      targetType: "testimonial",
      targetId: doc._id.toString(),
      summary: `Updated testimonial by "${doc.authorName}" (${doc.status})`,
      ipAddress: ip,
    });

    void triggerNextRevalidation(["/", "/testimonials"]);
    return mapTestimonialDto(doc);
  }

  async adminDeleteTestimonial(actor: { id: string; displayName: string; role: string }, id: string, ip?: string) {
    const oid = ensureValidObjectId(id, "testimonial");
    const doc = await Testimonial.findOne({ _id: oid, deletedAt: null });
    if (!doc) throw new AppError("Testimonial not found", 404, "NOT_FOUND");
    doc.deletedAt = new Date();
    doc.status = "ARCHIVED";
    await doc.save();
    await recordCmsAudit({
      actorId: actor.id,
      actorName: actor.displayName,
      actorRole: actor.role,
      action: "CMS_TESTIMONIAL_DELETED",
      targetType: "testimonial",
      targetId: doc._id.toString(),
      summary: `Deleted testimonial by "${doc.authorName}"`,
      ipAddress: ip,
    });
    void triggerNextRevalidation(["/", "/testimonials"]);
  }

  // ---------------- FAQS ----------------
  async listPublicFaqs(params: { category?: string; search?: string; homepageOnly?: boolean }) {
    await ensureInitialCmsData();
    const filter: Record<string, unknown> = { status: "PUBLISHED", deletedAt: null };
    if (params.category && params.category !== "all") filter.category = params.category;
    if (params.homepageOnly) filter.showOnHome = true;
    if (params.search?.trim()) {
      const rx = escapeRegex(params.search.trim().slice(0, 80));
      filter.$or = [{ question: { $regex: rx, $options: "i" } }, { answer: { $regex: rx, $options: "i" } }];
    }
    const docs = await FaqItem.find(filter).sort({ order: 1, createdAt: 1 });
    return docs.map(mapFaqDto);
  }

  async adminListFaqs() {
    await ensureInitialCmsData();
    const docs = await FaqItem.find({ deletedAt: null }).sort({ category: 1, order: 1, createdAt: 1 });
    return docs.map(mapFaqDto);
  }

  async adminCreateFaq(actor: { id: string; displayName: string; role: string }, input: FaqCreateInput, ip?: string) {
    const doc = await FaqItem.create({
      ...input,
      answer: sanitizeRichHtml(input.answer || ""),
      status: "DRAFT",
      createdBy: new mongoose.Types.ObjectId(actor.id),
      updatedBy: new mongoose.Types.ObjectId(actor.id),
    });
    await recordCmsAudit({
      actorId: actor.id,
      actorName: actor.displayName,
      actorRole: actor.role,
      action: "CMS_FAQ_CREATED",
      targetType: "faq",
      targetId: doc._id.toString(),
      summary: `Created FAQ "${doc.question.slice(0, 80)}"`,
      ipAddress: ip,
    });
    return mapFaqDto(doc);
  }

  async adminUpdateFaq(actor: { id: string; displayName: string; role: string }, id: string, input: FaqUpdateInput, ip?: string) {
    const oid = ensureValidObjectId(id, "FAQ");
    const doc = await FaqItem.findOne({ _id: oid, deletedAt: null });
    if (!doc) throw new AppError("FAQ not found", 404, "NOT_FOUND");
    Object.assign(doc, {
      ...input,
      ...(input.answer !== undefined ? { answer: sanitizeRichHtml(input.answer) } : {}),
      updatedBy: new mongoose.Types.ObjectId(actor.id),
    });
    await doc.save();
    await recordCmsAudit({
      actorId: actor.id,
      actorName: actor.displayName,
      actorRole: actor.role,
      action: "CMS_FAQ_UPDATED",
      targetType: "faq",
      targetId: doc._id.toString(),
      summary: `Updated FAQ "${doc.question.slice(0, 80)}"`,
      ipAddress: ip,
    });
    if (doc.status === "PUBLISHED") void triggerNextRevalidation(["/", "/faq", "/support/faq"]);
    return mapFaqDto(doc);
  }

  async adminPublishFaq(actor: { id: string; displayName: string; role: string }, id: string, action: "publish" | "unpublish" | "archive", ip?: string) {
    const oid = ensureValidObjectId(id, "FAQ");
    const doc = await FaqItem.findOne({ _id: oid, deletedAt: null });
    if (!doc) throw new AppError("FAQ not found", 404, "NOT_FOUND");
    doc.status = action === "publish" ? "PUBLISHED" : action === "archive" ? "ARCHIVED" : "DRAFT";
    doc.updatedBy = new mongoose.Types.ObjectId(actor.id);
    await doc.save();
    await recordCmsAudit({
      actorId: actor.id,
      actorName: actor.displayName,
      actorRole: actor.role,
      action: `CMS_FAQ_${action.toUpperCase()}`,
      targetType: "faq",
      targetId: doc._id.toString(),
      summary: `Set FAQ "${doc.question.slice(0, 60)}" to ${doc.status}`,
      ipAddress: ip,
    });
    void triggerNextRevalidation(["/", "/faq", "/support/faq"]);
    return mapFaqDto(doc);
  }

  async adminDeleteFaq(actor: { id: string; displayName: string; role: string }, id: string, ip?: string) {
    const oid = ensureValidObjectId(id, "FAQ");
    const doc = await FaqItem.findOne({ _id: oid, deletedAt: null });
    if (!doc) throw new AppError("FAQ not found", 404, "NOT_FOUND");
    doc.deletedAt = new Date();
    doc.status = "ARCHIVED";
    await doc.save();
    await recordCmsAudit({
      actorId: actor.id,
      actorName: actor.displayName,
      actorRole: actor.role,
      action: "CMS_FAQ_DELETED",
      targetType: "faq",
      targetId: doc._id.toString(),
      summary: `Deleted FAQ "${doc.question.slice(0, 60)}"`,
      ipAddress: ip,
    });
    void triggerNextRevalidation(["/", "/faq", "/support/faq"]);
  }
}

export const cmsContentService = new CmsContentService();
