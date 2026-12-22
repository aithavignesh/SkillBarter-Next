import { Request, Response, NextFunction } from "express";
import { analyticsService } from "./analytics.service";
import { trackEventSchema } from "@skillbarter/shared";
import { sendSuccess } from "../../utils/response";
import { AppError } from "../../middleware/errorHandler";

export class AnalyticsController {
  async track(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const input = trackEventSchema.parse(req.body);
      const userId = req.user?._id.toString();
      await analyticsService.trackEvent(input, userId);
      sendSuccess(res, { tracked: true });
    } catch (error) {
      next(error);
    }
  }

  async getSummary(_req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      sendSuccess(res, { summary: await analyticsService.getSummary() });
    } catch (error) {
      next(error);
    }
  }

  async getDailyAcquisition(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const rawDays = req.query.days === undefined ? 30 : Number(req.query.days);
      if (!Number.isInteger(rawDays) || rawDays < 1 || rawDays > 90) {
        throw new AppError("days must be an integer between 1 and 90", 400, "INVALID_DATE_RANGE");
      }
      sendSuccess(res, { report: await analyticsService.getDailyAcquisition(rawDays) });
    } catch (error) {
      next(error);
    }
  }

  async getConversionFunnel(_req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      sendSuccess(res, { funnel: await analyticsService.getConversionFunnel() });
    } catch (error) {
      next(error);
    }
  }
}

export const analyticsController = new AnalyticsController();
