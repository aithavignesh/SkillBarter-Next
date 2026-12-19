import { Router } from "express";
import multer from "multer";
import rateLimit from "express-rate-limit";
import { cmsController } from "./cms.controller";
import {
  authenticate,
  optionalAuth,
  requireAnyCmsRole,
  requireCmsPermission,
} from "../../middleware/auth";
import { AppError } from "../../middleware/errorHandler";
import { cmsPublicReadLimiter } from "./cms.public-rate-limit";

export const cmsRouter = Router();

// The global API limiter intentionally skips public CMS GETs to avoid false
// throttling when Next.js SSR/prefetch traffic shares a small set of egress IPs.
// Apply a separate, generous read ceiling to those public routes instead.
cmsRouter.use((req, res, next) => {
  if (req.method === "GET" && !/^\/admin(?:\/|$)/.test(req.path)) {
    return cmsPublicReadLimiter(req, res, next);
  }
  next();
});

const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 25 * 1024 * 1024,
    files: 1,
  },
});

const resumeUpload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 5 * 1024 * 1024,
    files: 1,
  },
});

function handleSingleUpload(middleware: ReturnType<typeof upload.single>) {
  return (req: Parameters<ReturnType<typeof upload.single>>[0], res: Parameters<ReturnType<typeof upload.single>>[1], next: (err?: unknown) => void) => {
    middleware(req, res, (err: unknown) => {
      if (err instanceof multer.MulterError) {
        if (err.code === "LIMIT_FILE_SIZE") {
          return next(new AppError("Uploaded file exceeds maximum allowed size", 400, "FILE_TOO_LARGE"));
        }
        return next(new AppError(err.message, 400, "UPLOAD_ERROR"));
      }
      next(err);
    });
  };
}

const publicFormLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 20,
  standardHeaders: "draft-7",
  legacyHeaders: false,
  message: {
    success: false,
    error: { code: "RATE_LIMITED", message: "Too many submissions from this IP. Please try again later." },
  },
});

// ---------------- PUBLIC CMS ROUTES ----------------
cmsRouter.get("/site", (req, res, next) => cmsController.getPublicSite(req, res, next));
cmsRouter.get("/sitemap", (req, res, next) => cmsController.getPublicSitemapSlugs(req, res, next));
cmsRouter.get("/pages/:slug", optionalAuth, (req, res, next) => cmsController.getPublicPage(req, res, next));

cmsRouter.get("/blog", (req, res, next) => cmsController.listPublicBlog(req, res, next));
cmsRouter.get("/blog/:slug", optionalAuth, (req, res, next) => cmsController.getPublicBlogBySlug(req, res, next));

cmsRouter.get("/services", (req, res, next) => cmsController.listPublicServices(req, res, next));
cmsRouter.get("/careers", (req, res, next) => cmsController.listPublicCareers(req, res, next));
cmsRouter.get("/careers/:slug", (req, res, next) => cmsController.getPublicCareerBySlug(req, res, next));
cmsRouter.post(
  "/careers/:slug/apply",
  publicFormLimiter,
  handleSingleUpload(resumeUpload.single("resume")),
  (req, res, next) => cmsController.submitJobApplication(req, res, next)
);

cmsRouter.post("/contact", publicFormLimiter, (req, res, next) => cmsController.submitContactEnquiry(req, res, next));

cmsRouter.get("/clients", (req, res, next) => cmsController.listPublicClients(req, res, next));
cmsRouter.get("/testimonials", (req, res, next) => cmsController.listPublicTestimonials(req, res, next));
cmsRouter.post(
  "/testimonials",
  publicFormLimiter,
  optionalAuth,
  (req, res, next) => cmsController.submitPublicTestimonial(req, res, next)
);
cmsRouter.get("/faqs", (req, res, next) => cmsController.listPublicFaqs(req, res, next));
cmsRouter.get("/media/:id", (req, res, next) => cmsController.streamPublicMedia(req, res, next));

// ---------------- ADMIN CMS ROUTES ----------------
const adminRouter = Router();
adminRouter.use(authenticate, requireAnyCmsRole);

adminRouter.get("/dashboard", requireCmsPermission("cms:dashboard"), (req, res, next) =>
  cmsController.getDashboardSummary(req, res, next)
);
adminRouter.get("/audit-logs", requireCmsPermission("cms:audit:view"), (req, res, next) =>
  cmsController.listAuditLogs(req, res, next)
);

// Pages
adminRouter.get("/pages", requireCmsPermission("cms:dashboard"), (req, res, next) =>
  cmsController.adminListPages(req, res, next)
);
adminRouter.get("/pages/:id", requireCmsPermission("cms:dashboard"), (req, res, next) =>
  cmsController.adminGetPage(req, res, next)
);
adminRouter.post("/pages", requireCmsPermission("cms:content:edit"), (req, res, next) =>
  cmsController.adminCreatePage(req, res, next)
);
adminRouter.patch("/pages/:id", requireCmsPermission("cms:content:edit"), (req, res, next) =>
  cmsController.adminUpdatePage(req, res, next)
);
adminRouter.post("/pages/:id/publish", (req, res, next) => cmsController.adminPublishPage(req, res, next));
adminRouter.post("/pages/:id/duplicate", requireCmsPermission("cms:content:edit"), (req, res, next) =>
  cmsController.adminDuplicatePage(req, res, next)
);
adminRouter.post("/pages/:id/restore-revision/:revisionId", requireCmsPermission("cms:content:edit"), (req, res, next) =>
  cmsController.adminRestorePageRevision(req, res, next)
);
adminRouter.delete("/pages/:id", requireCmsPermission("cms:content:delete"), (req, res, next) =>
  cmsController.adminDeletePage(req, res, next)
);

// Media Library
adminRouter.get("/media", requireCmsPermission("cms:media:manage"), (req, res, next) =>
  cmsController.adminListMedia(req, res, next)
);
adminRouter.post(
  "/media/upload",
  requireCmsPermission("cms:media:manage"),
  handleSingleUpload(upload.single("file")),
  (req, res, next) => cmsController.adminUploadMedia(req, res, next)
);
adminRouter.put(
  "/media/:id/replace",
  requireCmsPermission("cms:media:manage"),
  handleSingleUpload(upload.single("file")),
  (req, res, next) => cmsController.adminReplaceMedia(req, res, next)
);
adminRouter.patch("/media/:id", requireCmsPermission("cms:media:manage"), (req, res, next) =>
  cmsController.adminUpdateMediaMeta(req, res, next)
);
adminRouter.delete("/media/:id", requireCmsPermission("cms:media:manage"), (req, res, next) =>
  cmsController.adminDeleteMedia(req, res, next)
);

// Blog
adminRouter.get("/blog/categories", requireCmsPermission("cms:dashboard"), (req, res, next) =>
  cmsController.adminListBlogCategories(req, res, next)
);
adminRouter.post("/blog/categories", requireCmsPermission("cms:content:edit"), (req, res, next) =>
  cmsController.adminCreateBlogCategory(req, res, next)
);
adminRouter.delete("/blog/categories/:id", requireCmsPermission("cms:content:delete"), (req, res, next) =>
  cmsController.adminDeleteBlogCategory(req, res, next)
);

adminRouter.get("/blog/posts", requireCmsPermission("cms:dashboard"), (req, res, next) =>
  cmsController.adminListBlogPosts(req, res, next)
);
adminRouter.post("/blog/posts", requireCmsPermission("cms:content:edit"), (req, res, next) =>
  cmsController.adminCreateBlogPost(req, res, next)
);
adminRouter.patch("/blog/posts/:id", requireCmsPermission("cms:content:edit"), (req, res, next) =>
  cmsController.adminUpdateBlogPost(req, res, next)
);
adminRouter.post("/blog/posts/:id/publish", (req, res, next) => cmsController.adminPublishBlogPost(req, res, next));
adminRouter.delete("/blog/posts/:id", requireCmsPermission("cms:content:delete"), (req, res, next) =>
  cmsController.adminDeleteBlogPost(req, res, next)
);

// Services
adminRouter.get("/services", requireCmsPermission("cms:dashboard"), (req, res, next) =>
  cmsController.adminListServices(req, res, next)
);
adminRouter.post("/services", requireCmsPermission("cms:content:edit"), (req, res, next) =>
  cmsController.adminCreateService(req, res, next)
);
adminRouter.patch("/services/:id", requireCmsPermission("cms:content:edit"), (req, res, next) =>
  cmsController.adminUpdateService(req, res, next)
);
adminRouter.post("/services/:id/publish", requireCmsPermission("cms:content:publish"), (req, res, next) =>
  cmsController.adminPublishService(req, res, next)
);
adminRouter.delete("/services/:id", requireCmsPermission("cms:content:delete"), (req, res, next) =>
  cmsController.adminDeleteService(req, res, next)
);

// Careers & Applications (HR Admin / Admin / Owner)
adminRouter.get("/careers", requireCmsPermission("cms:careers:manage"), (req, res, next) =>
  cmsController.adminListCareers(req, res, next)
);
adminRouter.post("/careers", requireCmsPermission("cms:careers:manage"), (req, res, next) =>
  cmsController.adminCreateCareer(req, res, next)
);
adminRouter.patch("/careers/:id", requireCmsPermission("cms:careers:manage"), (req, res, next) =>
  cmsController.adminUpdateCareer(req, res, next)
);
adminRouter.post("/careers/:id/publish", requireCmsPermission("cms:careers:manage"), (req, res, next) =>
  cmsController.adminPublishCareer(req, res, next)
);
adminRouter.delete("/careers/:id", requireCmsPermission("cms:careers:manage"), (req, res, next) =>
  cmsController.adminDeleteCareer(req, res, next)
);
adminRouter.get("/careers/applications", requireCmsPermission("cms:careers:manage"), (req, res, next) =>
  cmsController.adminListApplications(req, res, next)
);
adminRouter.patch("/careers/applications/:id", requireCmsPermission("cms:careers:manage"), (req, res, next) =>
  cmsController.adminUpdateApplication(req, res, next)
);
adminRouter.get("/careers/applications/:id/resume", requireCmsPermission("cms:careers:manage"), (req, res, next) =>
  cmsController.adminDownloadApplicationResume(req, res, next)
);

// Contact Enquiries (Support Admin / Admin / Owner)
adminRouter.get("/enquiries", requireCmsPermission("cms:enquiries:manage"), (req, res, next) =>
  cmsController.adminListEnquiries(req, res, next)
);
adminRouter.patch("/enquiries/:id", requireCmsPermission("cms:enquiries:manage"), (req, res, next) =>
  cmsController.adminUpdateEnquiry(req, res, next)
);

// Clients & Partners
adminRouter.get("/clients", requireCmsPermission("cms:dashboard"), (req, res, next) =>
  cmsController.adminListClients(req, res, next)
);
adminRouter.post("/clients", requireCmsPermission("cms:content:edit"), (req, res, next) =>
  cmsController.adminCreateClient(req, res, next)
);
adminRouter.patch("/clients/:id", requireCmsPermission("cms:content:edit"), (req, res, next) =>
  cmsController.adminUpdateClient(req, res, next)
);
adminRouter.post("/clients/:id/publish", requireCmsPermission("cms:content:publish"), (req, res, next) =>
  cmsController.adminPublishClient(req, res, next)
);
adminRouter.delete("/clients/:id", requireCmsPermission("cms:content:delete"), (req, res, next) =>
  cmsController.adminDeleteClient(req, res, next)
);

// Testimonials
adminRouter.get("/testimonials", requireCmsPermission("cms:dashboard"), (req, res, next) =>
  cmsController.adminListTestimonials(req, res, next)
);
adminRouter.patch("/testimonials/:id", requireCmsPermission("cms:moderation:manage"), (req, res, next) =>
  cmsController.adminUpdateTestimonial(req, res, next)
);
adminRouter.delete("/testimonials/:id", requireCmsPermission("cms:content:delete"), (req, res, next) =>
  cmsController.adminDeleteTestimonial(req, res, next)
);

// FAQs
adminRouter.get("/faqs", requireCmsPermission("cms:dashboard"), (req, res, next) =>
  cmsController.adminListFaqs(req, res, next)
);
adminRouter.post("/faqs", requireCmsPermission("cms:content:edit"), (req, res, next) =>
  cmsController.adminCreateFaq(req, res, next)
);
adminRouter.patch("/faqs/:id", requireCmsPermission("cms:content:edit"), (req, res, next) =>
  cmsController.adminUpdateFaq(req, res, next)
);
adminRouter.post("/faqs/:id/publish", requireCmsPermission("cms:content:publish"), (req, res, next) =>
  cmsController.adminPublishFaq(req, res, next)
);
adminRouter.delete("/faqs/:id", requireCmsPermission("cms:content:delete"), (req, res, next) =>
  cmsController.adminDeleteFaq(req, res, next)
);

cmsRouter.use("/admin", adminRouter);
