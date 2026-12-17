import mongoose, { Schema, Document } from "mongoose";

export interface ITestimonial extends Document {
  authorName: string;
  authorRole: string;
  company: string;
  avatarUrl: string;
  rating: number;
  quote: string;
  story: string;
  exchangeTopic: string;
  videoUrl: string;
  status: "PENDING" | "APPROVED" | "REJECTED" | "ARCHIVED";
  showOnHomepage: boolean;
  featured: boolean;
  order: number;
  submittedByUserId?: mongoose.Types.ObjectId;
  moderatedBy?: mongoose.Types.ObjectId;
  moderatedAt?: Date;
  deletedAt?: Date | null;
  createdAt: Date;
  updatedAt: Date;
}

const testimonialSchema = new Schema<ITestimonial>(
  {
    authorName: { type: String, required: true, trim: true },
    authorRole: { type: String, required: true, trim: true },
    company: { type: String, default: "", trim: true },
    avatarUrl: { type: String, default: "", trim: true },
    rating: { type: Number, required: true, min: 1, max: 5 },
    quote: { type: String, required: true, trim: true },
    story: { type: String, default: "", trim: true },
    exchangeTopic: { type: String, default: "", trim: true },
    videoUrl: { type: String, default: "", trim: true },
    status: {
      type: String,
      enum: ["PENDING", "APPROVED", "REJECTED", "ARCHIVED"],
      default: "PENDING",
      index: true,
    },
    showOnHomepage: { type: Boolean, default: false, index: true },
    featured: { type: Boolean, default: false, index: true },
    order: { type: Number, default: 0, index: true },
    submittedByUserId: { type: Schema.Types.ObjectId, ref: "User" },
    moderatedBy: { type: Schema.Types.ObjectId, ref: "User" },
    moderatedAt: { type: Date },
    deletedAt: { type: Date, default: null, index: true },
  },
  { timestamps: true }
);

testimonialSchema.index({ status: 1, deletedAt: 1, showOnHomepage: 1, order: 1 });

export const Testimonial =
  (mongoose.models.Testimonial as mongoose.Model<ITestimonial>) ||
  mongoose.model<ITestimonial>("Testimonial", testimonialSchema);
