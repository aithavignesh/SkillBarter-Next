import { Router } from "express";
import { authenticate, requireRole } from "../../middleware/auth";
import { cmsController } from "./cms.controller";

export const cmsAdminRouter = Router();
cmsAdminRouter.use(authenticate, requireRole("admin"));
cmsAdminRouter.get("/", (req, res, next) => cmsController.listAdmin(req, res, next));
cmsAdminRouter.post("/", (req, res, next) => cmsController.create(req, res, next));
cmsAdminRouter.patch("/:id", (req, res, next) => cmsController.update(req, res, next));
cmsAdminRouter.delete("/:id", (req, res, next) => cmsController.remove(req, res, next));

export const cmsPublicRouter = Router();
cmsPublicRouter.get("/", (req, res, next) => cmsController.listPublic(req, res, next));
cmsPublicRouter.get("/:type/:slug", (req, res, next) => cmsController.getPublic(req, res, next));
