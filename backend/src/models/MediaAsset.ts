import mongoose, { Schema, Document } from "mongoose";

export interface IMediaAsset extends Document {
  filename: string;
  originalName: string;
  mimeType: string;
  sizeBytes: number;
  kind: "image" | "video" | "document";
  category: string;
  storageProvider: "local" | "s3" | "external";
  storageKey: string;
  url: string;
  altText: string;
  caption: string;
  width?: number;
  height?: number;
  variants: Array<{ label: string; url: string; storageKey?: string; width?: number; height?: number }>;
  sha256: string;
  isPrivate: boolean;
  uploadedBy?: mongoose.Types.ObjectId;
  deletedAt?: Date | null;
  createdAt: Date;
  updatedAt: Date;
}

const mediaAssetSchema = new Schema<IMediaAsset>(
  {
    filename: { type: String, required: true, trim: true },
    originalName: { type: String, required: true, trim: true },
    mimeType: { type: String, required: true, trim: true, index: true },
    sizeBytes: { type: Number, required: true, min: 1 },
    kind: { type: String, enum: ["image", "video", "document"], required: true, index: true },
    category: { type: String, default: "general", trim: true, index: true },
    storageProvider: { type: String, enum: ["local", "s3", "external"], default: "local" },
    storageKey: { type: String, required: true, trim: true },
    url: { type: String, required: true, trim: true },
    altText: { type: String, default: "", trim: true },
    caption: { type: String, default: "", trim: true },
    width: { type: Number },
    height: { type: Number },
    variants: {
      type: [
        new Schema(
          {
            label: { type: String, required: true },
            url: { type: String, required: true },
            storageKey: { type: String },
            width: { type: Number },
            height: { type: Number },
          },
          { _id: false }
        ),
      ],
      default: [],
    },
    sha256: { type: String, required: true, index: true },
    isPrivate: { type: Boolean, default: false, index: true },
    uploadedBy: { type: Schema.Types.ObjectId, ref: "User" },
    deletedAt: { type: Date, default: null, index: true },
  },
  { timestamps: true }
);

mediaAssetSchema.index({ deletedAt: 1, isPrivate: 1, category: 1, createdAt: -1 });

export const MediaAsset =
  (mongoose.models.MediaAsset as mongoose.Model<IMediaAsset>) ||
  mongoose.model<IMediaAsset>("MediaAsset", mediaAssetSchema);
