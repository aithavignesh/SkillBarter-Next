import { z } from "zod";

export const adminUpdateUserSchema = z.object({
  role: z.enum(["user", "content_admin", "publisher", "hr_admin", "support_admin", "admin"]).optional(),
  isSuspended: z.boolean().optional(),
  suspensionReason: z.string().max(500).optional(),
});

export type AdminUpdateUserInput = z.infer<typeof adminUpdateUserSchema>;

export interface PlatformStatsDto {
  totalUsers: number;
  totalExchanges: number;
  completedExchanges: number;
  activeSessions: number;
  totalSkills: number;
  pendingReports: number;
}
