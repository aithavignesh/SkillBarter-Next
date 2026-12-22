import {
  RegisterInput,
  LoginInput,
  OnboardingInput,
  ProfileUpdateInput,
  SkillCreateInput,
  UserSkillCreateInput,
  UserSkillUpdateInput,
  CreateExchangeInput,
  UpdateExchangeStatusInput,
  CreateSessionInput,
  UpdateSessionStatusInput,
  CreateReviewInput,
  CreatePostInput,
  CreateReportInput,
  AdminUpdateUserInput,
  AdminReportActionInput,
  ApiResponse,
  AuthUser,
  PublicUserProfile,
  SkillDto,
  UserSkillDto,
  ExchangeDto,
  ExchangeSessionDto,
  ConversationDto,
  MessageDto,
  NotificationDto,
  ReviewDto,
  ConnectionDto,
  CommunityPostDto,
  ReportDto,
  PlatformStatsDto,
  AnalyticsSummaryDto,
  CmsPageDto,
  CmsRevisionDto,
  CmsPageCreateInput,
  CmsPageUpdateInput,
  CmsPublishActionInput,
  BlogCategoryDto,
  BlogCategoryInput,
  BlogPostDto,
  BlogPostCreateInput,
  BlogPostUpdateInput,
  ServiceItemDto,
  ServiceItemCreateInput,
  ServiceItemUpdateInput,
  CareerDto,
  CareerCreateInput,
  CareerUpdateInput,
  JobApplicationDto,
  ContactEnquiryDto,
  ClientPartnerDto,
  ClientPartnerCreateInput,
  ClientPartnerUpdateInput,
  TestimonialDto,
  TestimonialSubmitInput,
  TestimonialAdminUpdateInput,
  FaqItemDto,
  FaqCreateInput,
  FaqUpdateInput,
  MediaAssetDto,
  CmsDashboardSummaryDto,
} from "@skillbarter/shared";
import type { MatchResultDto } from "../types/matches";

const API_BASE_URL =
  typeof window !== "undefined"
    ? process.env.NEXT_PUBLIC_API_URL || "/api/v1"
    : process.env.BACKEND_API_URL
      ? `${process.env.BACKEND_API_URL.replace(/\/+$/, "")}/api/v1`
      : process.env.PUBLIC_API_URL ||
        (process.env.NEXT_PUBLIC_API_URL?.startsWith("http") ? process.env.NEXT_PUBLIC_API_URL : undefined) ||
        "http://localhost:4000/api/v1";

type AdminPaginationMeta = { page: number; limit: number; total: number; totalPages: number };
type AdminPage<T> = { items: T; meta: AdminPaginationMeta };

class ApiError extends Error {
  code: string;
  details?: unknown;

  constructor(message: string, code = "API_ERROR", details?: unknown) {
    super(message);
    this.name = "ApiError";
    this.code = code;
    this.details = details;
  }
}

let refreshInFlight: Promise<boolean> | null = null;

async function refreshAccessToken(): Promise<boolean> {
  if (typeof window === "undefined") return false;

  if (!refreshInFlight) {
    refreshInFlight = (async () => {
      try {
        const response = await fetch(`${API_BASE_URL}/auth/refresh`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          credentials: "include",
        });
        const payload = await response.json().catch(() => null) as ApiResponse<{ accessToken: string }> | null;
        const accessToken = payload?.success ? payload.data?.accessToken : undefined;

        if (!response.ok || !accessToken) {
          if (response.status === 401 || response.status === 403) {
            localStorage.removeItem("skillbarter_token");
          }
          return false;
        }

        localStorage.setItem("skillbarter_token", accessToken);
        return true;
      } catch {
        return false;
      }
    })().finally(() => {
      refreshInFlight = null;
    });
  }

  return refreshInFlight;
}

async function fetchApi<T>(
  endpoint: string,
  options: RequestInit = {},
  retryAfterRefresh = true,
  includeMeta = false,
): Promise<T> {
  const url = `${API_BASE_URL}${endpoint.startsWith("/") ? endpoint : `/${endpoint}`}`;

  // Attach the short-lived access token when available. The refresh token stays
  // in an HttpOnly cookie and is never exposed to JavaScript.
  let token: string | null = null;
  if (typeof window !== "undefined") {
    token = localStorage.getItem("skillbarter_token");
  }

  const headers = new Headers(options.headers || {});
  if (!headers.has("Content-Type") && !(options.body instanceof FormData)) {
    headers.set("Content-Type", "application/json");
  }
  if (token && !headers.has("Authorization")) {
    headers.set("Authorization", `Bearer ${token}`);
  }

  const res = await fetch(url, {
    ...options,
    headers,
    credentials: "include",
  });

  const authEndpoint = endpoint.split("?")[0] ?? endpoint;
  const shouldRefresh = ![
    "/auth/login",
    "/auth/register",
    "/auth/logout",
    "/auth/refresh",
    "/auth/verify-email",
    "/auth/forgot-password",
    "/auth/reset-password",
    "/auth/phone/request-otp",
    "/auth/phone/verify-otp",
    "/auth/email/request-otp",
    "/auth/email/verify-otp",
  ].includes(authEndpoint);

  if (res.status === 401 && retryAfterRefresh && shouldRefresh && await refreshAccessToken()) {
    return fetchApi<T>(endpoint, options, false, includeMeta);
  }

  const data: ApiResponse<T> = await res.json().catch(() => ({
    success: false,
    error: { code: "INVALID_RESPONSE", message: `Server returned status ${res.status}` },
  }));

  if (!res.ok || !data.success) {
    const error = data.error || {
      code: `HTTP_${res.status}`,
      message: res.statusText || "Request failed",
    };
    throw new ApiError(error.message, error.code, error.details);
  }

  return (includeMeta ? { items: data.data, meta: data.meta } : data.data) as T;
}
export const api = {
  // Auth
  auth: {
    register: (input: RegisterInput) =>
      fetchApi<{ user: AuthUser; accessToken: string; verificationEmailSent: boolean }>(
        "/auth/register",
        { method: "POST", body: JSON.stringify(input) }
      ),
    resendVerification: (email: string) =>
      fetchApi<{ message: string }>("/auth/resend-verification", {
        method: "POST", body: JSON.stringify({ email }),
      }),
    login: (input: LoginInput) =>
      fetchApi<{ user: AuthUser; accessToken: string }>("/auth/login", {
        method: "POST",
        body: JSON.stringify(input),
      }),
    requestPhoneOtp: (phone: string) =>
      fetchApi<{ challengeId: string; phone: string }>("/auth/phone/request-otp", {
        method: "POST",
        body: JSON.stringify({ phone }),
      }),
    verifyPhoneOtp: (phone: string, otp: string, challengeId: string) =>
      fetchApi<{ user: AuthUser; accessToken: string }>("/auth/phone/verify-otp", {
        method: "POST",
        body: JSON.stringify({ phone, otp, challengeId }),
      }),
    requestEmailOtp: (email: string) =>
      fetchApi<{ message: string }>("/auth/email/request-otp", {
        method: "POST",
        body: JSON.stringify({ email }),
      }),
    verifyEmailOtp: (email: string, otp: string) =>
      fetchApi<{ user: AuthUser; accessToken: string }>("/auth/email/verify-otp", {
        method: "POST",
        body: JSON.stringify({ email, otp }),
      }),
    logout: () => fetchApi<{ message: string }>("/auth/logout", { method: "POST" }),
    me: () => fetchApi<{ user: AuthUser }>("/auth/me"),
    verifyEmail: (token: string) =>
      fetchApi<{ user: AuthUser; message: string }>("/auth/verify-email", {
        method: "POST",
        body: JSON.stringify({ token }),
      }),
    forgotPassword: (email: string) =>
      fetchApi<{ message: string; resetToken?: string }>("/auth/forgot-password", {
        method: "POST",
        body: JSON.stringify({ email }),
      }),
    resetPassword: (token: string, newPassword: string) =>
      fetchApi<{ message: string }>("/auth/reset-password", {
        method: "POST",
        body: JSON.stringify({ token, newPassword }),
      }),
    changePassword: (currentPassword: string, newPassword: string) =>
      fetchApi<{ message: string }>("/auth/change-password", {
        method: "POST",
        body: JSON.stringify({ currentPassword, newPassword }),
      }),
  },

  // Users & Profiles
  users: {
    completeOnboarding: (input: OnboardingInput) =>
      fetchApi<{ user: AuthUser }>("/users/onboarding", {
        method: "POST",
        body: JSON.stringify(input),
      }),
    getProfile: (id: string) => fetchApi<{ profile: PublicUserProfile }>(`/users/${id}`),
    updateProfile: (input: ProfileUpdateInput) =>
      fetchApi<{ user: AuthUser }>("/users/profile", {
        method: "PATCH",
        body: JSON.stringify(input),
      }),
  },

  // Skills
  skills: {
    list: (category?: string, search?: string, page = 1) => {
      const params = new URLSearchParams({ page: String(page) });
      if (category) params.set("category", category);
      if (search) params.set("search", search);
      return fetchApi<SkillDto[]>(`/skills?${params.toString()}`);
    },
    create: (input: SkillCreateInput) =>
      fetchApi<{ skill: SkillDto }>("/skills", {
        method: "POST",
        body: JSON.stringify(input),
      }),
    mySkills: () => fetchApi<{ skills: UserSkillDto[] }>("/skills/user"),
    addMySkill: (input: UserSkillCreateInput) =>
      fetchApi<{ userSkill: UserSkillDto }>("/skills/user", {
        method: "POST",
        body: JSON.stringify(input),
      }),
    updateMySkill: (id: string, input: UserSkillUpdateInput) =>
      fetchApi<{ userSkill: UserSkillDto }>(`/skills/user/${id}`, {
        method: "PATCH",
        body: JSON.stringify(input),
      }),
    removeMySkill: (id: string) =>
      fetchApi<{ message: string }>(`/skills/user/${id}`, { method: "DELETE" }),
  },

  // Matches
  matches: {
    recommendations: (page = 1) => {
      const params = new URLSearchParams({ page: String(page), limit: "50" });
      return fetchApi<MatchResultDto[]>(`/matches/recommendations?${params.toString()}`);
    },
    discover: (category?: string, search?: string, format?: string, page = 1) => {
      const params = new URLSearchParams({ page: String(page) });
      if (category) params.set("category", category);
      if (search) params.set("search", search);
      if (format) params.set("format", format);
      return fetchApi<MatchResultDto[]>(`/matches/discover?${params.toString()}`);
    },
    getDetails: (userId: string) => fetchApi<{ match: MatchResultDto }>(`/matches/${userId}`),
  },

  // Exchanges
  exchanges: {
    create: (input: CreateExchangeInput) =>
      fetchApi<{ exchange: ExchangeDto }>("/exchanges", {
        method: "POST",
        body: JSON.stringify(input),
      }),
    list: (status?: string) =>
      fetchApi<{ exchanges: ExchangeDto[] }>(`/exchanges${status ? `?status=${status}` : ""}`),
    getById: (id: string) => fetchApi<{ exchange: ExchangeDto }>(`/exchanges/${id}`),
    updateStatus: (id: string, input: UpdateExchangeStatusInput) =>
      fetchApi<{ exchange: ExchangeDto }>(`/exchanges/${id}/status`, {
        method: "PATCH",
        body: JSON.stringify(input),
      }),
    complete: (id: string) =>
      fetchApi<{ exchange: ExchangeDto }>(`/exchanges/${id}/complete`, { method: "POST" }),
    dispute: (id: string, reason: string) =>
      fetchApi<{ exchange: ExchangeDto }>(`/exchanges/${id}/dispute`, {
        method: "POST",
        body: JSON.stringify({ reason }),
      }),
    // Sessions
    createSession: (exchangeId: string, input: CreateSessionInput) =>
      fetchApi<{ session: ExchangeSessionDto }>(`/exchanges/${exchangeId}/sessions`, {
        method: "POST",
        body: JSON.stringify(input),
      }),
    listSessions: (exchangeId: string) =>
      fetchApi<{ sessions: ExchangeSessionDto[] }>(`/exchanges/${exchangeId}/sessions`),
    updateSessionStatus: (exchangeId: string, sessionId: string, input: UpdateSessionStatusInput) =>
      fetchApi<{ session: ExchangeSessionDto }>(`/exchanges/${exchangeId}/sessions/${sessionId}`, {
        method: "PATCH",
        body: JSON.stringify(input),
      }),
  },

  // Messages & Conversations
  messages: {
    conversations: () =>
      fetchApi<{ conversations: ConversationDto[] }>("/messages/conversations"),
    getOrCreateConversation: (targetUserId: string) =>
      fetchApi<{ conversation: { id: string } }>("/messages/conversations", {
        method: "POST",
        body: JSON.stringify({ targetUserId }),
      }),
    getMessages: (conversationId: string, page = 1) =>
      fetchApi<MessageDto[]>(`/messages/conversations/${conversationId}?page=${page}`),
    sendMessage: (conversationId: string, content: string) =>
      fetchApi<{ message: MessageDto }>(`/messages/conversations/${conversationId}`, {
        method: "POST",
        body: JSON.stringify({ content }),
      }),
  },

  // Notifications
  notifications: {
    list: (page = 1) => fetchApi<NotificationDto[]>(`/notifications?page=${page}`),
    unreadCount: () => fetchApi<{ unreadCount: number }>("/notifications/unread-count"),
    markRead: (id: string) =>
      fetchApi<{ message: string }>(`/notifications/${id}/read`, { method: "PATCH" }),
    markAllRead: () =>
      fetchApi<{ message: string }>("/notifications/mark-all-read", { method: "POST" }),
  },

  // Reviews
  reviews: {
    create: (input: CreateReviewInput) =>
      fetchApi<{ review: ReviewDto }>("/reviews", {
        method: "POST",
        body: JSON.stringify(input),
      }),
    getUserReviews: (userId: string) =>
      fetchApi<{ reviews: ReviewDto[] }>(`/reviews/user/${userId}`),
  },

  // Community
  community: {
    requestConnection: (recipientId: string) =>
      fetchApi<{ connection: ConnectionDto }>("/community/connections", {
        method: "POST",
        body: JSON.stringify({ recipientId }),
      }),
    acceptConnection: (id: string) =>
      fetchApi<{ connection: ConnectionDto }>(`/community/connections/${id}/accept`, {
        method: "PATCH",
      }),
    removeConnection: (id: string) =>
      fetchApi<{ message: string }>(`/community/connections/${id}`, { method: "DELETE" }),
    listConnections: (status?: string) =>
      fetchApi<{ connections: ConnectionDto[] }>(
        `/community/connections${status ? `?status=${status}` : ""}`
      ),
    createPost: (input: CreatePostInput) =>
      fetchApi<{ post: CommunityPostDto }>("/community/posts", {
        method: "POST",
        body: JSON.stringify(input),
      }),
    listPosts: (page = 1) => fetchApi<CommunityPostDto[]>(`/community/posts?page=${page}`),
    getPostById: (id: string) => fetchApi<{ post: CommunityPostDto }>(`/community/posts/${id}`),
    likePost: (id: string) =>
      fetchApi<{ post: CommunityPostDto }>(`/community/posts/${id}/like`, { method: "POST" }),
    unlikePost: (id: string) =>
      fetchApi<{ post: CommunityPostDto }>(`/community/posts/${id}/like`, { method: "DELETE" }),
    deletePost: (id: string) =>
      fetchApi<{ message: string }>(`/community/posts/${id}`, { method: "DELETE" }),
  },

  // Safety
  safety: {
    block: (userId: string, reason?: string) =>
      fetchApi<{ message: string }>("/safety/block", {
        method: "POST",
        body: JSON.stringify({ userId, reason }),
      }),
    unblock: (userId: string) =>
      fetchApi<{ message: string }>(`/safety/block/${userId}`, { method: "DELETE" }),
    listBlocked: () => fetchApi<{ blockedUsers: any[] }>("/safety/blocked"),
    createReport: (input: CreateReportInput) =>
      fetchApi<{ report: ReportDto }>("/safety/report", {
        method: "POST",
        body: JSON.stringify(input),
      }),
  },

  // Admin
  admin: {
    stats: () => fetchApi<{ stats: PlatformStatsDto }>("/admin/stats"),
    users: (page = 1, search?: string, role?: string) => {
      const params = new URLSearchParams({ page: String(page) });
      if (search) params.set("search", search);
      if (role) params.set("role", role);
      return fetchApi<AdminPage<any[]>>(`/admin/users?${params.toString()}`, {}, true, true);
    },
    updateUser: (id: string, input: AdminUpdateUserInput) =>
      fetchApi<{ user: any }>(`/admin/users/${id}`, {
        method: "PATCH",
        body: JSON.stringify(input),
      }),
    reports: (page = 1, status?: string) => {
      const params = new URLSearchParams({ page: String(page) });
      if (status) params.set("status", status);
      return fetchApi<AdminPage<ReportDto[]>>(`/admin/reports?${params.toString()}`, {}, true, true);
    },
    handleReport: (id: string, input: AdminReportActionInput) =>
      fetchApi<{ report: ReportDto }>(`/admin/reports/${id}`, {
        method: "PATCH",
        body: JSON.stringify(input),
      }),
    auditLogs: (page = 1, action?: string, from?: string, to?: string) => {
      const params = new URLSearchParams({ page: String(page) });
      if (action) params.set("action", action);
      if (from) params.set("from", from);
      if (to) params.set("to", to);
      return fetchApi<AdminPage<any[]>>(`/admin/audit-logs?${params.toString()}`, {}, true, true);
    },
    bootstrap: (secretKey: string, email: string, password: string, displayName: string) =>
      fetchApi<{ message: string; adminId: string }>("/admin/bootstrap", {
        method: "POST",
        body: JSON.stringify({ secretKey, email, password, displayName }),
      }),
  },

  // Analytics
  analytics: {
    track: (eventName: string, metadata?: Record<string, unknown>) =>
      fetchApi<{ tracked: boolean }>("/analytics/track", {
        method: "POST",
        body: JSON.stringify({ eventName, metadata }),
      }),
    summary: () => fetchApi<{ summary: AnalyticsSummaryDto }>("/analytics/summary"),
    dailyAcquisition: (days = 30) =>
      fetchApi<{ report: { days: number; totalRegistrations: number; daily: Array<{ date: string; registrations: number; onboardingCompleted: number }> } }>(
        `/analytics/reports/daily-acquisition?days=${encodeURIComponent(String(days))}`
      ),
    conversionFunnel: () =>
      fetchApi<{ funnel: { registered: number; onboardingCompleted: number; exchangeRequested: number; exchangeCompleted: number } }>(
        "/analytics/reports/conversion-funnel"
      ),
  },

  // Website CMS (Public + Role-Gated Admin)
  cms: {
    site: () =>
      fetchApi<{
        navPages: Array<{ slug: string; title: string; pageType: string; href: string }>;
        contact: Record<string, string>;
        stats: { totalUsers: number; totalExchanges: number; completedExchanges: number; totalSkills: number };
      }>("/cms/site"),
    page: (slug: string, preview = false) =>
      fetchApi<{ page: CmsPageDto }>(`/cms/pages/${encodeURIComponent(slug)}${preview ? "?preview=true" : ""}`),
    blog: {
      list: (params: { search?: string; category?: string; tag?: string; featured?: boolean; page?: number; limit?: number } = {}) => {
        const sp = new URLSearchParams();
        if (params.search) sp.set("search", params.search);
        if (params.category) sp.set("category", params.category);
        if (params.tag) sp.set("tag", params.tag);
        if (params.featured) sp.set("featured", "true");
        if (params.page) sp.set("page", String(params.page));
        if (params.limit) sp.set("limit", String(params.limit));
        return fetchApi<
          AdminPage<{ items: BlogPostDto[]; categories: BlogCategoryDto[] }> & {
            items: { items: BlogPostDto[]; categories: BlogCategoryDto[] };
          }
        >(`/cms/blog?${sp.toString()}`, {}, true, true);
      },
      get: (slug: string, preview = false) =>
        fetchApi<{ post: BlogPostDto; related: BlogPostDto[] }>(
          `/cms/blog/${encodeURIComponent(slug)}${preview ? "?preview=true" : ""}`
        ),
    },
    services: (category?: string, type?: string) => {
      const sp = new URLSearchParams();
      if (category) sp.set("category", category);
      if (type) sp.set("type", type);
      return fetchApi<{ items: ServiceItemDto[] }>(`/cms/services?${sp.toString()}`);
    },
    careers: {
      list: (employmentType?: string, search?: string) => {
        const sp = new URLSearchParams();
        if (employmentType) sp.set("employmentType", employmentType);
        if (search) sp.set("search", search);
        return fetchApi<{ items: CareerDto[] }>(`/cms/careers?${sp.toString()}`);
      },
      get: (slug: string) => fetchApi<{ career: CareerDto }>(`/cms/careers/${encodeURIComponent(slug)}`),
      apply: (slug: string, formData: FormData) =>
        fetchApi<{ applicationId: string; status: string; confirmationEmailSent: boolean }>(
          `/cms/careers/${encodeURIComponent(slug)}/apply`,
          { method: "POST", body: formData },
          false
        ),
    },
    contact: (input: {
      name: string;
      email: string;
      phone?: string;
      subject: string;
      category: string;
      message: string;
      websiteHoneypot?: string;
    }) =>
      fetchApi<{ enquiryId: string; status: string; notificationSent: boolean }>(
        "/cms/contact",
        { method: "POST", body: JSON.stringify(input) },
        false
      ),
    clients: (type?: string, featured?: boolean) => {
      const sp = new URLSearchParams();
      if (type) sp.set("type", type);
      if (featured) sp.set("featured", "true");
      return fetchApi<{ items: ClientPartnerDto[] }>(`/cms/clients?${sp.toString()}`);
    },
    testimonials: {
      list: (homepageOnly = false) =>
        fetchApi<{ items: TestimonialDto[] }>(`/cms/testimonials${homepageOnly ? "?homepage=true" : ""}`),
      submit: (input: TestimonialSubmitInput) =>
        fetchApi<{ testimonial: TestimonialDto }>(
          "/cms/testimonials",
          { method: "POST", body: JSON.stringify(input) },
          false
        ),
    },
    faqs: (category?: string, search?: string, homepageOnly = false) => {
      const sp = new URLSearchParams();
      if (category) sp.set("category", category);
      if (search) sp.set("search", search);
      if (homepageOnly) sp.set("homepage", "true");
      return fetchApi<{ items: FaqItemDto[] }>(`/cms/faqs?${sp.toString()}`);
    },
    admin: {
      revalidate: async (paths: string[] = ["/"]) => {
        if (typeof window === "undefined") return;
        const token = localStorage.getItem("skillbarter_token");
        await fetch("/api/cms/revalidate", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            ...(token ? { Authorization: `Bearer ${token}` } : {}),
          },
          body: JSON.stringify({ paths }),
        }).catch(() => undefined);
      },
      dashboard: () => fetchApi<{ summary: CmsDashboardSummaryDto }>("/cms/admin/dashboard"),
      auditLogs: (page = 1, targetType?: string) => {
        const sp = new URLSearchParams({ page: String(page) });
        if (targetType && targetType !== "all") sp.set("targetType", targetType);
        return fetchApi<AdminPage<Array<Record<string, string>>>>(`/cms/admin/audit-logs?${sp.toString()}`, {}, true, true);
      },
      // Pages
      listPages: (page = 1, status?: string, search?: string) => {
        const sp = new URLSearchParams({ page: String(page), limit: "30" });
        if (status && status !== "all") sp.set("status", status);
        if (search) sp.set("search", search);
        return fetchApi<AdminPage<CmsPageDto[]>>(`/cms/admin/pages?${sp.toString()}`, {}, true, true);
      },
      getPage: (id: string) => fetchApi<{ page: CmsPageDto; revisions: CmsRevisionDto[] }>(`/cms/admin/pages/${id}`),
      createPage: (input: CmsPageCreateInput) =>
        fetchApi<{ page: CmsPageDto }>("/cms/admin/pages", { method: "POST", body: JSON.stringify(input) }),
      updatePage: (id: string, input: CmsPageUpdateInput) =>
        fetchApi<{ page: CmsPageDto }>(`/cms/admin/pages/${id}`, { method: "PATCH", body: JSON.stringify(input) }),
      publishPage: (id: string, input: CmsPublishActionInput) =>
        fetchApi<{ page: CmsPageDto }>(`/cms/admin/pages/${id}/publish`, { method: "POST", body: JSON.stringify(input) }),
      duplicatePage: (id: string) =>
        fetchApi<{ page: CmsPageDto }>(`/cms/admin/pages/${id}/duplicate`, { method: "POST" }),
      restoreRevision: (pageId: string, revisionId: string) =>
        fetchApi<{ page: CmsPageDto }>(`/cms/admin/pages/${pageId}/restore-revision/${revisionId}`, { method: "POST" }),
      deletePage: (id: string) => fetchApi<{ message: string }>(`/cms/admin/pages/${id}`, { method: "DELETE" }),
      // Media
      listMedia: (params: { kind?: string; category?: string; search?: string; page?: number } = {}) => {
        const sp = new URLSearchParams({ page: String(params.page || 1), limit: "24" });
        if (params.kind && params.kind !== "all") sp.set("kind", params.kind);
        if (params.category && params.category !== "all") sp.set("category", params.category);
        if (params.search) sp.set("search", params.search);
        return fetchApi<AdminPage<MediaAssetDto[]>>(`/cms/admin/media?${sp.toString()}`, {}, true, true);
      },
      uploadMedia: (formData: FormData) =>
        fetchApi<{ asset: MediaAssetDto }>("/cms/admin/media/upload", { method: "POST", body: formData }),
      replaceMedia: (id: string, formData: FormData) =>
        fetchApi<{ asset: MediaAssetDto }>(`/cms/admin/media/${id}/replace`, { method: "PUT", body: formData }),
      updateMediaMeta: (id: string, input: { altText?: string; caption?: string; category?: string }) =>
        fetchApi<{ asset: MediaAssetDto }>(`/cms/admin/media/${id}`, { method: "PATCH", body: JSON.stringify(input) }),
      deleteMedia: (id: string) => fetchApi<{ message: string }>(`/cms/admin/media/${id}`, { method: "DELETE" }),
      // Blog
      listBlogCategories: () => fetchApi<{ items: BlogCategoryDto[] }>("/cms/admin/blog/categories"),
      createBlogCategory: (input: BlogCategoryInput) =>
        fetchApi<{ category: BlogCategoryDto }>("/cms/admin/blog/categories", { method: "POST", body: JSON.stringify(input) }),
      deleteBlogCategory: (id: string) =>
        fetchApi<{ message: string }>(`/cms/admin/blog/categories/${id}`, { method: "DELETE" }),
      listBlogPosts: (page = 1, status?: string, search?: string) => {
        const sp = new URLSearchParams({ page: String(page) });
        if (status && status !== "all") sp.set("status", status);
        if (search) sp.set("search", search);
        return fetchApi<AdminPage<BlogPostDto[]>>(`/cms/admin/blog/posts?${sp.toString()}`, {}, true, true);
      },
      createBlogPost: (input: BlogPostCreateInput) =>
        fetchApi<{ post: BlogPostDto }>("/cms/admin/blog/posts", { method: "POST", body: JSON.stringify(input) }),
      updateBlogPost: (id: string, input: BlogPostUpdateInput) =>
        fetchApi<{ post: BlogPostDto }>(`/cms/admin/blog/posts/${id}`, { method: "PATCH", body: JSON.stringify(input) }),
      publishBlogPost: (id: string, input: CmsPublishActionInput) =>
        fetchApi<{ post: BlogPostDto }>(`/cms/admin/blog/posts/${id}/publish`, { method: "POST", body: JSON.stringify(input) }),
      deleteBlogPost: (id: string) => fetchApi<{ message: string }>(`/cms/admin/blog/posts/${id}`, { method: "DELETE" }),
      // Services
      listServices: () => fetchApi<{ items: ServiceItemDto[] }>("/cms/admin/services"),
      createService: (input: ServiceItemCreateInput) =>
        fetchApi<{ service: ServiceItemDto }>("/cms/admin/services", { method: "POST", body: JSON.stringify(input) }),
      updateService: (id: string, input: ServiceItemUpdateInput) =>
        fetchApi<{ service: ServiceItemDto }>(`/cms/admin/services/${id}`, { method: "PATCH", body: JSON.stringify(input) }),
      publishService: (id: string, action: "publish" | "unpublish" | "archive") =>
        fetchApi<{ service: ServiceItemDto }>(`/cms/admin/services/${id}/publish`, { method: "POST", body: JSON.stringify({ action }) }),
      deleteService: (id: string) => fetchApi<{ message: string }>(`/cms/admin/services/${id}`, { method: "DELETE" }),
      // Careers & Applications
      listCareers: () => fetchApi<{ items: CareerDto[] }>("/cms/admin/careers"),
      createCareer: (input: CareerCreateInput) =>
        fetchApi<{ career: CareerDto }>("/cms/admin/careers", { method: "POST", body: JSON.stringify(input) }),
      updateCareer: (id: string, input: CareerUpdateInput) =>
        fetchApi<{ career: CareerDto }>(`/cms/admin/careers/${id}`, { method: "PATCH", body: JSON.stringify(input) }),
      publishCareer: (id: string, action: "publish" | "close" | "unpublish" | "archive") =>
        fetchApi<{ career: CareerDto }>(`/cms/admin/careers/${id}/publish`, { method: "POST", body: JSON.stringify({ action }) }),
      deleteCareer: (id: string) => fetchApi<{ message: string }>(`/cms/admin/careers/${id}`, { method: "DELETE" }),
      listApplications: (page = 1, careerId?: string, status?: string, search?: string) => {
        const sp = new URLSearchParams({ page: String(page) });
        if (careerId && careerId !== "all") sp.set("careerId", careerId);
        if (status && status !== "all") sp.set("status", status);
        if (search) sp.set("search", search);
        return fetchApi<AdminPage<JobApplicationDto[]>>(`/cms/admin/careers/applications?${sp.toString()}`, {}, true, true);
      },
      updateApplication: (
        id: string,
        input: { status?: string; note?: string; notifyApplicant?: boolean; notificationMessage?: string }
      ) =>
        fetchApi<{ application: JobApplicationDto; notificationSent: boolean }>(`/cms/admin/careers/applications/${id}`, {
          method: "PATCH",
          body: JSON.stringify(input),
        }),
      downloadResumeBlob: async (applicationId: string, filename: string) => {
        const token = typeof window !== "undefined" ? localStorage.getItem("skillbarter_token") : null;
        const res = await fetch(`${API_BASE_URL}/cms/admin/careers/applications/${applicationId}/resume`, {
          credentials: "include",
          headers: token ? { Authorization: `Bearer ${token}` } : {},
        });
        if (!res.ok) throw new Error("Failed to download resume");
        const blob = await res.blob();
        const url = URL.createObjectURL(blob);
        const anchor = document.createElement("a");
        anchor.href = url;
        anchor.download = filename || "resume.pdf";
        document.body.appendChild(anchor);
        anchor.click();
        anchor.remove();
        URL.revokeObjectURL(url);
      },
      // Contact Enquiries
      listEnquiries: (page = 1, status?: string, category?: string, search?: string) => {
        const sp = new URLSearchParams({ page: String(page) });
        if (status && status !== "all") sp.set("status", status);
        if (category && category !== "all") sp.set("category", category);
        if (search) sp.set("search", search);
        return fetchApi<AdminPage<ContactEnquiryDto[]>>(`/cms/admin/enquiries?${sp.toString()}`, {}, true, true);
      },
      updateEnquiry: (
        id: string,
        input: { status?: string; assignedTo?: string | null; note?: string; replyMessage?: string }
      ) =>
        fetchApi<{ enquiry: ContactEnquiryDto; replyEmailSent: boolean }>(`/cms/admin/enquiries/${id}`, {
          method: "PATCH",
          body: JSON.stringify(input),
        }),
      // Clients & Partners
      listClients: () => fetchApi<{ items: ClientPartnerDto[] }>("/cms/admin/clients"),
      createClient: (input: ClientPartnerCreateInput) =>
        fetchApi<{ client: ClientPartnerDto }>("/cms/admin/clients", { method: "POST", body: JSON.stringify(input) }),
      updateClient: (id: string, input: ClientPartnerUpdateInput) =>
        fetchApi<{ client: ClientPartnerDto }>(`/cms/admin/clients/${id}`, { method: "PATCH", body: JSON.stringify(input) }),
      publishClient: (id: string, action: "publish" | "unpublish" | "archive") =>
        fetchApi<{ client: ClientPartnerDto }>(`/cms/admin/clients/${id}/publish`, { method: "POST", body: JSON.stringify({ action }) }),
      deleteClient: (id: string) => fetchApi<{ message: string }>(`/cms/admin/clients/${id}`, { method: "DELETE" }),
      // Testimonials
      listTestimonials: (status?: string) =>
        fetchApi<{ items: TestimonialDto[] }>(`/cms/admin/testimonials${status && status !== "all" ? `?status=${status}` : ""}`),
      updateTestimonial: (id: string, input: TestimonialAdminUpdateInput) =>
        fetchApi<{ testimonial: TestimonialDto }>(`/cms/admin/testimonials/${id}`, {
          method: "PATCH",
          body: JSON.stringify(input),
        }),
      deleteTestimonial: (id: string) => fetchApi<{ message: string }>(`/cms/admin/testimonials/${id}`, { method: "DELETE" }),
      // FAQs
      listFaqs: () => fetchApi<{ items: FaqItemDto[] }>("/cms/admin/faqs"),
      createFaq: (input: FaqCreateInput) =>
        fetchApi<{ faq: FaqItemDto }>("/cms/admin/faqs", { method: "POST", body: JSON.stringify(input) }),
      updateFaq: (id: string, input: FaqUpdateInput) =>
        fetchApi<{ faq: FaqItemDto }>(`/cms/admin/faqs/${id}`, { method: "PATCH", body: JSON.stringify(input) }),
      publishFaq: (id: string, action: "publish" | "unpublish" | "archive") =>
        fetchApi<{ faq: FaqItemDto }>(`/cms/admin/faqs/${id}/publish`, { method: "POST", body: JSON.stringify({ action }) }),
      deleteFaq: (id: string) => fetchApi<{ message: string }>(`/cms/admin/faqs/${id}`, { method: "DELETE" }),
    },
  },
};
