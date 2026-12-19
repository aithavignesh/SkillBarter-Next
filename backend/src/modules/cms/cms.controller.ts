import { Request, Response, NextFunction } from "express";
import { z } from "zod";
import {
  blogCategorySchema,
  blogPostCreateSchema,
  blogPostUpdateSchema,
  careerCreateSchema,
  careerUpdateSchema,
  clientPartnerCreateSchema,
  clientPartnerUpdateSchema,
  cmsPageCreateSchema,
  cmsPageUpdateSchema,
  cmsPublishActionSchema,
  contactEnquirySubmitSchema,
  contactEnquiryUpdateSchema,
  faqCreateSchema,
  faqUpdateSchema,
  jobApplicationSubmitSchema,
  jobApplicationUpdateSchema,
  serviceItemCreateSchema,
  serviceItemUpdateSchema,
  testimonialAdminUpdateSchema,
  testimonialSubmitSchema,
} from "@skillbarter/shared";
import { AppError } from "../../middleware/errorHandler";
import { mapMediaAssetDto } from "./cms.helpers";
import { cmsContentService } from "./cms.content.service";
import { cmsEngagementService } from "./cms.engagement.service";

const publishSimpleActionSchema = z.object({
  action: z.enum(["publish", "unpublish", "archive"]),
});

const publishCareerActionSchema = z.object({
  action: z.enum(["publish", "close", "unpublish", "archive"]),
});

const updateMediaMetaSchema = z.object({
  altText: z.string().max(240).optional(),
  caption: z.string().max(400).optional(),
  category: z.string().max(40).optional(),
});

function getActor(req: Request) {
  if (!req.user) {
    throw new AppError("Authentication required", 401, "UNAUTHORIZED");
  }
  return {
    id: req.user._id.toString(),
    displayName: req.user.displayName,
    role: req.user.role,
  };
}

export class CmsController {
  // ---------------- PUBLIC ----------------
  async getPublicSite(_req: Request, res: Response, next: NextFunction) {
    try {
      const data = await cmsContentService.getPublicSiteOverview();
      res.status(200).json({ success: true, data });
    } catch (error) {
      next(error);
    }
  }

  async getPublicSitemapSlugs(_req: Request, res: Response, next: NextFunction) {
    try {
      const data = await cmsContentService.listAllPublicSlugs();
      res.status(200).json({ success: true, data });
    } catch (error) {
      next(error);
    }
  }

  async getPublicPage(req: Request, res: Response, next: NextFunction) {
    try {
      const preview = req.query.preview === "true";
      const page = await cmsContentService.getPublicPageBySlug(String(req.params.slug || ""), {
        preview,
        viewerRole: req.user?.role,
      });
      res.status(200).json({ success: true, data: { page } });
    } catch (error) {
      next(error);
    }
  }

  async listPublicBlog(req: Request, res: Response, next: NextFunction) {
    try {
      const result = await cmsContentService.listPublicBlog({
        search: req.query.search ? String(req.query.search) : undefined,
        category: req.query.category ? String(req.query.category) : undefined,
        tag: req.query.tag ? String(req.query.tag) : undefined,
        featured: req.query.featured === "true",
        page: req.query.page ? Number(req.query.page) : 1,
        limit: req.query.limit ? Number(req.query.limit) : 9,
      });
      res.status(200).json({
        success: true,
        data: { items: result.items, categories: result.categories },
        meta: result.meta,
      });
    } catch (error) {
      next(error);
    }
  }

  async getPublicBlogBySlug(req: Request, res: Response, next: NextFunction) {
    try {
      const result = await cmsContentService.getPublicBlogBySlug(String(req.params.slug || ""), {
        preview: req.query.preview === "true",
        viewerRole: req.user?.role,
      });
      res.status(200).json({ success: true, data: result });
    } catch (error) {
      next(error);
    }
  }

  async listPublicServices(req: Request, res: Response, next: NextFunction) {
    try {
      const items = await cmsContentService.listPublicServices({
        category: req.query.category ? String(req.query.category) : undefined,
        itemType: req.query.type ? String(req.query.type) : undefined,
      });
      res.status(200).json({ success: true, data: { items } });
    } catch (error) {
      next(error);
    }
  }

  async listPublicCareers(req: Request, res: Response, next: NextFunction) {
    try {
      const items = await cmsEngagementService.listPublicCareers({
        employmentType: req.query.employmentType ? String(req.query.employmentType) : undefined,
        search: req.query.search ? String(req.query.search) : undefined,
      });
      res.status(200).json({ success: true, data: { items } });
    } catch (error) {
      next(error);
    }
  }

  async getPublicCareerBySlug(req: Request, res: Response, next: NextFunction) {
    try {
      const career = await cmsEngagementService.getPublicCareerBySlug(String(req.params.slug || ""));
      res.status(200).json({ success: true, data: { career } });
    } catch (error) {
      next(error);
    }
  }

  async submitJobApplication(req: Request, res: Response, next: NextFunction) {
    try {
      const input = jobApplicationSubmitSchema.parse(req.body);
      const data = await cmsEngagementService.submitJobApplication(
        String(req.params.slug || ""),
        input,
        req.file,
        req.ip
      );
      res.status(201).json({ success: true, data });
    } catch (error) {
      next(error);
    }
  }

  async submitContactEnquiry(req: Request, res: Response, next: NextFunction) {
    try {
      const input = contactEnquirySubmitSchema.parse(req.body);
      const data = await cmsEngagementService.submitContactEnquiry(input);
      res.status(201).json({ success: true, data });
    } catch (error) {
      next(error);
    }
  }

  async listPublicClients(req: Request, res: Response, next: NextFunction) {
    try {
      const items = await cmsContentService.listPublicClients({
        entryType: req.query.type ? String(req.query.type) : undefined,
        featuredOnly: req.query.featured === "true",
      });
      res.status(200).json({ success: true, data: { items } });
    } catch (error) {
      next(error);
    }
  }

  async listPublicTestimonials(req: Request, res: Response, next: NextFunction) {
    try {
      const items = await cmsContentService.listPublicTestimonials(req.query.homepage === "true");
      res.status(200).json({ success: true, data: { items } });
    } catch (error) {
      next(error);
    }
  }

  async submitPublicTestimonial(req: Request, res: Response, next: NextFunction) {
    try {
      const input = testimonialSubmitSchema.parse(req.body);
      const testimonial = await cmsContentService.submitPublicTestimonial(input, req.user?._id.toString());
      res.status(201).json({ success: true, data: { testimonial } });
    } catch (error) {
      next(error);
    }
  }

  async listPublicFaqs(req: Request, res: Response, next: NextFunction) {
    try {
      const items = await cmsContentService.listPublicFaqs({
        category: req.query.category ? String(req.query.category) : undefined,
        search: req.query.search ? String(req.query.search) : undefined,
        homepageOnly: req.query.homepage === "true",
      });
      res.status(200).json({ success: true, data: { items } });
    } catch (error) {
      next(error);
    }
  }

  async streamPublicMedia(req: Request, res: Response, next: NextFunction) {
    try {
      const { asset, buffer } = await cmsContentService.getPublicMediaStream(String(req.params.id || ""));
      res.setHeader("Content-Type", asset.mimeType);
      res.setHeader("Content-Length", String(buffer.length));
      res.setHeader("Cache-Control", "public, max-age=86400, immutable");
      res.setHeader("X-Content-Type-Options", "nosniff");
      res.status(200).send(buffer);
    } catch (error) {
      next(error);
    }
  }

  // ---------------- ADMIN: DASHBOARD & AUDIT ----------------
  async getDashboardSummary(req: Request, res: Response, next: NextFunction) {
    try {
      const actor = getActor(req);
      const summary = await cmsEngagementService.getDashboardSummary(actor.role);
      res.status(200).json({ success: true, data: { summary } });
    } catch (error) {
      next(error);
    }
  }

  async listAuditLogs(req: Request, res: Response, next: NextFunction) {
    try {
      const result = await cmsEngagementService.adminListAuditLogs({
        page: req.query.page ? Number(req.query.page) : 1,
        limit: req.query.limit ? Number(req.query.limit) : 25,
        targetType: req.query.targetType ? String(req.query.targetType) : undefined,
      });
      res.status(200).json({ success: true, data: result.items, meta: result.meta });
    } catch (error) {
      next(error);
    }
  }

  // ---------------- ADMIN: PAGES ----------------
  async adminListPages(req: Request, res: Response, next: NextFunction) {
    try {
      const result = await cmsContentService.adminListPages({
        status: req.query.status ? String(req.query.status) : undefined,
        search: req.query.search ? String(req.query.search) : undefined,
        page: req.query.page ? Number(req.query.page) : 1,
        limit: req.query.limit ? Number(req.query.limit) : 25,
      });
      res.status(200).json({ success: true, data: result.items, meta: result.meta });
    } catch (error) {
      next(error);
    }
  }

  async adminGetPage(req: Request, res: Response, next: NextFunction) {
    try {
      const data = await cmsContentService.adminGetPage(String(req.params.id || ""));
      res.status(200).json({ success: true, data });
    } catch (error) {
      next(error);
    }
  }

  async adminCreatePage(req: Request, res: Response, next: NextFunction) {
    try {
      const input = cmsPageCreateSchema.parse(req.body);
      const page = await cmsContentService.adminCreatePage(getActor(req), input, req.ip);
      res.status(201).json({ success: true, data: { page } });
    } catch (error) {
      next(error);
    }
  }

  async adminUpdatePage(req: Request, res: Response, next: NextFunction) {
    try {
      const input = cmsPageUpdateSchema.parse(req.body);
      const page = await cmsContentService.adminUpdatePage(getActor(req), String(req.params.id || ""), input, req.ip);
      res.status(200).json({ success: true, data: { page } });
    } catch (error) {
      next(error);
    }
  }

  async adminPublishPage(req: Request, res: Response, next: NextFunction) {
    try {
      const input = cmsPublishActionSchema.parse(req.body);
      const page = await cmsContentService.adminPublishPage(getActor(req), String(req.params.id || ""), input, req.ip);
      res.status(200).json({ success: true, data: { page } });
    } catch (error) {
      next(error);
    }
  }

  async adminDuplicatePage(req: Request, res: Response, next: NextFunction) {
    try {
      const page = await cmsContentService.adminDuplicatePage(getActor(req), String(req.params.id || ""), req.ip);
      res.status(201).json({ success: true, data: { page } });
    } catch (error) {
      next(error);
    }
  }

  async adminRestorePageRevision(req: Request, res: Response, next: NextFunction) {
    try {
      const page = await cmsContentService.adminRestorePageRevision(
        getActor(req),
        String(req.params.id || ""),
        String(req.params.revisionId || ""),
        req.ip
      );
      res.status(200).json({ success: true, data: { page } });
    } catch (error) {
      next(error);
    }
  }

  async adminDeletePage(req: Request, res: Response, next: NextFunction) {
    try {
      await cmsContentService.adminDeletePage(getActor(req), String(req.params.id || ""), req.ip);
      res.status(200).json({ success: true, data: { message: "Page deleted" } });
    } catch (error) {
      next(error);
    }
  }

  // ---------------- ADMIN: MEDIA LIBRARY ----------------
  async adminListMedia(req: Request, res: Response, next: NextFunction) {
    try {
      const result = await cmsContentService.adminListMedia({
        kind: req.query.kind ? String(req.query.kind) : undefined,
        category: req.query.category ? String(req.query.category) : undefined,
        search: req.query.search ? String(req.query.search) : undefined,
        page: req.query.page ? Number(req.query.page) : 1,
        limit: req.query.limit ? Number(req.query.limit) : 24,
      });
      res.status(200).json({ success: true, data: result.items, meta: result.meta });
    } catch (error) {
      next(error);
    }
  }

  async adminUploadMedia(req: Request, res: Response, next: NextFunction) {
    try {
      if (!req.file) throw new AppError("Please choose a file to upload", 400, "FILE_REQUIRED");
      const asset = await cmsContentService.uploadMediaAsset(req.file, {
        category: typeof req.body.category === "string" ? req.body.category : "general",
        altText: typeof req.body.altText === "string" ? req.body.altText : "",
        caption: typeof req.body.caption === "string" ? req.body.caption : "",
        isPrivate: false,
        mode: "media",
        actor: getActor(req),
        ip: req.ip,
      });
      res.status(201).json({ success: true, data: { asset: mapMediaAssetDto(asset) } });
    } catch (error) {
      next(error);
    }
  }

  async adminReplaceMedia(req: Request, res: Response, next: NextFunction) {
    try {
      if (!req.file) throw new AppError("Replacement file is required", 400, "FILE_REQUIRED");
      const asset = await cmsContentService.adminReplaceMedia(getActor(req), String(req.params.id || ""), req.file, req.ip);
      res.status(200).json({ success: true, data: { asset } });
    } catch (error) {
      next(error);
    }
  }

  async adminUpdateMediaMeta(req: Request, res: Response, next: NextFunction) {
    try {
      const input = updateMediaMetaSchema.parse(req.body);
      const asset = await cmsContentService.adminUpdateMediaMeta(getActor(req), String(req.params.id || ""), input, req.ip);
      res.status(200).json({ success: true, data: { asset } });
    } catch (error) {
      next(error);
    }
  }

  async adminDeleteMedia(req: Request, res: Response, next: NextFunction) {
    try {
      await cmsContentService.adminDeleteMedia(getActor(req), String(req.params.id || ""), req.ip);
      res.status(200).json({ success: true, data: { message: "Media deleted" } });
    } catch (error) {
      next(error);
    }
  }

  // ---------------- ADMIN: BLOG ----------------
  async adminListBlogCategories(_req: Request, res: Response, next: NextFunction) {
    try {
      const items = await cmsContentService.adminListBlogCategories();
      res.status(200).json({ success: true, data: { items } });
    } catch (error) {
      next(error);
    }
  }

  async adminCreateBlogCategory(req: Request, res: Response, next: NextFunction) {
    try {
      const input = blogCategorySchema.parse(req.body);
      const category = await cmsContentService.adminCreateBlogCategory(getActor(req), input, req.ip);
      res.status(201).json({ success: true, data: { category } });
    } catch (error) {
      next(error);
    }
  }

  async adminDeleteBlogCategory(req: Request, res: Response, next: NextFunction) {
    try {
      await cmsContentService.adminDeleteBlogCategory(getActor(req), String(req.params.id || ""), req.ip);
      res.status(200).json({ success: true, data: { message: "Category deleted" } });
    } catch (error) {
      next(error);
    }
  }

  async adminListBlogPosts(req: Request, res: Response, next: NextFunction) {
    try {
      const result = await cmsContentService.adminListBlogPosts({
        status: req.query.status ? String(req.query.status) : undefined,
        category: req.query.category ? String(req.query.category) : undefined,
        search: req.query.search ? String(req.query.search) : undefined,
        page: req.query.page ? Number(req.query.page) : 1,
        limit: req.query.limit ? Number(req.query.limit) : 20,
      });
      res.status(200).json({ success: true, data: result.items, meta: result.meta });
    } catch (error) {
      next(error);
    }
  }

  async adminCreateBlogPost(req: Request, res: Response, next: NextFunction) {
    try {
      const input = blogPostCreateSchema.parse(req.body);
      const post = await cmsContentService.adminCreateBlogPost(getActor(req), input, req.ip);
      res.status(201).json({ success: true, data: { post } });
    } catch (error) {
      next(error);
    }
  }

  async adminUpdateBlogPost(req: Request, res: Response, next: NextFunction) {
    try {
      const input = blogPostUpdateSchema.parse(req.body);
      const post = await cmsContentService.adminUpdateBlogPost(getActor(req), String(req.params.id || ""), input, req.ip);
      res.status(200).json({ success: true, data: { post } });
    } catch (error) {
      next(error);
    }
  }

  async adminPublishBlogPost(req: Request, res: Response, next: NextFunction) {
    try {
      const input = cmsPublishActionSchema.parse(req.body);
      const post = await cmsContentService.adminPublishBlogPost(getActor(req), String(req.params.id || ""), input, req.ip);
      res.status(200).json({ success: true, data: { post } });
    } catch (error) {
      next(error);
    }
  }

  async adminDeleteBlogPost(req: Request, res: Response, next: NextFunction) {
    try {
      await cmsContentService.adminDeleteBlogPost(getActor(req), String(req.params.id || ""), req.ip);
      res.status(200).json({ success: true, data: { message: "Blog post deleted" } });
    } catch (error) {
      next(error);
    }
  }

  // ---------------- ADMIN: SERVICES ----------------
  async adminListServices(_req: Request, res: Response, next: NextFunction) {
    try {
      const items = await cmsContentService.adminListServices();
      res.status(200).json({ success: true, data: { items } });
    } catch (error) {
      next(error);
    }
  }

  async adminCreateService(req: Request, res: Response, next: NextFunction) {
    try {
      const input = serviceItemCreateSchema.parse(req.body);
      const service = await cmsContentService.adminCreateService(getActor(req), input, req.ip);
      res.status(201).json({ success: true, data: { service } });
    } catch (error) {
      next(error);
    }
  }

  async adminUpdateService(req: Request, res: Response, next: NextFunction) {
    try {
      const input = serviceItemUpdateSchema.parse(req.body);
      const service = await cmsContentService.adminUpdateService(getActor(req), String(req.params.id || ""), input, req.ip);
      res.status(200).json({ success: true, data: { service } });
    } catch (error) {
      next(error);
    }
  }

  async adminPublishService(req: Request, res: Response, next: NextFunction) {
    try {
      const { action } = publishSimpleActionSchema.parse(req.body);
      const service = await cmsContentService.adminPublishService(getActor(req), String(req.params.id || ""), action, req.ip);
      res.status(200).json({ success: true, data: { service } });
    } catch (error) {
      next(error);
    }
  }

  async adminDeleteService(req: Request, res: Response, next: NextFunction) {
    try {
      await cmsContentService.adminDeleteService(getActor(req), String(req.params.id || ""), req.ip);
      res.status(200).json({ success: true, data: { message: "Service deleted" } });
    } catch (error) {
      next(error);
    }
  }

  // ---------------- ADMIN: CAREERS & APPLICATIONS ----------------
  async adminListCareers(_req: Request, res: Response, next: NextFunction) {
    try {
      const items = await cmsEngagementService.adminListCareers();
      res.status(200).json({ success: true, data: { items } });
    } catch (error) {
      next(error);
    }
  }

  async adminCreateCareer(req: Request, res: Response, next: NextFunction) {
    try {
      const input = careerCreateSchema.parse(req.body);
      const career = await cmsEngagementService.adminCreateCareer(getActor(req), input, req.ip);
      res.status(201).json({ success: true, data: { career } });
    } catch (error) {
      next(error);
    }
  }

  async adminUpdateCareer(req: Request, res: Response, next: NextFunction) {
    try {
      const input = careerUpdateSchema.parse(req.body);
      const career = await cmsEngagementService.adminUpdateCareer(getActor(req), String(req.params.id || ""), input, req.ip);
      res.status(200).json({ success: true, data: { career } });
    } catch (error) {
      next(error);
    }
  }

  async adminPublishCareer(req: Request, res: Response, next: NextFunction) {
    try {
      const { action } = publishCareerActionSchema.parse(req.body);
      const career = await cmsEngagementService.adminPublishCareer(getActor(req), String(req.params.id || ""), action, req.ip);
      res.status(200).json({ success: true, data: { career } });
    } catch (error) {
      next(error);
    }
  }

  async adminDeleteCareer(req: Request, res: Response, next: NextFunction) {
    try {
      await cmsEngagementService.adminDeleteCareer(getActor(req), String(req.params.id || ""), req.ip);
      res.status(200).json({ success: true, data: { message: "Career opening deleted" } });
    } catch (error) {
      next(error);
    }
  }

  async adminListApplications(req: Request, res: Response, next: NextFunction) {
    try {
      const result = await cmsEngagementService.adminListApplications({
        careerId: req.query.careerId ? String(req.query.careerId) : undefined,
        status: req.query.status ? String(req.query.status) : undefined,
        search: req.query.search ? String(req.query.search) : undefined,
        page: req.query.page ? Number(req.query.page) : 1,
        limit: req.query.limit ? Number(req.query.limit) : 20,
      });
      res.status(200).json({ success: true, data: result.items, meta: result.meta });
    } catch (error) {
      next(error);
    }
  }

  async adminUpdateApplication(req: Request, res: Response, next: NextFunction) {
    try {
      const input = jobApplicationUpdateSchema.parse(req.body);
      const result = await cmsEngagementService.adminUpdateApplication(getActor(req), String(req.params.id || ""), input, req.ip);
      res.status(200).json({ success: true, data: result });
    } catch (error) {
      next(error);
    }
  }

  async adminDownloadApplicationResume(req: Request, res: Response, next: NextFunction) {
    try {
      const { asset, buffer } = await cmsEngagementService.adminDownloadApplicationResume(String(req.params.id || ""));
      const safeName = asset.originalName.replace(/[^a-zA-Z0-9._-]/g, "_");
      res.setHeader("Content-Type", asset.mimeType);
      res.setHeader("Content-Disposition", `attachment; filename="${safeName}"`);
      res.setHeader("X-Content-Type-Options", "nosniff");
      res.setHeader("Cache-Control", "private, no-store");
      res.status(200).send(buffer);
    } catch (error) {
      next(error);
    }
  }

  // ---------------- ADMIN: ENQUIRIES ----------------
  async adminListEnquiries(req: Request, res: Response, next: NextFunction) {
    try {
      const result = await cmsEngagementService.adminListEnquiries({
        status: req.query.status ? String(req.query.status) : undefined,
        category: req.query.category ? String(req.query.category) : undefined,
        search: req.query.search ? String(req.query.search) : undefined,
        page: req.query.page ? Number(req.query.page) : 1,
        limit: req.query.limit ? Number(req.query.limit) : 20,
      });
      res.status(200).json({ success: true, data: result.items, meta: result.meta });
    } catch (error) {
      next(error);
    }
  }

  async adminUpdateEnquiry(req: Request, res: Response, next: NextFunction) {
    try {
      const input = contactEnquiryUpdateSchema.parse(req.body);
      const result = await cmsEngagementService.adminUpdateEnquiry(getActor(req), String(req.params.id || ""), input, req.ip);
      res.status(200).json({ success: true, data: result });
    } catch (error) {
      next(error);
    }
  }

  // ---------------- ADMIN: CLIENTS & PARTNERS ----------------
  async adminListClients(_req: Request, res: Response, next: NextFunction) {
    try {
      const items = await cmsContentService.adminListClients();
      res.status(200).json({ success: true, data: { items } });
    } catch (error) {
      next(error);
    }
  }

  async adminCreateClient(req: Request, res: Response, next: NextFunction) {
    try {
      const input = clientPartnerCreateSchema.parse(req.body);
      const client = await cmsContentService.adminCreateClient(getActor(req), input, req.ip);
      res.status(201).json({ success: true, data: { client } });
    } catch (error) {
      next(error);
    }
  }

  async adminUpdateClient(req: Request, res: Response, next: NextFunction) {
    try {
      const input = clientPartnerUpdateSchema.parse(req.body);
      const client = await cmsContentService.adminUpdateClient(getActor(req), String(req.params.id || ""), input, req.ip);
      res.status(200).json({ success: true, data: { client } });
    } catch (error) {
      next(error);
    }
  }

  async adminPublishClient(req: Request, res: Response, next: NextFunction) {
    try {
      const { action } = publishSimpleActionSchema.parse(req.body);
      const client = await cmsContentService.adminPublishClient(getActor(req), String(req.params.id || ""), action, req.ip);
      res.status(200).json({ success: true, data: { client } });
    } catch (error) {
      next(error);
    }
  }

  async adminDeleteClient(req: Request, res: Response, next: NextFunction) {
    try {
      await cmsContentService.adminDeleteClient(getActor(req), String(req.params.id || ""), req.ip);
      res.status(200).json({ success: true, data: { message: "Partner deleted" } });
    } catch (error) {
      next(error);
    }
  }

  // ---------------- ADMIN: TESTIMONIALS ----------------
  async adminListTestimonials(req: Request, res: Response, next: NextFunction) {
    try {
      const items = await cmsContentService.adminListTestimonials(req.query.status ? String(req.query.status) : undefined);
      res.status(200).json({ success: true, data: { items } });
    } catch (error) {
      next(error);
    }
  }

  async adminUpdateTestimonial(req: Request, res: Response, next: NextFunction) {
    try {
      const input = testimonialAdminUpdateSchema.parse(req.body);
      const testimonial = await cmsContentService.adminUpdateTestimonial(getActor(req), String(req.params.id || ""), input, req.ip);
      res.status(200).json({ success: true, data: { testimonial } });
    } catch (error) {
      next(error);
    }
  }

  async adminDeleteTestimonial(req: Request, res: Response, next: NextFunction) {
    try {
      await cmsContentService.adminDeleteTestimonial(getActor(req), String(req.params.id || ""), req.ip);
      res.status(200).json({ success: true, data: { message: "Testimonial deleted" } });
    } catch (error) {
      next(error);
    }
  }

  // ---------------- ADMIN: FAQS ----------------
  async adminListFaqs(_req: Request, res: Response, next: NextFunction) {
    try {
      const items = await cmsContentService.adminListFaqs();
      res.status(200).json({ success: true, data: { items } });
    } catch (error) {
      next(error);
    }
  }

  async adminCreateFaq(req: Request, res: Response, next: NextFunction) {
    try {
      const input = faqCreateSchema.parse(req.body);
      const faq = await cmsContentService.adminCreateFaq(getActor(req), input, req.ip);
      res.status(201).json({ success: true, data: { faq } });
    } catch (error) {
      next(error);
    }
  }

  async adminUpdateFaq(req: Request, res: Response, next: NextFunction) {
    try {
      const input = faqUpdateSchema.parse(req.body);
      const faq = await cmsContentService.adminUpdateFaq(getActor(req), String(req.params.id || ""), input, req.ip);
      res.status(200).json({ success: true, data: { faq } });
    } catch (error) {
      next(error);
    }
  }

  async adminPublishFaq(req: Request, res: Response, next: NextFunction) {
    try {
      const { action } = publishSimpleActionSchema.parse(req.body);
      const faq = await cmsContentService.adminPublishFaq(getActor(req), String(req.params.id || ""), action, req.ip);
      res.status(200).json({ success: true, data: { faq } });
    } catch (error) {
      next(error);
    }
  }

  async adminDeleteFaq(req: Request, res: Response, next: NextFunction) {
    try {
      await cmsContentService.adminDeleteFaq(getActor(req), String(req.params.id || ""), req.ip);
      res.status(200).json({ success: true, data: { message: "FAQ deleted" } });
    } catch (error) {
      next(error);
    }
  }
}

export const cmsController = new CmsController();
