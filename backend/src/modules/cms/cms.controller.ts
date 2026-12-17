import { Request, Response, NextFunction } from "express";
import { z } from "zod";
import mongoose from "mongoose";
import { CmsContent, CMS_CONTENT_TYPES } from "../../models/CmsContent";
import { AppError } from "../../middleware/errorHandler";
import { sendSuccess } from "../../utils/response";

const contentInputSchema = z.object({
  type: z.enum(CMS_CONTENT_TYPES),
  slug: z.string().trim().min(1).max(160).regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, "Slug must contain lowercase letters, numbers and hyphens only"),
  title: z.string().trim().min(1).max(180),
  excerpt: z.string().trim().max(500).optional(),
  body: z.string().max(100000).optional(),
  data: z.record(z.string(), z.unknown()).optional(),
  status: z.enum(["draft", "published", "archived"]).optional(),
});
const updateInputSchema = contentInputSchema.partial().omit({ type: true });

function toDto(doc: any) {
  return {
    id: doc._id.toString(), type: doc.type, slug: doc.slug, title: doc.title,
    excerpt: doc.excerpt || "", body: doc.body || "", data: doc.data || {},
    status: doc.status, publishedAt: doc.publishedAt?.toISOString() || null,
    createdAt: doc.createdAt?.toISOString(), updatedAt: doc.updatedAt?.toISOString(),
  };
}

export class CmsController {
  async listAdmin(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const page = Math.max(1, Number.parseInt(String(req.query.page || "1"), 10) || 1);
      const limit = Math.min(100, Math.max(1, Number.parseInt(String(req.query.limit || "20"), 10) || 20));
      const filter: Record<string, unknown> = {};
      if (req.query.type && CMS_CONTENT_TYPES.includes(req.query.type as typeof CMS_CONTENT_TYPES[number])) filter.type = req.query.type;
      if (["draft", "published", "archived"].includes(String(req.query.status))) filter.status = req.query.status;
      const search = String(req.query.search || "").trim().slice(0, 100);
      if (search) filter.$or = [
        { title: { $regex: search.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), $options: "i" } },
        { slug: { $regex: search.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), $options: "i" } },
      ];
      const [docs, total] = await Promise.all([
        CmsContent.find(filter).sort({ updatedAt: -1 }).skip((page - 1) * limit).limit(limit),
        CmsContent.countDocuments(filter),
      ]);
      sendSuccess(res, { items: docs.map(toDto), meta: { page, limit, total, totalPages: Math.ceil(total / limit) } });
    } catch (error) { next(error); }
  }

  async create(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      if (!req.user) throw new AppError("Authentication required", 401, "UNAUTHORIZED");
      const input = contentInputSchema.parse(req.body);
      const now = new Date();
      const doc = await CmsContent.create({
        ...input,
        publishedAt: input.status === "published" ? now : undefined,
        createdBy: req.user._id, updatedBy: req.user._id,
      });
      sendSuccess(res, { item: toDto(doc) });
    } catch (error) {
      if (error instanceof mongoose.Error) return next(new AppError("Content could not be saved. Check that its slug is unique.", 409, "CMS_CONFLICT"));
      next(error);
    }
  }

  async update(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      if (!req.user) throw new AppError("Authentication required", 401, "UNAUTHORIZED");
      if (!mongoose.isValidObjectId(req.params.id)) throw new AppError("Invalid content ID", 400, "INVALID_ID");
      const input = updateInputSchema.parse(req.body);
      const current = await CmsContent.findById(req.params.id);
      if (!current) throw new AppError("Content not found", 404, "NOT_FOUND");
      const wasPublished = current.status === "published";
      Object.assign(current, input, { updatedBy: req.user._id });
      if (input.status === "published" && !wasPublished) current.publishedAt = new Date();
      if (input.status && input.status !== "published") current.publishedAt = undefined;
      await current.save();
      sendSuccess(res, { item: toDto(current) });
    } catch (error) { next(error); }
  }

  async remove(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      if (!mongoose.isValidObjectId(req.params.id)) throw new AppError("Invalid content ID", 400, "INVALID_ID");
      const doc = await CmsContent.findByIdAndDelete(req.params.id);
      if (!doc) throw new AppError("Content not found", 404, "NOT_FOUND");
      sendSuccess(res, { deleted: true, id: req.params.id });
    } catch (error) { next(error); }
  }

  async listPublic(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const type = String(req.query.type || "");
      if (!CMS_CONTENT_TYPES.includes(type as typeof CMS_CONTENT_TYPES[number])) throw new AppError("A valid content type is required", 400, "INVALID_CONTENT_TYPE");
      const docs = await CmsContent.find({ type, status: "published" }).sort({ publishedAt: -1 }).limit(100);
      sendSuccess(res, { items: docs.map(toDto) });
    } catch (error) { next(error); }
  }

  async getPublic(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const type = String(req.params.type);
      if (!CMS_CONTENT_TYPES.includes(type as typeof CMS_CONTENT_TYPES[number])) throw new AppError("Invalid content type", 400, "INVALID_CONTENT_TYPE");
      const doc = await CmsContent.findOne({ type, slug: String(req.params.slug).toLowerCase(), status: "published" });
      if (!doc) throw new AppError("Published content not found", 404, "NOT_FOUND");
      sendSuccess(res, { item: toDto(doc) });
    } catch (error) { next(error); }
  }
}

export const cmsController = new CmsController();
