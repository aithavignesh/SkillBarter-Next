import mongoose, { Schema, Document } from "mongoose";

export const CMS_CONTENT_TYPES = ["page", "service", "blog", "career", "client", "testimonial", "faq", "legal"] as const;
export type CmsContentType = (typeof CMS_CONTENT_TYPES)[number];
export type CmsContentStatus = "draft" | "published" | "archived";

export interface ICmsContent extends Document {
  type: CmsContentType;
  slug: string;
  title: string;
  excerpt?: string;
  body: string;
  data: Record<string, unknown>;
  status: CmsContentStatus;
  publishedAt?: Date;
  createdBy: mongoose.Types.ObjectId;
  updatedBy: mongoose.Types.ObjectId;
  createdAt: Date;
  updatedAt: Date;
}

const cmsContentSchema = new Schema<ICmsContent>({
  type: { type: String, enum: CMS_CONTENT_TYPES, required: true, index: true },
  slug: { type: String, required: true, trim: true, lowercase: true, maxlength: 160 },
  title: { type: String, required: true, trim: true, maxlength: 180 },
  excerpt: { type: String, trim: true, maxlength: 500 },
  body: { type: String, default: "", maxlength: 100000 },
  data: { type: Schema.Types.Mixed, default: {} },
  status: { type: String, enum: ["draft", "published", "archived"], default: "draft", index: true },
  publishedAt: Date,
  createdBy: { type: Schema.Types.ObjectId, ref: "User", required: true },
  updatedBy: { type: Schema.Types.ObjectId, ref: "User", required: true },
}, { timestamps: true, minimize: false });

cmsContentSchema.index({ type: 1, slug: 1 }, { unique: true });
cmsContentSchema.index({ type: 1, status: 1, publishedAt: -1 });

export const CmsContent = mongoose.models.CmsContent || mongoose.model<ICmsContent>("CmsContent", cmsContentSchema);
