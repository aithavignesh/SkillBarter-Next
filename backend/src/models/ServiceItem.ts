import mongoose, { Schema, Document } from "mongoose";

export interface IServiceItem extends Document {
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
  publishedAt?: Date;
  createdBy?: mongoose.Types.ObjectId;
  updatedBy?: mongoose.Types.ObjectId;
  deletedAt?: Date | null;
  createdAt: Date;
  updatedAt: Date;
}

const serviceItemSchema = new Schema<IServiceItem>(
  {
    slug: { type: String, required: true, unique: true, lowercase: true, trim: true, index: true },
    name: { type: String, required: true, trim: true },
    itemType: { type: String, enum: ["service", "product"], default: "service", index: true },
    category: { type: String, required: true, trim: true, default: "Platform", index: true },
    shortDescription: { type: String, required: true, trim: true },
    description: { type: String, required: true },
    features: { type: [String], default: [] },
    benefits: { type: [String], default: [] },
    useCases: { type: [String], default: [] },
    pricingLabel: { type: String, default: "Free / Skill Exchange", trim: true },
    pricingAmount: { type: String, default: "", trim: true },
    billingPeriod: { type: String, default: "", trim: true },
    comparisonHighlight: { type: String, default: "", trim: true },
    imageUrl: { type: String, default: "", trim: true },
    galleryUrls: { type: [String], default: [] },
    ctaLabel: { type: String, default: "Get Started", trim: true },
    ctaHref: { type: String, default: "/register", trim: true },
    isFeatured: { type: Boolean, default: false, index: true },
    order: { type: Number, default: 0, index: true },
    status: { type: String, enum: ["DRAFT", "PUBLISHED", "ARCHIVED"], default: "DRAFT", index: true },
    publishedAt: { type: Date },
    createdBy: { type: Schema.Types.ObjectId, ref: "User" },
    updatedBy: { type: Schema.Types.ObjectId, ref: "User" },
    deletedAt: { type: Date, default: null, index: true },
  },
  { timestamps: true }
);

serviceItemSchema.index({ status: 1, deletedAt: 1, order: 1 });

export const ServiceItem =
  (mongoose.models.ServiceItem as mongoose.Model<IServiceItem>) ||
  mongoose.model<IServiceItem>("ServiceItem", serviceItemSchema);
