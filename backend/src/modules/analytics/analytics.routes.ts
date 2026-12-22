import { Router } from "express";
import rateLimit from "express-rate-limit";
import { analyticsController } from "./analytics.controller";
import { optionalAuth, authenticate, requireRole } from "../../middleware/auth";

export const analyticsRouter = Router();

const trackLimiter = rateLimit({
  windowMs: 60_000,
  limit: 60,
  standardHeaders: "draft-7",
  legacyHeaders: false,
  message: {
    success: false,
    error: { code: "RATE_LIMITED", message: "Too many analytics events. Try again shortly." },
  },
});

analyticsRouter.post("/track", trackLimiter, optionalAuth, (req, res, next) => analyticsController.track(req, res, next));

analyticsRouter.use(authenticate, requireRole("admin", "owner"));
analyticsRouter.get("/summary", (req, res, next) => analyticsController.getSummary(req, res, next));
analyticsRouter.get("/reports/daily-acquisition", (req, res, next) => analyticsController.getDailyAcquisition(req, res, next));
analyticsRouter.get("/reports/conversion-funnel", (req, res, next) => analyticsController.getConversionFunnel(req, res, next));
