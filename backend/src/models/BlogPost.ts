import mongoose, { Schema, Document } from "mongoose";
import type { CmsPublicationStatus, CmsSeo } from "@skillbarter/shared";

export interface IBlogPost extends Document {
  title: string;
  slug: string;
  excerpt: string;
  content: string;
  categoryId: mongoose.Types.ObjectId;
  categoryName: string;
  categorySlug: string;
  tags: string[];
  coverImageUrl: string;
  coverImageAlt: string;
  authorId?: mongoose.Types.ObjectId;
  authorName: string;
  authorRole: string;
  isFeatured: boolean;
  status: CmsPublicationStatus;
  scheduledFor?: Date;
  publishedAt?: Date;
  readingTimeMinutes: number;
  seo: CmsSeo;
  updatedBy?: mongoose.Types.ObjectId;
  publishedBy?: mongoose.Types.ObjectId;
  deletedAt?: Date | null;
  createdAt: Date;
  updatedAt: Date;
}

const blogPostSchema = new Schema<IBlogPost>(
  {
    title: { type: String, required: true, trim: true },
    slug: { type: String, required: true, unique: true, lowercase: true, trim: true, index: true },
    excerpt: { type: String, required: true, trim: true },
    content: { type: String, required: true },
    categoryId: { type: Schema.Types.ObjectId, ref: "BlogCategory", required: true, index: true },
    categoryName: { type: String, required: true, trim: true },
    categorySlug: { type: String, required: true, trim: true, index: true },
    tags: { type: [String], default: [], index: true },
    coverImageUrl: { type: String, default: "", trim: true },
    coverImageAlt: { type: String, default: "", trim: true },
    authorId: { type: Schema.Types.ObjectId, ref: "User" },
    authorName: { type: String, default: "SkillBarter Editorial", trim: true },
    authorRole: { type: String, default: "Team", trim: true },
    isFeatured: { type: Boolean, default: false, index: true },
    status: {
      type: String,
      enum: ["DRAFT", "IN_REVIEW", "SCHEDULED", "PUBLISHED", "ARCHIVED"],
      default: "DRAFT",
      index: true,
    },
    scheduledFor: { type: Date, index: true },
    publishedAt: { type: Date, index: true },
    readingTimeMinutes: { type: Number, default: 3, min: 1 },
    seo: {
      title: { type: String, default: "" },
      description: { type: String, default: "" },
      canonicalUrl: { type: String, default: "" },
      ogImage: { type: String, default: "" },
      noIndex: { type: Boolean, default: false },
    },
    updatedBy: { type: Schema.Types.ObjectId, ref: "User" },
    publishedBy: { type: Schema.Types.ObjectId, ref: "User" },
    deletedAt: { type: Date, default: null, index: true },
  },
  { timestamps: true }
);

blogPostSchema.index({ status: 1, publishedAt: -1, deletedAt: 1 });
blogPostSchema.index({ categorySlug: 1, status: 1, publishedAt: -1 });

export const BlogPost =
  (mongoose.models.BlogPost as mongoose.Model<IBlogPost>) ||
  mongoose.model<IBlogPost>("BlogPost", blogPostSchema);
