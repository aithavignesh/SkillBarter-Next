import mongoose, { Schema, Document } from "mongoose";

export interface ICmsAuditLog extends Document {
  actorId: mongoose.Types.ObjectId;
  actorName: string;
  actorRole: string;
  action: string;
  targetType: string;
  targetId?: string;
  summary: string;
  details: Record<string, unknown>;
  ipAddress?: string;
  timestamp: Date;
}

const cmsAuditLogSchema = new Schema<ICmsAuditLog>(
  {
    actorId: { type: Schema.Types.ObjectId, ref: "User", required: true, index: true },
    actorName: { type: String, required: true },
    actorRole: { type: String, required: true },
    action: { type: String, required: true, index: true },
    targetType: { type: String, required: true, index: true },
    targetId: { type: String },
    summary: { type: String, default: "" },
    details: { type: Schema.Types.Mixed, default: {} },
    ipAddress: { type: String },
    timestamp: { type: Date, default: Date.now, index: true },
  },
  { timestamps: false }
);

export const CmsAuditLog =
  (mongoose.models.CmsAuditLog as mongoose.Model<ICmsAuditLog>) ||
  mongoose.model<ICmsAuditLog>("CmsAuditLog", cmsAuditLogSchema);
