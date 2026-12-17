import mongoose, { Schema, Document } from "mongoose";

export interface IClientPartner extends Document {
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
  publishedAt?: Date;
  createdBy?: mongoose.Types.ObjectId;
  updatedBy?: mongoose.Types.ObjectId;
  deletedAt?: Date | null;
  createdAt: Date;
  updatedAt: Date;
}

const clientPartnerSchema = new Schema<IClientPartner>(
  {
    slug: { type: String, required: true, unique: true, lowercase: true, trim: true, index: true },
    name: { type: String, required: true, trim: true },
    entryType: {
      type: String,
      enum: ["client", "partner", "strategic_alliance", "technology_partner"],
      default: "partner",
      index: true,
    },
    logoUrl: { type: String, default: "", trim: true },
    websiteUrl: { type: String, default: "", trim: true },
    description: { type: String, required: true, trim: true },
    collaborationDetails: { type: String, default: "", trim: true },
    caseStudySummary: { type: String, default: "", trim: true },
    caseStudyUrl: { type: String, default: "", trim: true },
    category: { type: String, default: "Technology", trim: true },
    featuredOnHome: { type: Boolean, default: false, index: true },
    order: { type: Number, default: 0, index: true },
    status: {
      type: String,
      enum: ["DRAFT", "PUBLISHED", "ARCHIVED"],
      default: "DRAFT",
      index: true,
    },
    publishedAt: { type: Date },
    createdBy: { type: Schema.Types.ObjectId, ref: "User" },
    updatedBy: { type: Schema.Types.ObjectId, ref: "User" },
    deletedAt: { type: Date, default: null, index: true },
  },
  { timestamps: true }
);

clientPartnerSchema.index({ status: 1, deletedAt: 1, order: 1 });

export const ClientPartner =
  (mongoose.models.ClientPartner as mongoose.Model<IClientPartner>) ||
  mongoose.model<IClientPartner>("ClientPartner", clientPartnerSchema);
