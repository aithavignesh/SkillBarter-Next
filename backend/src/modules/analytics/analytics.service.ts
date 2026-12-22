import mongoose from "mongoose";
import { AnalyticsEvent } from "../../models/AnalyticsEvent";
import { User } from "../../models/User";
import { AnalyticsSummaryDto, TrackEventInput } from "@skillbarter/shared";

export class AnalyticsService {
  async trackEvent(input: TrackEventInput, userId?: string): Promise<void> {
    await AnalyticsEvent.create({
      eventName: input.eventName,
      userId: userId ? new mongoose.Types.ObjectId(userId) : undefined,
      metadata: input.metadata || {},
      timestamp: new Date(),
    });
  }

  async getSummary(): Promise<AnalyticsSummaryDto> {
    const totalEvents = await AnalyticsEvent.countDocuments();
    const counts = await AnalyticsEvent.aggregate([
      { $group: { _id: "$eventName", count: { $sum: 1 } } },
    ]);
    const eventsByType: Record<string, number> = {};
    for (const c of counts) eventsByType[c._id] = c.count;

    const recent = await AnalyticsEvent.find()
      .select("eventName userId timestamp")
      .sort({ timestamp: -1 })
      .limit(20);

    return {
      totalEvents,
      eventsByType,
      recentEvents: recent.map((r) => ({
        eventName: r.eventName,
        userId: r.userId?.toString(),
        timestamp: r.timestamp.toISOString(),
      })),
    };
  }

  async getDailyAcquisition(days = 30): Promise<{
    days: number;
    totalRegistrations: number;
    daily: Array<{ date: string; registrations: number; onboardingCompleted: number }>;
  }> {
    const safeDays = Number.isInteger(days) ? Math.min(90, Math.max(1, days)) : 30;
    const start = new Date();
    start.setUTCHours(0, 0, 0, 0);
    start.setUTCDate(start.getUTCDate() - (safeDays - 1));

    const [registrations, onboarding] = await Promise.all([
      User.aggregate([
        { $match: { createdAt: { $gte: start }, role: "user" } },
        { $group: {
          _id: { $dateToString: { format: "%Y-%m-%d", date: "$createdAt", timezone: "UTC" } },
          count: { $sum: 1 },
        } },
      ]),
      AnalyticsEvent.aggregate([
        { $match: { eventName: "ONBOARDING_COMPLETED", timestamp: { $gte: start } } },
        { $group: {
          _id: { $dateToString: { format: "%Y-%m-%d", date: "$timestamp", timezone: "UTC" } },
          count: { $sum: 1 },
        } },
      ]),
    ]);

    const registrationCounts = new Map<string, number>(registrations.map((item: { _id: string; count: number }) => [item._id, item.count]));
    const onboardingCounts = new Map<string, number>(onboarding.map((item: { _id: string; count: number }) => [item._id, item.count]));
    const daily: Array<{ date: string; registrations: number; onboardingCompleted: number }> = [];

    for (let offset = 0; offset < safeDays; offset += 1) {
      const date = new Date(start);
      date.setUTCDate(start.getUTCDate() + offset);
      const key = date.toISOString().slice(0, 10);
      daily.push({
        date: key,
        registrations: registrationCounts.get(key) ?? 0,
        onboardingCompleted: onboardingCounts.get(key) ?? 0,
      });
    }

    return {
      days: safeDays,
      totalRegistrations: daily.reduce((total, item) => total + item.registrations, 0),
      daily,
    };
  }

  async getConversionFunnel(): Promise<{
    registered: number;
    onboardingCompleted: number;
    exchangeRequested: number;
    exchangeCompleted: number;
  }> {
    const [registered, onboardingCompleted, exchangeRequested, exchangeCompleted] = await Promise.all([
      User.countDocuments({ role: "user" }),
      AnalyticsEvent.countDocuments({ eventName: "ONBOARDING_COMPLETED" }),
      AnalyticsEvent.countDocuments({ eventName: "EXCHANGE_REQUESTED" }),
      AnalyticsEvent.countDocuments({ eventName: "EXCHANGE_COMPLETED" }),
    ]);

    return { registered, onboardingCompleted, exchangeRequested, exchangeCompleted };
  }
}

export const analyticsService = new AnalyticsService();
