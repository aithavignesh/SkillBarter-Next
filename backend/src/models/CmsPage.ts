import mongoose, { Schema, Document } from "mongoose";
import type { CmsPageType, CmsPublicationStatus, CmsSection, CmsSeo } from "@skillbarter/shared";

export interface ICmsPageDraftSnapshot {
  title?: string;
  summary?: string;
  effectiveDate?: string;
  legalReviewNote?: string;
  showInNav?: boolean;
  navOrder?: number;
  seo?: CmsSeo;
  sections?: CmsSection[];
  updatedAt?: Date;
}

export interface ICmsPage extends Document {
  slug: string;
  title: string;
  pageType: CmsPageType;
  summary: string;
  status: CmsPublicationStatus;
  scheduledFor?: Date;
  publishedAt?: Date;
  effectiveDate?: string;
  legalReviewNote?: string;
  showInNav: boolean;
  navOrder: number;
  seo: CmsSeo;
  sections: CmsSection[];
  draftSnapshot?: ICmsPageDraftSnapshot | null;
  createdBy?: mongoose.Types.ObjectId;
  updatedBy?: mongoose.Types.ObjectId;
  publishedBy?: mongoose.Types.ObjectId;
  deletedAt?: Date | null;
  createdAt: Date;
  updatedAt: Date;
}

const cmsBlockItemSchema = new Schema(
  {
    id: { type: String, required: true, trim: true },
    title: { type: String, default: "", trim: true },
    subtitle: { type: String, default: "", trim: true },
    description: { type: String, default: "", trim: true },
    badge: { type: String, default: "", trim: true },
    value: { type: String, default: "", trim: true },
    imageUrl: { type: String, default: "", trim: true },
    href: { type: String, default: "", trim: true },
    icon: { type: String, default: "", trim: true },
  },
  { _id: false }
);

const cmsSectionSchema = new Schema(
  {
    id: { type: String, required: true, trim: true },
    type: { type: String, required: true, trim: true },
    title: { type: String, default: "", trim: true },
    subtitle: { type: String, default: "", trim: true },
    badge: { type: String, default: "", trim: true },
    body: { type: String, default: "" },
    visible: { type: Boolean, default: true },
    order: { type: Number, default: 0 },
    mediaUrl: { type: String, default: "", trim: true },
    mediaAlt: { type: String, default: "", trim: true },
    videoUrl: { type: String, default: "", trim: true },
    backgroundStyle: { type: String, enum: ["light", "dark", "accent", "subtle"], default: "light" },
    ctaPrimary: {
      type: new Schema({ label: String, href: String }, { _id: false }),
      required: false,
    },
    ctaSecondary: {
      type: new Schema({ label: String, href: String }, { _id: false }),
      required: false,
    },
    items: { type: [cmsBlockItemSchema], default: [] },
    metadata: { type: Map, of: String, default: {} },
  },
  { _id: false }
);

const cmsPageSchema = new Schema<ICmsPage>(
  {
    slug: { type: String, required: true, unique: true, lowercase: true, trim: true, index: true },
    title: { type: String, required: true, trim: true },
    pageType: {
      type: String,
      enum: ["home", "about", "services", "blog", "careers", "contact", "clients", "testimonials", "faq", "privacy", "terms", "custom"],
      default: "custom",
      index: true,
    },
    summary: { type: String, default: "", trim: true },
    status: {
      type: String,
      enum: ["DRAFT", "IN_REVIEW", "SCHEDULED", "PUBLISHED", "ARCHIVED"],
      default: "DRAFT",
      index: true,
    },
    scheduledFor: { type: Date, index: true },
    publishedAt: { type: Date },
    effectiveDate: { type: String, default: "" },
    legalReviewNote: { type: String, default: "" },
    showInNav: { type: Boolean, default: false },
    navOrder: { type: Number, default: 50 },
    seo: {
      title: { type: String, default: "" },
      description: { type: String, default: "" },
      canonicalUrl: { type: String, default: "" },
      ogImage: { type: String, default: "" },
      noIndex: { type: Boolean, default: false },
    },
    sections: { type: [cmsSectionSchema], default: [] },
    draftSnapshot: {
      type: new Schema(
        {
          title: { type: String, trim: true },
          summary: { type: String, trim: true },
          effectiveDate: { type: String },
          legalReviewNote: { type: String },
          showInNav: { type: Boolean },
          navOrder: { type: Number },
          seo: {
            title: { type: String, default: "" },
            description: { type: String, default: "" },
            canonicalUrl: { type: String, default: "" },
            ogImage: { type: String, default: "" },
            noIndex: { type: Boolean, default: false },
          },
          sections: { type: [cmsSectionSchema], default: undefined },
          updatedAt: { type: Date },
        },
        { _id: false }
      ),
      default: null,
    },
    createdBy: { type: Schema.Types.ObjectId, ref: "User" },
    updatedBy: { type: Schema.Types.ObjectId, ref: "User" },
    publishedBy: { type: Schema.Types.ObjectId, ref: "User" },
    deletedAt: { type: Date, default: null, index: true },
  },
  { timestamps: true }
);

cmsPageSchema.index({ status: 1, deletedAt: 1, navOrder: 1 });

export const CmsPage =
  (mongoose.models.CmsPage as mongoose.Model<ICmsPage>) ||
  mongoose.model<ICmsPage>("CmsPage", cmsPageSchema);
