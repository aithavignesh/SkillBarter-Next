import mongoose from "mongoose";
import {
  BlogCategoryDto,
  BlogPostDto,
  CareerDto,
  ClientPartnerDto,
  CmsPageDto,
  CmsRevisionDto,
  ContactEnquiryDto,
  FaqItemDto,
  JobApplicationDto,
  MediaAssetDto,
  ServiceItemDto,
  TestimonialDto,
} from "@skillbarter/shared";
import {
  BlogPost,
  CmsAuditLog,
  CmsPage,
  CmsRevision,
  type IBlogCategory,
  type IBlogPost,
  type ICareer,
  type IClientPartner,
  type ICmsPage,
  type IContactEnquiry,
  type IFaqItem,
  type IJobApplication,
  type IMediaAsset,
  type IServiceItem,
  type ITestimonial,
} from "../../models";
import { AppError } from "../../middleware/errorHandler";

export function escapeRegex(value: string): string {
  return [...value]
    .map((character) => (".*+?^${}()|[]\\".includes(character) ? "\\" + character : character))
    .join("");
}

export function ensureValidObjectId(id: string, entityLabel = "Resource"): mongoose.Types.ObjectId {
  if (!mongoose.Types.ObjectId.isValid(id)) {
    throw new AppError(`Invalid ${entityLabel} identifier`, 400, "INVALID_ID");
  }
  return new mongoose.Types.ObjectId(id);
}

export async function promoteDueScheduledContent(): Promise<void> {
  const now = new Date();
  const [duePages, duePosts] = await Promise.all([
    CmsPage.find({ status: "SCHEDULED", scheduledFor: { $lte: now }, deletedAt: null }).select("_id scheduledFor").lean(),
    BlogPost.find({ status: "SCHEDULED", scheduledFor: { $lte: now }, deletedAt: null }).select("_id scheduledFor").lean(),
  ]);

  if (duePages.length > 0) {
    await Promise.all(
      duePages.map((p) =>
        CmsPage.updateOne(
          { _id: p._id, status: "SCHEDULED" },
          { $set: { status: "PUBLISHED", publishedAt: p.scheduledFor || now } }
        )
      )
    );
  }

  if (duePosts.length > 0) {
    await Promise.all(
      duePosts.map((post) =>
        BlogPost.updateOne(
          { _id: post._id, status: "SCHEDULED" },
          { $set: { status: "PUBLISHED", publishedAt: post.scheduledFor || now } }
        )
      )
    );
  }
}

export async function recordCmsAudit(input: {
  actorId: string;
  actorName: string;
  actorRole: string;
  action: string;
  targetType: string;
  targetId?: string;
  summary: string;
  details?: Record<string, unknown>;
  ipAddress?: string;
}): Promise<void> {
  await CmsAuditLog.create({
    actorId: new mongoose.Types.ObjectId(input.actorId),
    actorName: input.actorName,
    actorRole: input.actorRole,
    action: input.action,
    targetType: input.targetType,
    targetId: input.targetId,
    summary: input.summary,
    details: input.details || {},
    ipAddress: input.ipAddress,
    timestamp: new Date(),
  });
}

export async function createCmsRevision(input: {
  entityType: "page" | "blog_post" | "service" | "faq";
  entityId: mongoose.Types.ObjectId;
  status: "DRAFT" | "IN_REVIEW" | "SCHEDULED" | "PUBLISHED" | "ARCHIVED";
  summary: string;
  snapshot: Record<string, unknown>;
  editorId?: string;
  editorName?: string;
}): Promise<void> {
  const latest = await CmsRevision.findOne({
    entityType: input.entityType,
    entityId: input.entityId,
  })
    .sort({ version: -1 })
    .select("version")
    .lean();

  await CmsRevision.create({
    entityType: input.entityType,
    entityId: input.entityId,
    version: (latest?.version || 0) + 1,
    status: input.status,
    summary: input.summary,
    snapshot: input.snapshot,
    editorId: input.editorId ? new mongoose.Types.ObjectId(input.editorId) : undefined,
    editorName: input.editorName || "Administrator",
    createdAt: new Date(),
  });
}

export function mapPageDto(
  doc: ICmsPage,
  options: { preferDraftSnapshot?: boolean } = {}
): CmsPageDto {
  const hasPendingDraft = Boolean(doc.draftSnapshot && doc.draftSnapshot.updatedAt);
  const draft = options.preferDraftSnapshot && hasPendingDraft ? doc.draftSnapshot : null;
  const activeSeo = draft?.seo ?? doc.seo;
  const activeSections = draft?.sections ?? doc.sections ?? [];

  return {
    id: doc._id.toString(),
    slug: doc.slug,
    title: draft?.title ?? doc.title,
    pageType: doc.pageType,
    summary: draft?.summary ?? doc.summary ?? "",
    status: doc.status,
    scheduledFor: doc.scheduledFor ? doc.scheduledFor.toISOString() : undefined,
    publishedAt: doc.publishedAt ? doc.publishedAt.toISOString() : undefined,
    effectiveDate: draft?.effectiveDate ?? doc.effectiveDate ?? "",
    legalReviewNote: draft?.legalReviewNote ?? doc.legalReviewNote ?? "",
    showInNav: Boolean(draft?.showInNav ?? doc.showInNav),
    navOrder: draft?.navOrder ?? doc.navOrder ?? 50,
    hasPendingDraft,
    seo: {
      title: activeSeo?.title || "",
      description: activeSeo?.description || "",
      canonicalUrl: activeSeo?.canonicalUrl || "",
      ogImage: activeSeo?.ogImage || "",
      noIndex: Boolean(activeSeo?.noIndex),
    },
    sections: [...activeSections]
      .map((section) => ({
        id: section.id,
        type: section.type,
        title: section.title || "",
        subtitle: section.subtitle || "",
        badge: section.badge || "",
        body: section.body || "",
        visible: section.visible !== false,
        order: section.order ?? 0,
        mediaUrl: section.mediaUrl || "",
        mediaAlt: section.mediaAlt || "",
        videoUrl: section.videoUrl || "",
        backgroundStyle: section.backgroundStyle || "light",
        ctaPrimary: section.ctaPrimary?.label ? { label: section.ctaPrimary.label, href: section.ctaPrimary.href || "/" } : undefined,
        ctaSecondary: section.ctaSecondary?.label ? { label: section.ctaSecondary.label, href: section.ctaSecondary.href || "/" } : undefined,
        items: (section.items || []).map((item) => ({
          id: item.id,
          title: item.title || "",
          subtitle: item.subtitle || "",
          description: item.description || "",
          badge: item.badge || "",
          value: item.value || "",
          imageUrl: item.imageUrl || "",
          href: item.href || "",
          icon: item.icon || "",
        })),
        metadata:
          section.metadata instanceof Map
            ? Object.fromEntries(section.metadata.entries())
            : (section.metadata as Record<string, string>) || {},
      }))
      .sort((a, b) => a.order - b.order),
    createdAt: doc.createdAt.toISOString(),
    updatedAt: doc.updatedAt.toISOString(),
  };
}

export function mapRevisionDto(doc: {
  _id: mongoose.Types.ObjectId;
  entityType: "page" | "blog_post" | "service" | "faq";
  entityId: mongoose.Types.ObjectId;
  version: number;
  status: "DRAFT" | "IN_REVIEW" | "SCHEDULED" | "PUBLISHED" | "ARCHIVED";
  summary: string;
  editorName?: string;
  createdAt: Date;
}): CmsRevisionDto {
  return {
    id: doc._id.toString(),
    entityType: doc.entityType,
    entityId: doc.entityId.toString(),
    version: doc.version,
    status: doc.status,
    summary: doc.summary,
    editorName: doc.editorName,
    createdAt: doc.createdAt.toISOString(),
  };
}

export function mapBlogCategoryDto(doc: IBlogCategory): BlogCategoryDto {
  return {
    id: doc._id.toString(),
    name: doc.name,
    slug: doc.slug,
    description: doc.description || "",
    color: doc.color || "#d31d24",
    order: doc.order ?? 0,
    isActive: doc.isActive !== false,
  };
}

export function mapBlogPostDto(doc: IBlogPost): BlogPostDto {
  return {
    id: doc._id.toString(),
    title: doc.title,
    slug: doc.slug,
    excerpt: doc.excerpt,
    content: doc.content,
    categoryId: doc.categoryId.toString(),
    categoryName: doc.categoryName,
    categorySlug: doc.categorySlug,
    tags: doc.tags || [],
    coverImageUrl: doc.coverImageUrl || "",
    coverImageAlt: doc.coverImageAlt || "",
    authorName: doc.authorName,
    authorRole: doc.authorRole || "Team",
    isFeatured: Boolean(doc.isFeatured),
    status: doc.status,
    scheduledFor: doc.scheduledFor ? doc.scheduledFor.toISOString() : undefined,
    publishedAt: doc.publishedAt ? doc.publishedAt.toISOString() : undefined,
    readingTimeMinutes: doc.readingTimeMinutes || 3,
    seo: {
      title: doc.seo?.title || "",
      description: doc.seo?.description || "",
      canonicalUrl: doc.seo?.canonicalUrl || "",
      ogImage: doc.seo?.ogImage || "",
      noIndex: Boolean(doc.seo?.noIndex),
    },
    createdAt: doc.createdAt.toISOString(),
    updatedAt: doc.updatedAt.toISOString(),
  };
}

export function mapServiceDto(doc: IServiceItem): ServiceItemDto {
  return {
    id: doc._id.toString(),
    slug: doc.slug,
    name: doc.name,
    itemType: doc.itemType,
    category: doc.category,
    shortDescription: doc.shortDescription,
    description: doc.description,
    features: doc.features || [],
    benefits: doc.benefits || [],
    useCases: doc.useCases || [],
    pricingLabel: doc.pricingLabel || "Free / Skill Exchange",
    pricingAmount: doc.pricingAmount || "",
    billingPeriod: doc.billingPeriod || "",
    comparisonHighlight: doc.comparisonHighlight || "",
    imageUrl: doc.imageUrl || "",
    galleryUrls: doc.galleryUrls || [],
    ctaLabel: doc.ctaLabel || "Get Started",
    ctaHref: doc.ctaHref || "/register",
    isFeatured: Boolean(doc.isFeatured),
    order: doc.order ?? 0,
    status: doc.status,
    publishedAt: doc.publishedAt ? doc.publishedAt.toISOString() : undefined,
    createdAt: doc.createdAt.toISOString(),
    updatedAt: doc.updatedAt.toISOString(),
  };
}

export function mapCareerDto(doc: ICareer): CareerDto {
  return {
    id: doc._id.toString(),
    slug: doc.slug,
    title: doc.title,
    department: doc.department,
    location: doc.location,
    employmentType: doc.employmentType,
    experienceLevel: doc.experienceLevel || "",
    summary: doc.summary,
    description: doc.description,
    requirements: doc.requirements || [],
    responsibilities: doc.responsibilities || [],
    benefits: doc.benefits || [],
    salaryRange: doc.salaryRange || "",
    applicationDeadline: doc.applicationDeadline ? doc.applicationDeadline.toISOString() : undefined,
    isInternship: Boolean(doc.isInternship),
    status: doc.status,
    publishedAt: doc.publishedAt ? doc.publishedAt.toISOString() : undefined,
    createdAt: doc.createdAt.toISOString(),
    updatedAt: doc.updatedAt.toISOString(),
  };
}

export function mapApplicationDto(doc: IJobApplication): JobApplicationDto {
  return {
    id: doc._id.toString(),
    careerId: doc.careerId.toString(),
    careerTitle: doc.careerTitle,
    fullName: doc.fullName,
    email: doc.email,
    phone: doc.phone,
    resumeAssetId: doc.resumeAssetId ? doc.resumeAssetId.toString() : undefined,
    resumeFilename: doc.resumeFilename,
    linkedinUrl: doc.linkedinUrl || "",
    portfolioUrl: doc.portfolioUrl || "",
    relevantExperience: doc.relevantExperience,
    coverLetter: doc.coverLetter,
    status: doc.status,
    internalNotes: (doc.internalNotes || []).map((entry) => ({
      note: entry.note,
      authorName: entry.authorName,
      createdAt: entry.createdAt.toISOString(),
    })),
    lastNotifiedStatus: doc.lastNotifiedStatus,
    createdAt: doc.createdAt.toISOString(),
    updatedAt: doc.updatedAt.toISOString(),
  };
}

export function mapEnquiryDto(doc: IContactEnquiry): ContactEnquiryDto {
  return {
    id: doc._id.toString(),
    name: doc.name,
    email: doc.email,
    phone: doc.phone || "",
    subject: doc.subject,
    category: doc.category,
    message: doc.message,
    status: doc.status,
    assignedTo: doc.assignedTo ? doc.assignedTo.toString() : undefined,
    assignedToName: doc.assignedToName,
    internalNotes: (doc.internalNotes || []).map((entry) => ({
      note: entry.note,
      authorName: entry.authorName,
      createdAt: entry.createdAt.toISOString(),
    })),
    replySentAt: doc.replySentAt ? doc.replySentAt.toISOString() : undefined,
    lastReplyMessage: doc.lastReplyMessage,
    createdAt: doc.createdAt.toISOString(),
    updatedAt: doc.updatedAt.toISOString(),
  };
}

export function mapClientPartnerDto(doc: IClientPartner): ClientPartnerDto {
  return {
    id: doc._id.toString(),
    slug: doc.slug,
    name: doc.name,
    entryType: doc.entryType,
    logoUrl: doc.logoUrl || "",
    websiteUrl: doc.websiteUrl || "",
    description: doc.description,
    collaborationDetails: doc.collaborationDetails || "",
    caseStudySummary: doc.caseStudySummary || "",
    caseStudyUrl: doc.caseStudyUrl || "",
    category: doc.category || "Technology",
    featuredOnHome: Boolean(doc.featuredOnHome),
    order: doc.order ?? 0,
    status: doc.status,
    publishedAt: doc.publishedAt ? doc.publishedAt.toISOString() : undefined,
    createdAt: doc.createdAt.toISOString(),
    updatedAt: doc.updatedAt.toISOString(),
  };
}

export function mapTestimonialDto(doc: ITestimonial): TestimonialDto {
  return {
    id: doc._id.toString(),
    authorName: doc.authorName,
    authorRole: doc.authorRole,
    company: doc.company || "",
    avatarUrl: doc.avatarUrl || "",
    rating: doc.rating,
    quote: doc.quote,
    story: doc.story || "",
    exchangeTopic: doc.exchangeTopic || "",
    videoUrl: doc.videoUrl || "",
    status: doc.status,
    showOnHomepage: Boolean(doc.showOnHomepage),
    featured: Boolean(doc.featured),
    order: doc.order ?? 0,
    createdAt: doc.createdAt.toISOString(),
    updatedAt: doc.updatedAt.toISOString(),
  };
}

export function mapFaqDto(doc: IFaqItem): FaqItemDto {
  return {
    id: doc._id.toString(),
    question: doc.question,
    answer: doc.answer,
    category: doc.category,
    relatedLinks: (doc.relatedLinks || []).map((link) => ({
      label: link.label || "",
      href: link.href || "/",
    })),
    order: doc.order ?? 0,
    showOnHome: Boolean(doc.showOnHome),
    status: doc.status,
    createdAt: doc.createdAt.toISOString(),
    updatedAt: doc.updatedAt.toISOString(),
  };
}

export function mapMediaAssetDto(doc: IMediaAsset): MediaAssetDto {
  return {
    id: doc._id.toString(),
    filename: doc.filename,
    originalName: doc.originalName,
    mimeType: doc.mimeType,
    sizeBytes: doc.sizeBytes,
    kind: doc.kind,
    category: doc.category,
    storageProvider: doc.storageProvider,
    url: doc.url,
    altText: doc.altText || "",
    caption: doc.caption || "",
    width: doc.width,
    height: doc.height,
    variants: (doc.variants || []).map((variant) => ({
      label: variant.label,
      url: variant.url,
      width: variant.width,
      height: variant.height,
    })),
    isPrivate: Boolean(doc.isPrivate),
    createdAt: doc.createdAt.toISOString(),
    updatedAt: doc.updatedAt.toISOString(),
  };
}
