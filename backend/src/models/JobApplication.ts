import mongoose, { Schema, Document } from "mongoose";
import { JOB_APPLICATION_STATUSES, type JobApplicationStatus } from "@skillbarter/shared";

export interface IJobApplication extends Document {
  careerId: mongoose.Types.ObjectId;
  careerTitle: string;
  fullName: string;
  email: string;
  phone: string;
  resumeAssetId?: mongoose.Types.ObjectId;
  resumeFilename: string;
  linkedinUrl: string;
  portfolioUrl: string;
  relevantExperience: string;
  coverLetter: string;
  status: JobApplicationStatus;
  internalNotes: Array<{
    note: string;
    authorId: mongoose.Types.ObjectId;
    authorName: string;
    createdAt: Date;
  }>;
  lastNotifiedStatus?: JobApplicationStatus;
  createdAt: Date;
  updatedAt: Date;
}

const jobApplicationSchema = new Schema<IJobApplication>(
  {
    careerId: { type: Schema.Types.ObjectId, ref: "Career", required: true, index: true },
    careerTitle: { type: String, required: true, trim: true },
    fullName: { type: String, required: true, trim: true },
    email: { type: String, required: true, lowercase: true, trim: true, index: true },
    phone: { type: String, required: true, trim: true },
    resumeAssetId: { type: Schema.Types.ObjectId, ref: "MediaAsset" },
    resumeFilename: { type: String, required: true, trim: true },
    linkedinUrl: { type: String, default: "", trim: true },
    portfolioUrl: { type: String, default: "", trim: true },
    relevantExperience: { type: String, required: true, trim: true },
    coverLetter: { type: String, required: true, trim: true },
    status: {
      type: String,
      enum: [...JOB_APPLICATION_STATUSES],
      default: "NEW",
      index: true,
    },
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
    lastNotifiedStatus: { type: String },
  },
  { timestamps: true }
);

jobApplicationSchema.index({ careerId: 1, email: 1 }, { unique: true });

export const JobApplication =
  (mongoose.models.JobApplication as mongoose.Model<IJobApplication>) ||
  mongoose.model<IJobApplication>("JobApplication", jobApplicationSchema);
