import mongoose, { Schema, Document } from "mongoose";

export interface ICareer extends Document {
  slug: string;
  title: string;
  department: string;
  location: string;
  employmentType: "full_time" | "part_time" | "internship" | "contract";
  experienceLevel: string;
  summary: string;
  description: string;
  requirements: string[];
  responsibilities: string[];
  benefits: string[];
  salaryRange: string;
  applicationDeadline?: Date;
  isInternship: boolean;
  status: "DRAFT" | "PUBLISHED" | "CLOSED" | "ARCHIVED";
  publishedAt?: Date;
  createdBy?: mongoose.Types.ObjectId;
  updatedBy?: mongoose.Types.ObjectId;
  deletedAt?: Date | null;
  createdAt: Date;
  updatedAt: Date;
}

const careerSchema = new Schema<ICareer>(
  {
    slug: { type: String, required: true, unique: true, lowercase: true, trim: true, index: true },
    title: { type: String, required: true, trim: true },
    department: { type: String, required: true, trim: true, index: true },
    location: { type: String, required: true, trim: true, default: "Remote / Hybrid" },
    employmentType: {
      type: String,
      enum: ["full_time", "part_time", "internship", "contract"],
      default: "full_time",
      index: true,
    },
    experienceLevel: { type: String, default: "Mid-Level", trim: true },
    summary: { type: String, required: true, trim: true },
    description: { type: String, required: true },
    requirements: { type: [String], default: [] },
    responsibilities: { type: [String], default: [] },
    benefits: { type: [String], default: [] },
    salaryRange: { type: String, default: "", trim: true },
    applicationDeadline: { type: Date },
    isInternship: { type: Boolean, default: false, index: true },
    status: {
      type: String,
      enum: ["DRAFT", "PUBLISHED", "CLOSED", "ARCHIVED"],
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

careerSchema.index({ status: 1, deletedAt: 1, createdAt: -1 });

export const Career =
  (mongoose.models.Career as mongoose.Model<ICareer>) ||
  mongoose.model<ICareer>("Career", careerSchema);
