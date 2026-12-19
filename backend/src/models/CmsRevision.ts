import mongoose, { Schema, Document } from "mongoose";
import type { CmsPublicationStatus } from "@skillbarter/shared";

export interface ICmsRevision extends Document {
  entityType: "page" | "blog_post" | "service" | "faq";
  entityId: mongoose.Types.ObjectId;
  version: number;
  status: CmsPublicationStatus;
  summary: string;
  snapshot: Record<string, unknown>;
  editorId?: mongoose.Types.ObjectId;
  editorName?: string;
  createdAt: Date;
}

const cmsRevisionSchema = new Schema<ICmsRevision>(
  {
    entityType: {
      type: String,
      enum: ["page", "blog_post", "service", "faq"],
      required: true,
      index: true,
    },
    entityId: { type: Schema.Types.ObjectId, required: true, index: true },
    version: { type: Number, required: true, min: 1 },
    status: {
      type: String,
      enum: ["DRAFT", "IN_REVIEW", "SCHEDULED", "PUBLISHED", "ARCHIVED"],
      required: true,
    },
    summary: { type: String, default: "Content updated" },
    snapshot: { type: Schema.Types.Mixed, required: true },
    editorId: { type: Schema.Types.ObjectId, ref: "User" },
    editorName: { type: String },
    createdAt: { type: Date, default: Date.now, index: true },
  },
  { timestamps: false }
);

cmsRevisionSchema.index({ entityType: 1, entityId: 1, version: -1 });

export const CmsRevision =
  (mongoose.models.CmsRevision as mongoose.Model<ICmsRevision>) ||
  mongoose.model<ICmsRevision>("CmsRevision", cmsRevisionSchema);
