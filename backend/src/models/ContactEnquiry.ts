import mongoose, { Schema, Document } from "mongoose";
import { ENQUIRY_CATEGORIES, ENQUIRY_STATUSES } from "@skillbarter/shared";

export interface IContactEnquiry extends Document {
  name: string;
  email: string;
  phone: string;
  subject: string;
  category: (typeof ENQUIRY_CATEGORIES)[number];
  message: string;
  status: (typeof ENQUIRY_STATUSES)[number];
  assignedTo?: mongoose.Types.ObjectId;
  assignedToName?: string;
  internalNotes: Array<{
    note: string;
    authorId: mongoose.Types.ObjectId;
    authorName: string;
    createdAt: Date;
  }>;
  replySentAt?: Date;
  lastReplyMessage?: string;
  createdAt: Date;
  updatedAt: Date;
}

const contactEnquirySchema = new Schema<IContactEnquiry>(
  {
    name: { type: String, required: true, trim: true },
    email: { type: String, required: true, lowercase: true, trim: true, index: true },
    phone: { type: String, default: "", trim: true },
    subject: { type: String, required: true, trim: true },
    category: {
      type: String,
      enum: [...ENQUIRY_CATEGORIES],
      default: "general",
      index: true,
    },
    message: { type: String, required: true, trim: true },
    status: {
      type: String,
      enum: [...ENQUIRY_STATUSES],
      default: "NEW",
      index: true,
    },
    assignedTo: { type: Schema.Types.ObjectId, ref: "User", index: true },
    assignedToName: { type: String },
    internalNotes: {
      type: [
        new Schema(
          {
            note: { type: String, required: true },
            authorId: { type: Schema.Types.ObjectId, ref: "User", required: true },
            authorName: { type: String, required: true },
            createdAt: { type: Date, default: Date.now },
          },
          { _id: false }
        ),
      ],
      default: [],
    },
    replySentAt: { type: Date },
    lastReplyMessage: { type: String },
  },
  { timestamps: true }
);

contactEnquirySchema.index({ status: 1, category: 1, createdAt: -1 });

export const ContactEnquiry =
  (mongoose.models.ContactEnquiry as mongoose.Model<IContactEnquiry>) ||
  mongoose.model<IContactEnquiry>("ContactEnquiry", contactEnquirySchema);
