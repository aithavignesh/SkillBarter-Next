import mongoose, { Schema, Document } from "mongoose";

export interface IFaqItem extends Document {
  question: string;
  answer: string;
  category: string;
  relatedLinks: Array<{ label: string; href: string }>;
  order: number;
  showOnHome: boolean;
  status: "DRAFT" | "PUBLISHED" | "ARCHIVED";
  createdBy?: mongoose.Types.ObjectId;
  updatedBy?: mongoose.Types.ObjectId;
  deletedAt?: Date | null;
  createdAt: Date;
  updatedAt: Date;
}

const faqItemSchema = new Schema<IFaqItem>(
  {
    question: { type: String, required: true, trim: true },
    answer: { type: String, required: true },
    category: { type: String, required: true, trim: true, default: "General", index: true },
    relatedLinks: {
      type: [new Schema({ label: String, href: String }, { _id: false })],
      default: [],
    },
    order: { type: Number, default: 0, index: true },
    showOnHome: { type: Boolean, default: false, index: true },
    status: {
      type: String,
      enum: ["DRAFT", "PUBLISHED", "ARCHIVED"],
      default: "DRAFT",
      index: true,
    },
    createdBy: { type: Schema.Types.ObjectId, ref: "User" },
    updatedBy: { type: Schema.Types.ObjectId, ref: "User" },
    deletedAt: { type: Date, default: null, index: true },
  },
  { timestamps: true }
);

faqItemSchema.index({ status: 1, deletedAt: 1, category: 1, order: 1 });

export const FaqItem =
  (mongoose.models.FaqItem as mongoose.Model<IFaqItem>) ||
  mongoose.model<IFaqItem>("FaqItem", faqItemSchema);
