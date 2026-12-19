import { z } from "zod";

export const USER_ROLES = [
  "user",
  "content_admin",
  "publisher",
  "hr_admin",
  "support_admin",
  "admin",
  "owner",
] as const;

export type UserRole = (typeof USER_ROLES)[number];

export const ADMIN_PANEL_ROLES = [
  "owner",
  "admin",
  "content_admin",
  "publisher",
  "hr_admin",
  "support_admin",
] as const;

export type AdminPanelRole = (typeof ADMIN_PANEL_ROLES)[number];

export const CMS_PERMISSIONS = [
  "cms:dashboard",
  "cms:content:edit",
  "cms:content:publish",
  "cms:content:delete",
  "cms:media:manage",
  "cms:careers:manage",
  "cms:enquiries:manage",
  "cms:moderation:manage",
  "cms:audit:view",
] as const;

export type CmsPermission = (typeof CMS_PERMISSIONS)[number];

const ROLE_PERMISSIONS: Record<UserRole, readonly CmsPermission[]> = {
  user: [],
  content_admin: [
    "cms:dashboard",
    "cms:content:edit",
    "cms:media:manage",
    "cms:moderation:manage",
    "cms:audit:view",
  ],
  publisher: [
    "cms:dashboard",
    "cms:content:publish",
    "cms:media:manage",
    "cms:moderation:manage",
    "cms:audit:view",
  ],
  hr_admin: [
    "cms:dashboard",
    "cms:careers:manage",
    "cms:audit:view",
  ],
  support_admin: [
    "cms:dashboard",
    "cms:enquiries:manage",
    "cms:audit:view",
  ],
  admin: [...CMS_PERMISSIONS],
  owner: [...CMS_PERMISSIONS],
};

export function isCmsAdminRole(role?: string): role is AdminPanelRole {
  return Boolean(role && (ADMIN_PANEL_ROLES as readonly string[]).includes(role));
}

export function hasCmsPermission(role: string | undefined, permission: CmsPermission): boolean {
  if (!role || !(USER_ROLES as readonly string[]).includes(role)) return false;
  return ROLE_PERMISSIONS[role as UserRole].includes(permission);
}

export function getRoleLabel(role?: string): string {
  switch (role) {
    case "owner":
      return "Owner / Super Admin";
    case "admin":
      return "Administrator";
    case "content_admin":
      return "Content Administrator";
    case "publisher":
      return "Publisher";
    case "hr_admin":
      return "HR Administrator";
    case "support_admin":
      return "Support Administrator";
    default:
      return "Member";
  }
}

export const slugSchema = z
  .string()
  .trim()
  .toLowerCase()
  .min(2, "Slug must be at least 2 characters")
  .max(120, "Slug must be 120 characters or fewer")
  .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, "Slug may only contain lowercase letters, numbers, and single hyphens");

export const safeUrlOrPathSchema = z
  .string()
  .trim()
  .max(1000)
  .refine(
    (value) => {
      if (!value) return true;
      if (value.startsWith("/") && !value.startsWith("//")) return true;
      try {
        const parsed = new URL(value);
        return parsed.protocol === "https:" || parsed.protocol === "http:";
      } catch {
        return false;
      }
    },
    { message: "Must be a relative path (/...) or an http(s) URL" }
  );

export const cmsPublicationStatusSchema = z.enum([
  "DRAFT",
  "IN_REVIEW",
  "SCHEDULED",
  "PUBLISHED",
  "ARCHIVED",
]);
export type CmsPublicationStatus = z.infer<typeof cmsPublicationStatusSchema>;

export const cmsPageTypeSchema = z.enum([
  "home",
  "about",
  "services",
  "blog",
  "careers",
  "contact",
  "clients",
  "testimonials",
  "faq",
  "privacy",
  "terms",
  "custom",
]);
export type CmsPageType = z.infer<typeof cmsPageTypeSchema>;

export const cmsBlockTypeSchema = z.enum([
  "hero",
  "text",
  "image_text",
  "feature_grid",
  "stats",
  "testimonials",
  "faq",
  "cta",
  "gallery",
  "team",
  "milestones",
  "values",
  "legal_section",
  "contact_info",
  "rich_text",
]);
export type CmsBlockType = z.infer<typeof cmsBlockTypeSchema>;

export const cmsCtaSchema = z.object({
  label: z.string().trim().max(80),
  href: safeUrlOrPathSchema,
});

export const cmsBlockItemSchema = z.object({
  id: z.string().trim().min(1).max(80),
  title: z.string().trim().max(180).default(""),
  subtitle: z.string().trim().max(240).optional().default(""),
  description: z.string().trim().max(2000).optional().default(""),
  badge: z.string().trim().max(80).optional().default(""),
  value: z.string().trim().max(80).optional().default(""),
  imageUrl: safeUrlOrPathSchema.optional().default(""),
  href: safeUrlOrPathSchema.optional().default(""),
  icon: z.string().trim().max(60).optional().default(""),
});
export type CmsBlockItem = z.infer<typeof cmsBlockItemSchema>;

export const cmsSectionSchema = z.object({
  id: z.string().trim().min(1).max(80),
  type: cmsBlockTypeSchema,
  title: z.string().trim().max(220).default(""),
  subtitle: z.string().trim().max(500).optional().default(""),
  badge: z.string().trim().max(100).optional().default(""),
  body: z.string().max(40000).optional().default(""),
  visible: z.boolean().default(true),
  order: z.number().int().min(0).max(500).default(0),
  mediaUrl: safeUrlOrPathSchema.optional().default(""),
  mediaAlt: z.string().trim().max(240).optional().default(""),
  videoUrl: safeUrlOrPathSchema.optional().default(""),
  backgroundStyle: z.enum(["light", "dark", "accent", "subtle"]).default("light"),
  ctaPrimary: cmsCtaSchema.optional(),
  ctaSecondary: cmsCtaSchema.optional(),
  items: z.array(cmsBlockItemSchema).max(50).optional().default([]),
  metadata: z.record(z.string(), z.string().max(1000)).optional().default({}),
});
export type CmsSection = z.infer<typeof cmsSectionSchema>;

export const cmsSeoSchema = z.object({
  title: z.string().trim().max(160).optional().default(""),
  description: z.string().trim().max(320).optional().default(""),
  canonicalUrl: safeUrlOrPathSchema.optional().default(""),
  ogImage: safeUrlOrPathSchema.optional().default(""),
  noIndex: z.boolean().optional().default(false),
});
export type CmsSeo = z.infer<typeof cmsSeoSchema>;

export const cmsPageCreateSchema = z.object({
  slug: slugSchema,
  title: z.string().trim().min(2).max(160),
  pageType: cmsPageTypeSchema.default("custom"),
  summary: z.string().trim().max(600).optional().default(""),
  seo: cmsSeoSchema.optional().default({ title: "", description: "", canonicalUrl: "", ogImage: "", noIndex: false }),
  sections: z.array(cmsSectionSchema).max(40).default([]),
  showInNav: z.boolean().optional().default(false),
  navOrder: z.number().int().min(0).max(200).optional().default(50),
  effectiveDate: z.string().trim().max(80).optional().default(""),
  legalReviewNote: z.string().trim().max(500).optional().default(""),
});
export type CmsPageCreateInput = z.infer<typeof cmsPageCreateSchema>;

export const cmsPageUpdateSchema = cmsPageCreateSchema.partial().extend({
  saveAsDraft: z.boolean().optional(),
});
export type CmsPageUpdateInput = z.infer<typeof cmsPageUpdateSchema>;

export const cmsPublishActionSchema = z.object({
  action: z.enum(["publish", "unpublish", "schedule", "archive", "submit_review"]),
  scheduledFor: z.string().datetime().optional(),
  note: z.string().trim().max(400).optional(),
});
export type CmsPublishActionInput = z.infer<typeof cmsPublishActionSchema>;

export const blogCategorySchema = z.object({
  name: z.string().trim().min(2).max(80),
  slug: slugSchema,
  description: z.string().trim().max(400).optional().default(""),
  color: z.string().trim().max(40).optional().default("#d31d24"),
  order: z.number().int().min(0).max(200).optional().default(0),
  isActive: z.boolean().optional().default(true),
});
export type BlogCategoryInput = z.infer<typeof blogCategorySchema>;

export const blogPostCreateSchema = z.object({
  title: z.string().trim().min(3).max(180),
  slug: slugSchema,
  excerpt: z.string().trim().min(10).max(500),
  content: z.string().min(20).max(120000),
  categoryId: z.string().trim().min(1),
  tags: z.array(z.string().trim().min(1).max(40)).max(15).optional().default([]),
  coverImageUrl: safeUrlOrPathSchema.optional().default(""),
  coverImageAlt: z.string().trim().max(240).optional().default(""),
  authorName: z.string().trim().max(80).optional(),
  authorRole: z.string().trim().max(80).optional(),
  isFeatured: z.boolean().optional().default(false),
  seo: cmsSeoSchema.optional().default({ title: "", description: "", canonicalUrl: "", ogImage: "", noIndex: false }),
});
export type BlogPostCreateInput = z.infer<typeof blogPostCreateSchema>;
export const blogPostUpdateSchema = blogPostCreateSchema.partial();
export type BlogPostUpdateInput = z.infer<typeof blogPostUpdateSchema>;

export const serviceItemCreateSchema = z.object({
  slug: slugSchema,
  name: z.string().trim().min(2).max(140),
  itemType: z.enum(["service", "product"]).default("service"),
  category: z.string().trim().min(2).max(80).default("Platform"),
  shortDescription: z.string().trim().min(10).max(400),
  description: z.string().trim().min(10).max(15000),
  features: z.array(z.string().trim().min(1).max(200)).max(25).optional().default([]),
  benefits: z.array(z.string().trim().min(1).max(200)).max(25).optional().default([]),
  useCases: z.array(z.string().trim().min(1).max(240)).max(20).optional().default([]),
  pricingLabel: z.string().trim().max(120).optional().default("Free / Skill Exchange"),
  pricingAmount: z.string().trim().max(80).optional().default(""),
  billingPeriod: z.string().trim().max(60).optional().default(""),
  comparisonHighlight: z.string().trim().max(240).optional().default(""),
  imageUrl: safeUrlOrPathSchema.optional().default(""),
  galleryUrls: z.array(safeUrlOrPathSchema).max(10).optional().default([]),
  ctaLabel: z.string().trim().max(60).optional().default("Get Started"),
  ctaHref: safeUrlOrPathSchema.optional().default("/register"),
  isFeatured: z.boolean().optional().default(false),
  order: z.number().int().min(0).max(200).optional().default(0),
});
export type ServiceItemCreateInput = z.infer<typeof serviceItemCreateSchema>;
export const serviceItemUpdateSchema = serviceItemCreateSchema.partial();
export type ServiceItemUpdateInput = z.infer<typeof serviceItemUpdateSchema>;

export const careerCreateSchema = z.object({
  slug: slugSchema,
  title: z.string().trim().min(2).max(160),
  department: z.string().trim().min(2).max(80),
  location: z.string().trim().min(2).max(120).default("Remote / Hybrid"),
  employmentType: z.enum(["full_time", "part_time", "internship", "contract"]).default("full_time"),
  experienceLevel: z.string().trim().max(80).optional().default("Mid-Level"),
  summary: z.string().trim().min(10).max(500),
  description: z.string().min(20).max(30000),
  requirements: z.array(z.string().trim().min(1).max(300)).max(30).optional().default([]),
  responsibilities: z.array(z.string().trim().min(1).max(300)).max(30).optional().default([]),
  benefits: z.array(z.string().trim().min(1).max(240)).max(20).optional().default([]),
  salaryRange: z.string().trim().max(120).optional().default(""),
  applicationDeadline: z.string().datetime().optional().or(z.literal("")),
  isInternship: z.boolean().optional().default(false),
});
export type CareerCreateInput = z.infer<typeof careerCreateSchema>;
export const careerUpdateSchema = careerCreateSchema.partial();
export type CareerUpdateInput = z.infer<typeof careerUpdateSchema>;

export const JOB_APPLICATION_STATUSES = [
  "NEW",
  "IN_REVIEW",
  "SHORTLISTED",
  "INTERVIEW",
  "OFFERED",
  "REJECTED",
  "HIRED",
] as const;
export type JobApplicationStatus = (typeof JOB_APPLICATION_STATUSES)[number];

export const jobApplicationSubmitSchema = z.object({
  fullName: z.string().trim().min(2, "Full name is required").max(120),
  email: z.string().trim().toLowerCase().email("Valid email address is required"),
  phone: z.string().trim().min(7, "Phone number is required").max(24),
  linkedinUrl: safeUrlOrPathSchema.optional().default(""),
  portfolioUrl: safeUrlOrPathSchema.optional().default(""),
  relevantExperience: z.string().trim().min(10, "Please describe your relevant experience").max(3000),
  coverLetter: z.string().trim().min(20, "Please include a brief cover letter").max(6000),
  websiteHoneypot: z.string().optional(),
});

export const jobApplicationUpdateSchema = z.object({
  status: z.enum(JOB_APPLICATION_STATUSES).optional(),
  note: z.string().trim().min(1).max(2000).optional(),
  notifyApplicant: z.boolean().optional().default(false),
  notificationMessage: z.string().trim().max(2000).optional(),
});

export const ENQUIRY_CATEGORIES = [
  "general",
  "support",
  "partnerships",
  "enterprise",
  "press",
  "legal",
  "other",
] as const;

export const ENQUIRY_STATUSES = ["NEW", "IN_PROGRESS", "RESOLVED", "SPAM", "ARCHIVED"] as const;

export const contactEnquirySubmitSchema = z.object({
  name: z.string().trim().min(2, "Name is required").max(120),
  email: z.string().trim().toLowerCase().email("Valid email address is required"),
  phone: z.string().trim().max(24).optional().default(""),
  subject: z.string().trim().min(3, "Subject is required").max(180),
  category: z.enum(ENQUIRY_CATEGORIES).default("general"),
  message: z.string().trim().min(15, "Message must be at least 15 characters").max(5000),
  websiteHoneypot: z.string().optional(),
});

export const contactEnquiryUpdateSchema = z.object({
  status: z.enum(ENQUIRY_STATUSES).optional(),
  assignedTo: z.string().trim().optional().nullable(),
  note: z.string().trim().min(1).max(2000).optional(),
  replyMessage: z.string().trim().min(5).max(5000).optional(),
});

export const clientPartnerCreateSchema = z.object({
  slug: slugSchema,
  name: z.string().trim().min(2).max(120),
  entryType: z.enum(["client", "partner", "strategic_alliance", "technology_partner"]).default("partner"),
  logoUrl: safeUrlOrPathSchema.optional().default(""),
  websiteUrl: safeUrlOrPathSchema.optional().default(""),
  description: z.string().trim().min(10).max(2000),
  collaborationDetails: z.string().trim().max(4000).optional().default(""),
  caseStudySummary: z.string().trim().max(4000).optional().default(""),
  caseStudyUrl: safeUrlOrPathSchema.optional().default(""),
  category: z.string().trim().max(80).optional().default("Technology"),
  featuredOnHome: z.boolean().optional().default(false),
  order: z.number().int().min(0).max(200).optional().default(0),
});
export type ClientPartnerCreateInput = z.infer<typeof clientPartnerCreateSchema>;
export const clientPartnerUpdateSchema = clientPartnerCreateSchema.partial();
export type ClientPartnerUpdateInput = z.infer<typeof clientPartnerUpdateSchema>;

export const testimonialSubmitSchema = z.object({
  authorName: z.string().trim().min(2).max(100),
  authorRole: z.string().trim().min(2).max(100),
  company: z.string().trim().max(100).optional().default(""),
  rating: z.number().int().min(1).max(5),
  quote: z.string().trim().min(15).max(1000),
  story: z.string().trim().max(4000).optional().default(""),
  exchangeTopic: z.string().trim().max(120).optional().default(""),
  videoUrl: safeUrlOrPathSchema.optional().default(""),
  websiteHoneypot: z.string().optional(),
});
export type TestimonialSubmitInput = z.infer<typeof testimonialSubmitSchema>;

export const testimonialAdminUpdateSchema = z.object({
  authorName: z.string().trim().min(2).max(100).optional(),
  authorRole: z.string().trim().min(2).max(100).optional(),
  company: z.string().trim().max(100).optional(),
  avatarUrl: safeUrlOrPathSchema.optional(),
  rating: z.number().int().min(1).max(5).optional(),
  quote: z.string().trim().min(10).max(1000).optional(),
  story: z.string().trim().max(4000).optional(),
  exchangeTopic: z.string().trim().max(120).optional(),
  videoUrl: safeUrlOrPathSchema.optional(),
  status: z.enum(["PENDING", "APPROVED", "REJECTED", "ARCHIVED"]).optional(),
  showOnHomepage: z.boolean().optional(),
  featured: z.boolean().optional(),
  order: z.number().int().min(0).max(200).optional(),
});
export type TestimonialAdminUpdateInput = z.infer<typeof testimonialAdminUpdateSchema>;

export const faqCreateSchema = z.object({
  question: z.string().trim().min(5).max(300),
  answer: z.string().trim().min(10).max(12000),
  category: z.string().trim().min(2).max(80).default("General"),
  relatedLinks: z.array(cmsCtaSchema).max(6).optional().default([]),
  order: z.number().int().min(0).max(500).optional().default(0),
  showOnHome: z.boolean().optional().default(false),
});
export type FaqCreateInput = z.infer<typeof faqCreateSchema>;
export const faqUpdateSchema = faqCreateSchema.partial();
export type FaqUpdateInput = z.infer<typeof faqUpdateSchema>;

// DTO interfaces shared cleanly across backend & frontend
export interface CmsPageDto {
  id: string;
  slug: string;
  title: string;
  pageType: CmsPageType;
  summary: string;
  status: CmsPublicationStatus;
  scheduledFor?: string;
  publishedAt?: string;
  effectiveDate?: string;
  legalReviewNote?: string;
  showInNav: boolean;
  navOrder: number;
  seo: CmsSeo;
  sections: CmsSection[];
  hasPendingDraft?: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface CmsRevisionDto {
  id: string;
  entityType: "page" | "blog_post" | "service" | "faq";
  entityId: string;
  version: number;
  status: CmsPublicationStatus;
  summary: string;
  editorName?: string;
  createdAt: string;
}

export interface BlogCategoryDto {
  id: string;
  name: string;
  slug: string;
  description: string;
  color: string;
  order: number;
  isActive: boolean;
}

export interface BlogPostDto {
  id: string;
  title: string;
  slug: string;
  excerpt: string;
  content: string;
  categoryId: string;
  categoryName: string;
  categorySlug?: string;
  tags: string[];
  coverImageUrl: string;
  coverImageAlt: string;
  authorName: string;
  authorRole: string;
  isFeatured: boolean;
  status: CmsPublicationStatus;
  scheduledFor?: string;
  publishedAt?: string;
  readingTimeMinutes: number;
  seo: CmsSeo;
  createdAt: string;
  updatedAt: string;
}

export interface ServiceItemDto {
  id: string;
  slug: string;
  name: string;
  itemType: "service" | "product";
  category: string;
  shortDescription: string;
  description: string;
  features: string[];
  benefits: string[];
  useCases: string[];
  pricingLabel: string;
  pricingAmount: string;
  billingPeriod: string;
  comparisonHighlight: string;
  imageUrl: string;
  galleryUrls: string[];
  ctaLabel: string;
  ctaHref: string;
  isFeatured: boolean;
  order: number;
  status: "DRAFT" | "PUBLISHED" | "ARCHIVED";
  publishedAt?: string;
  createdAt: string;
  updatedAt: string;
}

export interface CareerDto {
  id: string;
  slug: string;
  title: string;
  department: string;
  location: string;
  employmentType: "full_time" | "part_time" | "internship" | "contract";
  experienceLevel: string;
  summary: string;
  description: string;
  requirements: string[];
  responsibilities: string[];
  benefits: string[];
  salaryRange: string;
  applicationDeadline?: string;
  isInternship: boolean;
  status: "DRAFT" | "PUBLISHED" | "CLOSED" | "ARCHIVED";
  publishedAt?: string;
  createdAt: string;
  updatedAt: string;
}

export interface JobApplicationDto {
  id: string;
  careerId: string;
  careerTitle: string;
  fullName: string;
  email: string;
  phone: string;
  resumeAssetId?: string;
  resumeFilename: string;
  linkedinUrl: string;
  portfolioUrl: string;
  relevantExperience: string;
  coverLetter: string;
  status: JobApplicationStatus;
  internalNotes: Array<{
    note: string;
    authorName: string;
    createdAt: string;
  }>;
  lastNotifiedStatus?: string;
  createdAt: string;
  updatedAt: string;
}

export interface ContactEnquiryDto {
  id: string;
  name: string;
  email: string;
  phone: string;
  subject: string;
  category: (typeof ENQUIRY_CATEGORIES)[number];
  message: string;
  status: (typeof ENQUIRY_STATUSES)[number];
  assignedTo?: string;
  assignedToName?: string;
  internalNotes: Array<{
    note: string;
    authorName: string;
    createdAt: string;
  }>;
  replySentAt?: string;
  lastReplyMessage?: string;
  createdAt: string;
  updatedAt: string;
}

export interface ClientPartnerDto {
  id: string;
  slug: string;
  name: string;
  entryType: "client" | "partner" | "strategic_alliance" | "technology_partner";
  logoUrl: string;
  websiteUrl: string;
  description: string;
  collaborationDetails: string;
  caseStudySummary: string;
  caseStudyUrl: string;
  category: string;
  featuredOnHome: boolean;
  order: number;
  status: "DRAFT" | "PUBLISHED" | "ARCHIVED";
  publishedAt?: string;
  createdAt: string;
  updatedAt: string;
}

export interface TestimonialDto {
  id: string;
  authorName: string;
  authorRole: string;
  company: string;
  avatarUrl: string;
  rating: number;
  quote: string;
  story: string;
  exchangeTopic: string;
  videoUrl: string;
  status: "PENDING" | "APPROVED" | "REJECTED" | "ARCHIVED";
  showOnHomepage: boolean;
  featured: boolean;
  order: number;
  createdAt: string;
  updatedAt: string;
}

export interface FaqItemDto {
  id: string;
  question: string;
  answer: string;
  category: string;
  relatedLinks: Array<{ label: string; href: string }>;
  order: number;
  showOnHome: boolean;
  status: "DRAFT" | "PUBLISHED" | "ARCHIVED";
  createdAt: string;
  updatedAt: string;
}

export interface MediaAssetDto {
  id: string;
  filename: string;
  originalName: string;
  mimeType: string;
  sizeBytes: number;
  kind: "image" | "video" | "document";
  category: string;
  storageProvider: "local" | "s3" | "external";
  url: string;
  altText: string;
  caption: string;
  width?: number;
  height?: number;
  variants: Array<{ label: string; url: string; width?: number; height?: number }>;
  isPrivate: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface CmsDashboardSummaryDto {
  totalPages: number;
  publishedPages: number;
  draftPages: number;
  scheduledPages: number;
  archivedPages: number;
  totalBlogPosts: number;
  publishedBlogPosts: number;
  activeJobs: number;
  totalApplications: number;
  pendingEnquiries: number;
  pendingTestimonials: number;
  totalMediaAssets: number;
  recentlyUpdated: Array<{
    entityType: string;
    id: string;
    title: string;
    status: string;
    updatedAt: string;
  }>;
  recentActivity: Array<{
    id: string;
    actorName: string;
    action: string;
    targetType: string;
    targetId?: string;
    summary: string;
    timestamp: string;
  }>;
}
