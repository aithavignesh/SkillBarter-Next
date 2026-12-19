import { chromium } from "playwright";
import AxeBuilder from "@axe-core/playwright";

const baseUrl = (process.env.BASE_URL || "http://127.0.0.1:3000").replace(/\/+$/, "");
const routes = [
  "/", "/about", "/services", "/blog", "/careers", "/contact", "/clients", "/testimonials", "/faq",
  "/privacy-policy", "/terms-of-service", "/offline", "/login", "/register", "/signup", "/forgot-password",
  "/reset-password?token=invalid", "/verify-email", "/onboarding", "/dashboard",
  "/discover", "/matches", "/matches/507f1f77bcf86cd799439033", "/exchanges", "/exchanges?view=incoming", "/exchanges?view=sent", "/exchanges?status=ACTIVE", "/exchanges?status=COMPLETED", "/exchanges/507f1f77bcf86cd799439011", "/exchanges/507f1f77bcf86cd799439013", "/exchanges/active-exchange",
  "/exchanges/exchange-history", "/exchanges/exchange-rating", "/exchanges/schedule", "/exchanges/calendar",
  "/messages", "/messages/507f1f77bcf86cd799439011", "/messages/chat-details", "/notifications", "/notifications?view=settings",
  "/profile", "/profile/edit", "/profile/507f1f77bcf86cd799439011", "/profile/edit-profile",
  "/profile/public-profile", "/profile/skills", "/profile/add-skill", "/skills", "/community", "/community/posts/507f1f77bcf86cd799439029",
  "/connections", "/feed", "/monetization", "/settings", "/safety", "/trust",
  "/admin", "/admin/cms", "/feedback", "/invite", "/support/faq", "/support/support",
  "/screens",
  "/screens/dashboard",
  "/screens/edit-profile",
  "/screens/public-profile",
  "/screens/skills",
  "/screens/add-skill",
  "/screens/learning-goals",
  "/screens/teaching-skills",
  "/screens/search",
  "/screens/advanced-search",
  "/screens/recommended",
  "/screens/ai-matching",
  "/screens/match-details",
  "/screens/match-details/507f1f77bcf86cd799439033",
  "/screens/send-request",
  "/screens/incoming-requests",
  "/screens/sent-requests",
  "/screens/request-details",
  "/screens/request-details/507f1f77bcf86cd799439013",
  "/screens/active-exchange",
  "/screens/active-exchange/507f1f77bcf86cd799439013",
  "/screens/exchange-rating/507f1f77bcf86cd799439025",
  "/screens/public-profile/507f1f77bcf86cd799439014",
  "/screens/chat-details/507f1f77bcf86cd799439015",
  "/screens/workshop-details/507f1f77bcf86cd799439016",
  "/screens/exchange-history",
  "/screens/exchange-rating",
  "/screens/schedule",
  "/screens/calendar",
  "/screens/notifications",
  "/screens/notification-settings",
  "/screens/chat-details",
  "/screens/create-post",
  "/screens/post-details",
  "/screens/post-details/507f1f77bcf86cd799439029",
  "/screens/groups",
  "/screens/group-details",
  "/screens/workshops",
  "/screens/create-workshop",
  "/screens/workshop-details",
  "/screens/my-workshops",
  "/screens/credits",
  "/screens/premium",
  "/screens/verification",
  "/screens/support",
  "/screens/faq",
  "/screens/privacy",
  "/screens/account-settings",
  "/screens/activity", "/activity",
  "/workshops/workshops",
  "/workshops/create-workshop",
  "/workshops/my-workshops",
  "/workshops/workshop-details?post=507f1f77bcf86cd799439011",
];
const viewports = [
  { name: "mobile", width: 375, height: 812 },
  { name: "tablet", width: 768, height: 1024 },
  { name: "desktop", width: 1440, height: 900 }
];
const failures = [];
const browser = await chromium.launch({
  headless: true,
  ...(process.env.CHROMIUM_EXECUTABLE_PATH
    ? { executablePath: process.env.CHROMIUM_EXECUTABLE_PATH }
    : {}),
});

function member(overrides = {}) {
  return {
    id: "507f1f77bcf86cd799439011",
    email: "a11y-member@example.com",
    displayName: "A11y Test Member",
    role: "owner",
    isEmailVerified: true,
    onboardingCompleted: true,
    reputationScore: 5,
    completedExchangesCount: 0,
    createdAt: "2026-01-01T00:00:00.000Z",
    bio: "A test profile used only by the browser audit.",
    location: "Remote",
    availability: "Flexible",
    preferredSessionFormat: "video",
    ...overrides
  };
}

function failure(status, code, message) {
  return {
    status,
    contentType: "application/json",
    body: JSON.stringify({ success: false, error: { code, message } })
  };
}

function success(data, meta) {
  const payload = { success: true, data };
  if (meta) payload.meta = meta;
  return {
    status: 200,
    contentType: "application/json",
    body: JSON.stringify(payload)
  };
}

const testExchangeId = "507f1f77bcf86cd799439013";
const testSessionStart = new Date();
testSessionStart.setHours(12, 0, 0, 0);
const testSessionEnd = new Date(testSessionStart.getTime() + 60 * 60 * 1000);
const testExchange = {
  id: testExchangeId,
  requesterId: "507f1f77bcf86cd799439011",
  requesterName: "A11y Test Member",
  recipientId: "507f1f77bcf86cd799439014",
  recipientName: "A11y Test Partner",
  offeredSkillId: "507f1f77bcf86cd799439016",
  offeredSkillName: "TypeScript",
  wantedSkillId: "507f1f77bcf86cd799439017",
  wantedSkillName: "Python",
  status: "ACCEPTED",
  proposalDescription: "A browser-test exchange for calendar rendering.",
  completionStatus: { requesterConfirmed: false, recipientConfirmed: false },
  createdAt: "2026-01-01T00:00:00.000Z",
  updatedAt: "2026-01-01T00:00:00.000Z"
};
const testSession = {
  id: "507f1f77bcf86cd799439015",
  exchangeId: testExchangeId,
  proposedById: "507f1f77bcf86cd799439011",
  title: "Browser test session",
  startTime: testSessionStart.toISOString(),
  endTime: testSessionEnd.toISOString(),
  status: "CONFIRMED",
  notes: "A session fixture used only by the browser smoke test.",
  meetingLink: "https://example.com/meeting",
  createdAt: "2026-01-01T00:00:00.000Z"
};

const incomingExchange = {
  id: "507f1f77bcf86cd799439018",
  requesterId: "507f1f77bcf86cd799439019",
  requesterName: "Incoming Requester",
  recipientId: "507f1f77bcf86cd799439011",
  recipientName: "A11y Test Member",
  offeredSkillId: "507f1f77bcf86cd799439021",
  offeredSkillName: "JavaScript",
  wantedSkillId: "507f1f77bcf86cd799439022",
  wantedSkillName: "React",
  status: "PENDING",
  proposalDescription: "An incoming request fixture for inbox filtering.",
  completionStatus: { requesterConfirmed: false, recipientConfirmed: false },
  createdAt: "2026-11-01T10:00:00.000Z",
  updatedAt: "2026-11-01T10:00:00.000Z"
};
const sentExchange = {
  id: "507f1f77bcf86cd799439020",
  requesterId: "507f1f77bcf86cd799439011",
  requesterName: "A11y Test Member",
  recipientId: "507f1f77bcf86cd799439021",
  recipientName: "Sent Request Recipient",
  offeredSkillId: "507f1f77bcf86cd799439023",
  offeredSkillName: "Python",
  wantedSkillId: "507f1f77bcf86cd799439024",
  wantedSkillName: "Data Science",
  status: "PENDING",
  proposalDescription: "A sent request fixture for inbox filtering.",
  completionStatus: { requesterConfirmed: false, recipientConfirmed: false },
  createdAt: "2026-11-02T10:00:00.000Z",
  updatedAt: "2026-11-02T10:00:00.000Z"
};
const completedExchange = {
  id: "507f1f77bcf86cd799439025",
  requesterId: "507f1f77bcf86cd799439011",
  requesterName: "A11y Test Member",
  recipientId: "507f1f77bcf86cd799439026",
  recipientName: "Completed Exchange Partner",
  offeredSkillId: "507f1f77bcf86cd799439027",
  offeredSkillName: "Python",
  wantedSkillId: "507f1f77bcf86cd799439028",
  wantedSkillName: "Data Science",
  status: "COMPLETED",
  proposalDescription: "A completed exchange fixture for history filtering.",
  completionStatus: { requesterConfirmed: true, recipientConfirmed: true },
  createdAt: "2026-10-20T10:00:00.000Z",
  updatedAt: "2026-10-21T10:00:00.000Z"
};
const testPost = {
  id: "507f1f77bcf86cd799439029",
  authorId: "507f1f77bcf86cd799439011",
  authorName: "A11y Test Member",
  authorAvatar: null,
  title: "A11y Test Post",
  content: "A community post fixture used to verify the dedicated post detail page.",
  tags: ["testing", "skills"],
  likesCount: 2,
  likedByMe: false,
  createdAt: "2026-11-01T10:00:00.000Z",
  updatedAt: "2026-11-01T10:00:00.000Z"
};
const testMatch = {
  user: {
    id: "507f1f77bcf86cd799439033",
    displayName: "Match Detail Member",
    bio: "Happy to exchange practical skills.",
    avatarUrl: "",
    location: "Hyderabad",
    preferredSessionFormat: "video",
    availability: "Weekends",
    reputationScore: 4.6,
    completedExchangesCount: 2
  },
  compatibilityScore: 92,
  explanation: "Your React experience complements this member's Python teaching skills.",
  reciprocalMatch: true,
  theyTeachYouLearn: [
    { skillId: "507f1f77bcf86cd799439041", name: "Python", proficiency: "Advanced" }
  ],
  youTeachTheyLearn: [
    { skillId: "507f1f77bcf86cd799439042", name: "React", proficiency: "Intermediate" }
  ]
};
const testExchanges = [testExchange, incomingExchange, sentExchange, completedExchange];

async function installAuthenticatedApi(page) {
  await page.route("**/api/v1/**", async (route) => {
    const path = new URL(route.request().url()).pathname;

    if (path.endsWith("/auth/me")) {
      await route.fulfill(success({ user: member() }));
      return;
    }
    if (path === "/api/v1/community/posts/" + testPost.id) {
      await route.fulfill(success({ post: testPost }));
      return;
    }
    if (path === "/api/v1/matches/" + testMatch.user.id) {
      await route.fulfill(success({ match: testMatch }));
      return;
    }
    if (path === "/api/v1/matches/recommendations") {
      await route.fulfill(success([testMatch]));
      return;
    }
    if (path === "/api/v1/exchanges/" + testExchangeId) {
      await route.fulfill(success({ exchange: testExchange }));
      return;
    }
    if (path === "/api/v1/exchanges/" + completedExchange.id) {
      await route.fulfill(success({ exchange: completedExchange }));
      return;
    }
    if (/\/users\/[a-f0-9]{24}$/.test(path) || /\/exchanges\/[a-f0-9]{24}$/.test(path)) {
      await route.fulfill(failure(404, "NOT_FOUND", "The requested record was not found"));
      return;
    }
    if (path.endsWith("/skills/user")) {
      await route.fulfill(success({ skills: [
        { id: "507f1f77bcf86cd799439051", name: "TypeScript", category: "Software Development", type: "offered", proficiency: "advanced", yearsExperience: 3, description: "Typed JavaScript" },
        { id: "507f1f77bcf86cd799439052", name: "Python", category: "Software Development", type: "wanted", proficiency: "beginner", yearsExperience: 0, description: "Automation" }
      ] }));
      return;
    }
    if (path.endsWith("/community/connections")) {
      await route.fulfill(success({ connections: [] }));
      return;
    }
    if (path.endsWith("/safety/blocked")) {
      await route.fulfill(success({ blockedUsers: [] }));
      return;
    }
    if (path.endsWith("/messages/conversations")) {
      await route.fulfill(success({ conversations: [] }));
      return;
    }
    if (path.includes("/reviews/user/")) {
      await route.fulfill(success({ reviews: [] }));
      return;
    }
    if (path.endsWith("/exchanges/" + testExchangeId + "/sessions")) {
      await route.fulfill(success({ sessions: [testSession] }));
      return;
    }
    if (path.endsWith("/exchanges/" + completedExchange.id + "/sessions")) {
      await route.fulfill(success({ sessions: [] }));
      return;
    }
    if (path.endsWith("/exchanges")) {
      await route.fulfill(success({ exchanges: testExchanges }));
      return;
    }
    if (path.endsWith("/notifications/unread-count")) {
      await route.fulfill(success({ unreadCount: 0 }));
      return;
    }
    if (path.endsWith("/admin/stats")) {
      await route.fulfill(success({
        stats: {
          totalUsers: 0,
          totalExchanges: 0,
          completedExchanges: 0,
          activeSessions: 0,
          totalSkills: 0,
          pendingReports: 0
        }
      }));
      return;
    }
    if (path.endsWith("/cms/admin/dashboard")) {
      await route.fulfill(success({
        summary: {
          totalPages: 11,
          publishedPages: 11,
          draftPages: 0,
          scheduledPages: 0,
          archivedPages: 0,
          totalBlogPosts: 2,
          publishedBlogPosts: 2,
          activeJobs: 0,
          totalApplications: 0,
          pendingEnquiries: 0,
          pendingTestimonials: 0,
          totalMediaAssets: 0,
          recentlyUpdated: [],
          recentActivity: []
        }
      }));
      return;
    }
    if (path.endsWith("/cms/admin/audit-logs") || path.startsWith("/api/v1/cms/admin/")) {
      await route.fulfill(success([], { page: 1, limit: 20, total: 0, totalPages: 0 }));
      return;
    }
    if (
      path.startsWith("/api/v1/admin/users") ||
      path.startsWith("/api/v1/admin/reports") ||
      path.startsWith("/api/v1/admin/audit-logs")
    ) {
      await route.fulfill(success([], { page: 1, limit: 20, total: 0, totalPages: 0 }));
      return;
    }
    
    await route.fulfill(success([]));
  });
}

for (const viewport of viewports) {
  const context = await browser.newContext({
    viewport: { width: viewport.width, height: viewport.height }
  });
  const page = await context.newPage();
  await installAuthenticatedApi(page);

  const tabletCoreRoutes = new Set([
    "/", "/login", "/register", "/onboarding", "/dashboard", "/discover", "/matches", "/matches/507f1f77bcf86cd799439033", "/screens/match-details/507f1f77bcf86cd799439033",
    "/exchanges", "/exchanges/507f1f77bcf86cd799439013", "/screens/exchange-rating/507f1f77bcf86cd799439025", "/exchanges/calendar", "/screens/calendar", "/screens/schedule",
    "/messages", "/notifications", "/notifications?view=settings", "/screens/notification-settings", "/screens/activity", "/skills", "/screens/add-skill", "/screens/learning-goals", "/screens/teaching-skills", "/community/posts/507f1f77bcf86cd799439029", "/screens/post-details/507f1f77bcf86cd799439029", "/profile/edit", "/settings", "/safety", "/admin"
  ]);
  const routesForViewport = viewport.name === "tablet"
    ? routes.filter((routePath) => tabletCoreRoutes.has(routePath))
    : routes;

  for (const routePath of routesForViewport) {
    const pageErrors = [];
    const onPageError = (error) => pageErrors.push(error.message);
    page.on("pageerror", onPageError);

    try {
      const response = await page.goto(baseUrl + routePath, {
        waitUntil: "domcontentloaded",
        timeout: 30000
      });
      await page.waitForLoadState("networkidle", { timeout: 5000 }).catch(() => {});

      const pageState = await page.evaluate(() => ({
        textLength: document.body?.innerText?.trim().length || 0,
        horizontalOverflow: document.documentElement.scrollWidth > window.innerWidth + 1
      }));

      if (response && response.status() >= 400) {
        failures.push({ route: routePath, viewport: viewport.name, type: "http", detail: "HTTP " + response.status() });
      }
      if (pageState.textLength === 0) {
        failures.push({ route: routePath, viewport: viewport.name, type: "empty-page", detail: "No visible page text" });
      }
      if (routePath === "/exchanges/507f1f77bcf86cd799439013") {
        const detailHeading = await page.getByRole("heading", { name: "Exchange with A11y Test Partner" }).count();
        const conversationHref = await page.getByRole("link", { name: /Open Conversation/ }).getAttribute("href");
        if (detailHeading !== 1 || conversationHref !== "/messages?partner=507f1f77bcf86cd799439014") {
          failures.push({ route: routePath, viewport: viewport.name, type: "exchange-conversation-link", detail: "Exchange details must open a conversation with the other participant" });
        }
      }

      if (routePath === "/exchanges?status=ACTIVE" || routePath === "/screens/active-exchange") {
        const activeVisible = await page.getByRole("heading", { name: "With A11y Test Partner" }).count();
        const completedHidden = await page.getByRole("heading", { name: "With Completed Exchange Partner" }).count();
        if (activeVisible !== 1 || completedHidden !== 0 || !page.url().includes("status=ACTIVE")) {
          failures.push({ route: routePath, viewport: viewport.name, type: "active-exchange-view", detail: "Active exchange deep link did not isolate accepted/scheduled exchanges" });
        }
      }

      if (routePath === "/exchanges?status=COMPLETED" || routePath === "/screens/exchange-history" || routePath === "/screens/exchange-rating") {
        const completedVisible = await page.getByRole("heading", { name: "With Completed Exchange Partner" }).count();
        const activeHidden = await page.getByRole("heading", { name: "With A11y Test Partner" }).count();
        if (completedVisible !== 1 || activeHidden !== 0 || !page.url().includes("status=COMPLETED")) {
          failures.push({ route: routePath, viewport: viewport.name, type: "completed-exchange-view", detail: "History/rating deep link did not isolate completed exchanges" });
        }
      }

      const legacyIdDestinations = {
        "/screens/request-details/507f1f77bcf86cd799439013": "/exchanges/507f1f77bcf86cd799439013",
        "/screens/active-exchange/507f1f77bcf86cd799439013": "/exchanges/507f1f77bcf86cd799439013",
        "/screens/exchange-rating/507f1f77bcf86cd799439025": "/exchanges/507f1f77bcf86cd799439025?review=1",
        "/screens/public-profile/507f1f77bcf86cd799439014": "/profile/507f1f77bcf86cd799439014",
        "/screens/chat-details/507f1f77bcf86cd799439015": "/messages/507f1f77bcf86cd799439015",
        "/screens/workshop-details/507f1f77bcf86cd799439016": "/workshops/workshop-details?post=507f1f77bcf86cd799439016",
        "/screens/post-details/507f1f77bcf86cd799439029": "/community/posts/507f1f77bcf86cd799439029",
        "/screens/match-details/507f1f77bcf86cd799439033": "/matches/507f1f77bcf86cd799439033"
      };
      const expectedLegacyDestination = legacyIdDestinations[routePath];
      if (expectedLegacyDestination && !page.url().includes(expectedLegacyDestination)) {
        failures.push({ route: routePath, viewport: viewport.name, type: "legacy-resource-id", detail: "Legacy deep link did not preserve its resource ID: " + page.url() });
      }

      if (routePath === "/screens/exchange-rating/507f1f77bcf86cd799439025") {
        await page.getByRole("dialog").waitFor({ state: "visible", timeout: 5000 }).catch(() => {});
        const reviewDialog = page.getByRole("dialog");
        const reviewHeading = await reviewDialog.getByRole("heading", { name: "Review Completed Exchange Partner" }).count();
        if (await reviewDialog.count() !== 1 || reviewHeading !== 1) {
          failures.push({ route: routePath, viewport: viewport.name, type: "exchange-rating-deep-link", detail: "Completed exchange rating deep link did not open the review dialog" });
        }
      }

      if (routePath === "/matches") {
        await page.getByRole("link", { name: "Match details" }).waitFor({ state: "visible", timeout: 5000 }).catch(() => {});
        const detailsLinkCount = await page.getByRole("link", { name: "Match details" }).count();
        if (detailsLinkCount !== 1) {
          failures.push({ route: routePath, viewport: viewport.name, type: "match-list-detail-link", detail: "Match list did not expose the member detail link" });
        }
      }
      if (routePath === "/matches/507f1f77bcf86cd799439033" || routePath === "/screens/match-details/507f1f77bcf86cd799439033") {
        await page.getByRole("heading", { name: "Match Detail Member" }).waitFor({ state: "visible", timeout: 5000 }).catch(() => {});
        const memberHeading = await page.getByRole("heading", { name: "Match Detail Member" }).count();
        const score = await page.getByText("92%", { exact: true }).count();
        const teachHeading = await page.getByRole("heading", { name: "They can teach you" }).count();
        if (memberHeading !== 1 || score !== 1 || teachHeading !== 1) {
          failures.push({ route: routePath, viewport: viewport.name, type: "match-details-content", detail: "Match profile, compatibility score, or skill details were not rendered" });
        }
        await page.getByRole("button", { name: "Propose exchange" }).waitFor({ state: "visible", timeout: 5000 }).catch(() => {});
        await page.getByRole("button", { name: "Propose exchange" }).click();
        const offeredSkill = await page.getByLabel("Skill you will teach").count();
        const wantedSkill = await page.getByLabel("Skill you want to learn").count();
        if (offeredSkill !== 1 || wantedSkill !== 1) {
          failures.push({ route: routePath, viewport: viewport.name, type: "match-proposal-form", detail: "Match proposal form did not expose both skill selections" });
        }
      }

      if (routePath === "/community/posts/507f1f77bcf86cd799439029" || routePath === "/screens/post-details/507f1f77bcf86cd799439029") {
        const postHeading = await page.getByRole("heading", { name: "A11y Test Post" }).count();
        const authorLink = await page.getByRole("link", { name: "A11y Test Member" }).count();
        const likeButton = await page.getByRole("button", { name: "Like 2" }).count();
        if (postHeading !== 1 || authorLink !== 1 || likeButton !== 1) {
          failures.push({ route: routePath, viewport: viewport.name, type: "community-post-detail", detail: "Post detail content or like action was not rendered" });
        }
      }

      if (routePath === "/screens/workshop-details" && !page.url().endsWith("/workshops/workshops")) {
        failures.push({ route: routePath, viewport: viewport.name, type: "workshop-list-fallback", detail: "Workshop details without an ID should return to the workshop list" });
      }

      if (routePath === "/exchanges/calendar" || routePath === "/screens/calendar" || routePath === "/screens/schedule") {
        const calendarHeading = await page.getByRole("heading", { name: "Exchange Calendar" }).count();
        const previousMonthControl = await page.getByRole("button", { name: "Previous month" }).count();
        if (calendarHeading !== 1 || previousMonthControl !== 1) {
          failures.push({ route: routePath, viewport: viewport.name, type: "calendar-page", detail: "Expected a dedicated calendar heading and month navigation controls" });
        } else {
          const sessionCard = await page.getByRole("heading", { name: "Browser test session" }).count();
          if (sessionCard !== 1) {
            failures.push({ route: routePath, viewport: viewport.name, type: "calendar-data", detail: "Calendar did not render the session returned by the exchange API" });
          }
          const monthHeading = page.locator("#calendar-month-title");
          const beforeMonth = (await monthHeading.textContent())?.trim();
          await page.getByRole("button", { name: "Next month" }).click();
          const afterMonth = (await monthHeading.textContent())?.trim();
          if (!beforeMonth || !afterMonth || beforeMonth === afterMonth) {
            failures.push({ route: routePath, viewport: viewport.name, type: "calendar-interaction", detail: "Next month control did not change the visible month" });
          }
          await page.getByRole("button", { name: "Previous month" }).click();
        }
        if (routePath.startsWith("/screens/") && !page.url().endsWith("/exchanges/calendar")) {
          failures.push({ route: routePath, viewport: viewport.name, type: "legacy-calendar-destination", detail: "Legacy schedule route did not resolve to the functional exchange calendar" });
        }
      }
      if (routePath === "/exchanges") {
        await page.getByRole("button", { name: /Incoming requests/ }).click();
        await page.getByRole("heading", { name: "With Incoming Requester" }).waitFor({ state: "visible", timeout: 5000 }).catch(() => {});
        const incomingVisible = await page.getByRole("heading", { name: "With Incoming Requester" }).count();
        const sentHidden = await page.getByRole("heading", { name: "With Sent Request Recipient" }).count();
        if (incomingVisible !== 1 || sentHidden !== 0 || !page.url().includes("view=incoming")) {
          failures.push({ route: routePath, viewport: viewport.name, type: "incoming-request-filter", detail: "Incoming view did not isolate requests addressed to the signed-in member" });
        }

        await page.getByRole("button", { name: /Sent requests/ }).click();
        await page.getByRole("heading", { name: "With Sent Request Recipient" }).waitFor({ state: "visible", timeout: 5000 }).catch(() => {});
        const sentVisible = await page.getByRole("heading", { name: "With Sent Request Recipient" }).count();
        const incomingHidden = await page.getByRole("heading", { name: "With Incoming Requester" }).count();
        if (sentVisible !== 1 || incomingHidden !== 0 || !page.url().includes("view=sent")) {
          failures.push({ route: routePath, viewport: viewport.name, type: "sent-request-filter", detail: "Sent view did not isolate requests created by the signed-in member" });
        }

        await page.getByRole("button", { name: "All exchanges" }).click();
        const allRequestsVisible =
          await page.getByRole("heading", { name: "With Incoming Requester" }).count() === 1 &&
          await page.getByRole("heading", { name: "With Sent Request Recipient" }).count() === 1;
        if (!allRequestsVisible) {
          failures.push({ route: routePath, viewport: viewport.name, type: "all-exchanges-filter", detail: "All exchanges view did not restore both request directions" });
        }
      }

      if (routePath === "/screens/incoming-requests" || routePath === "/exchanges?view=incoming") {
        const incomingVisible = await page.getByRole("heading", { name: "With Incoming Requester" }).count();
        const sentHidden = await page.getByRole("heading", { name: "With Sent Request Recipient" }).count();
        if (incomingVisible !== 1 || sentHidden !== 0 || !page.url().includes("view=incoming")) {
          failures.push({ route: routePath, viewport: viewport.name, type: "incoming-route", detail: "Incoming request deep link did not open its filtered inbox" });
        }
      }

      if (routePath === "/screens/sent-requests" || routePath === "/exchanges?view=sent") {
        const sentVisible = await page.getByRole("heading", { name: "With Sent Request Recipient" }).count();
        const incomingHidden = await page.getByRole("heading", { name: "With Incoming Requester" }).count();
        if (sentVisible !== 1 || incomingHidden !== 0 || !page.url().includes("view=sent")) {
          failures.push({ route: routePath, viewport: viewport.name, type: "sent-route", detail: "Sent request deep link did not open its filtered inbox" });
        }
      }

      if (routePath === "/register") {
        const fields = [
          ["Full / Display Name", "register-display-name"],
          ["Email address", "register-email"],
          ["Mobile number", "register-phone"],
          ["Password", "register-password"]
        ];
        for (const [label, id] of fields) {
          if (await page.getByLabel(label).count() !== 1) {
            failures.push({ route: routePath, viewport: viewport.name, type: "form-label", detail: label + " must be associated with its input" });
          }
        }
        await page.getByLabel("Full / Display Name").focus();
        for (const expectedId of ["register-email", "register-phone", "register-password"]) {
          await page.keyboard.press("Tab");
          const activeId = await page.evaluate(() => document.activeElement?.id || "");
          if (activeId !== expectedId) {
            failures.push({ route: routePath, viewport: viewport.name, type: "keyboard-order", detail: "Expected " + expectedId + " after Tab, received " + (activeId || "no identified control") });
            break;
          }
        }
      }

      if (routePath === "/forgot-password") {
        if (await page.getByLabel("Email address").count() !== 1) {
          failures.push({ route: routePath, viewport: viewport.name, type: "form-label", detail: "Email address must be associated with its input" });
        } else {
          await page.getByLabel("Email address").focus();
          await page.keyboard.press("Tab");
          const submitFocused = await page.getByRole("button", { name: "Send Reset Link" }).evaluate((element) => element === document.activeElement);
          if (!submitFocused) failures.push({ route: routePath, viewport: viewport.name, type: "keyboard-order", detail: "Tab from email should focus Send Reset Link" });
        }
      }

      if (routePath === "/reset-password?token=invalid") {
        const tokenField = page.getByLabel("Reset Token");
        const passwordField = page.getByLabel("New Password");
        if (await tokenField.count() !== 1 || await passwordField.count() !== 1) {
          failures.push({ route: routePath, viewport: viewport.name, type: "form-label", detail: "Reset token and new password labels must be associated with their inputs" });
        } else {
          await tokenField.focus();
          await page.keyboard.press("Tab");
          const passwordFocused = await passwordField.evaluate((element) => element === document.activeElement);
          if (!passwordFocused) failures.push({ route: routePath, viewport: viewport.name, type: "keyboard-order", detail: "Tab from reset token should focus New Password" });
        }
      }

      if (routePath === "/screens/notification-settings" || routePath === "/notifications?view=settings") {
        const destination = new URL(page.url());
        const headingCount = await page.getByRole("heading", { name: "Notification preferences" }).count();
        const requestsToggle = page.getByRole("checkbox", { name: /Requests/ });
        const saveButton = page.getByRole("button", { name: "Save preferences" });
        if (destination.pathname !== "/notifications" || destination.searchParams.get("view") !== "settings" || headingCount !== 1 || await requestsToggle.count() !== 1 || await saveButton.count() !== 1) {
          failures.push({ route: routePath, viewport: viewport.name, type: "notification-settings-destination", detail: "Legacy notification settings route must open the real preferences view" });
        } else {
          await requestsToggle.uncheck();
          await saveButton.click();
          await page.getByText("Preferences saved on this browser.").waitFor({ state: "visible", timeout: 3000 }).catch(() => {});
          await page.reload({ waitUntil: "domcontentloaded" });
          await page.getByRole("heading", { name: "Notification preferences" }).waitFor({ state: "visible", timeout: 5000 }).catch(() => {});
          await page.waitForFunction(() => {
            const checkbox = document.getElementById("notification-preference-requests");
            return checkbox instanceof HTMLInputElement && checkbox.checked === false;
          }, null, { timeout: 5000 }).catch(() => {});
          const persistedRequestsToggle = page.getByRole("checkbox", { name: /Requests/ });
          if (await persistedRequestsToggle.isChecked()) {
            failures.push({ route: routePath, viewport: viewport.name, type: "notification-preferences-persistence", detail: "Saved notification preferences should persist for the signed-in account in this browser" });
          }
        }
      }

      if (routePath === "/screens/activity" || routePath === "/activity") {
        const destination = new URL(page.url());
        const headingCount = await page.getByRole("heading", { name: "Notifications" }).count();
        if (destination.pathname !== "/notifications" || headingCount !== 1) {
          failures.push({ route: routePath, viewport: viewport.name, type: "activity-destination", detail: "Legacy activity screen must open the notifications history" });
        }
      }

      if (routePath === "/screens/create-post") {
        const dialog = page.getByRole("dialog");
        await dialog.waitFor({ state: "visible", timeout: 5000 }).catch(() => {});
        await page.waitForFunction(() => location.pathname === "/community" && location.search === "", null, { timeout: 5000 }).catch(() => {});
        const destination = new URL(page.url());
        const headingCount = await dialog.getByRole("heading", { name: "Create Community Post" }).count();
        const titleField = page.getByLabel("Title");
        const contentField = page.getByLabel("Content");
        const tagsField = page.getByLabel("Tags (comma separated)");
        if (destination.pathname !== "/community" || destination.search !== "" || await dialog.count() !== 1 || headingCount !== 1 || await titleField.count() !== 1 || await contentField.count() !== 1 || await tagsField.count() !== 1) {
          failures.push({ route: routePath, viewport: viewport.name, type: "create-post-intent", detail: "Legacy create-post route must open the labelled community post dialog" });
        } else {
          await titleField.focus();
          await page.keyboard.press("Tab");
          const contentFocused = await contentField.evaluate((element) => element === document.activeElement);
          if (!contentFocused) failures.push({ route: routePath, viewport: viewport.name, type: "create-post-keyboard-order", detail: "Tab from Title should focus Content" });
          await page.keyboard.press("Escape");
          await dialog.waitFor({ state: "detached", timeout: 3000 }).catch(() => {});
          const triggerFocused = await page.getByRole("button", { name: "Share a Post" }).evaluate((element) => element === document.activeElement);
          if (!triggerFocused) failures.push({ route: routePath, viewport: viewport.name, type: "create-post-focus-restore", detail: "Closing the create-post dialog should restore focus to Share a Post" });
          await page.getByRole("button", { name: "Share a Post" }).click();
          await page.getByRole("dialog").waitFor({ state: "visible", timeout: 3000 }).catch(() => {});
        }
      }

      if (routePath === "/screens/learning-goals" || routePath === "/screens/teaching-skills") {
        const expectedType = routePath === "/screens/learning-goals" ? "wanted" : "offered";
        const expectedButton = expectedType === "wanted" ? "Learning goals" : "Skills I teach";
        const expectedHeading = expectedType === "wanted" ? /Skills You Want to Learn/ : /Skills You Teach/;
        const hiddenHeading = expectedType === "wanted" ? /Skills You Teach/ : /Skills You Want to Learn/;
        const destination = new URL(page.url());
        await page.getByRole("heading", { name: expectedHeading }).waitFor({ state: "visible", timeout: 5000 }).catch(() => {});
        await page.waitForFunction((label) => {
          const button = Array.from(document.querySelectorAll("button")).find((item) => item.textContent?.trim() === label);
          return button?.getAttribute("aria-pressed") === "true";
        }, expectedButton, { timeout: 5000 }).catch(() => {});
        const selected = await page.getByRole("button", { name: expectedButton, exact: true }).getAttribute("aria-pressed");
        if (destination.pathname !== "/skills" || destination.searchParams.get("type") !== expectedType || selected !== "true" || await page.getByRole("heading", { name: hiddenHeading }).count() !== 0) {
          failures.push({ route: routePath, viewport: viewport.name, type: "legacy-skill-intent", detail: "Legacy skill route must open its matching filtered skill view" });
        }
      }

      if (routePath === "/screens/add-skill") {
        const destination = new URL(page.url());
        const dialog = page.getByRole("dialog");
        await dialog.waitFor({ state: "visible", timeout: 5000 }).catch(() => {});
        const headingCount = await dialog.getByRole("heading", { name: "Add Skill You Teach" }).count();
        if (destination.pathname !== "/skills" || destination.searchParams.get("action") !== "add" || destination.searchParams.get("type") !== "offered" || await dialog.count() !== 1 || headingCount !== 1) {
          failures.push({ route: routePath, viewport: viewport.name, type: "legacy-add-skill-intent", detail: "Legacy add-skill route must open the offered-skill dialog" });
        }
      }

      if (routePath === "/skills") {
        const removeOffered = page.getByRole("button", { name: "Remove TypeScript from skills you teach" });
        const removeWanted = page.getByRole("button", { name: "Remove Python from learning goals" });
        if (await removeOffered.count() !== 1 || await removeWanted.count() !== 1) {
          failures.push({ route: routePath, viewport: viewport.name, type: "icon-button-name", detail: "Skill removal buttons must have descriptive accessible names" });
        }
        await page.getByRole("button", { name: "Add Learning Goal" }).click();
        const skillName = page.getByLabel("Skill Name");
        const skillCategory = page.getByLabel("Category");
        const proficiency = page.getByLabel("Proficiency");
        const description = page.getByLabel("Description / Focus Areas");
        if (await skillName.count() !== 1 || await skillCategory.count() !== 1 || await proficiency.count() !== 1 || await description.count() !== 1) {
          failures.push({ route: routePath, viewport: viewport.name, type: "modal-form-labels", detail: "Skill modal controls must have associated labels" });
        } else {
          await skillName.focus();
          await page.keyboard.press("Tab");
          const categoryFocused = await skillCategory.evaluate((element) => element === document.activeElement);
          if (!categoryFocused) failures.push({ route: routePath, viewport: viewport.name, type: "keyboard-order", detail: "Tab from Skill Name should focus Category" });

          await skillName.focus();
          await page.keyboard.press("Shift+Tab");
          const saveFocused = await page.getByRole("button", { name: "Save Skill" }).evaluate((element) => element === document.activeElement);
          if (!saveFocused) failures.push({ route: routePath, viewport: viewport.name, type: "dialog-focus-trap", detail: "Shift+Tab from the first field should wrap to Save Skill" });

          await page.keyboard.press("Escape");
          await page.getByRole("dialog").waitFor({ state: "detached", timeout: 3000 }).catch(() => {});
          const openerFocused = await page.getByRole("button", { name: "Add Learning Goal" }).evaluate((element) => element === document.activeElement);
          if (!openerFocused) failures.push({ route: routePath, viewport: viewport.name, type: "dialog-focus-restore", detail: "Closing the skill dialog should restore focus to Add Learning Goal" });
        }
      }

      if (pageState.horizontalOverflow) {
        failures.push({ route: routePath, viewport: viewport.name, type: "responsive-overflow", detail: "Document exceeds viewport width" });
      }
      if (pageErrors.length) {
        failures.push({ route: routePath, viewport: viewport.name, type: "runtime", detail: pageErrors.slice(0, 3) });
      }

      await page.addStyleTag({
        content: "*, *::before, *::after { transition-duration: 0s !important; animation-duration: 0s !important; }"
      });
      await page.waitForTimeout(200);

      const audit = await new AxeBuilder({ page })
        .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"])
        .analyze();
      const blockingViolations = audit.violations.filter(
        (violation) => violation.impact === "critical" || violation.impact === "serious"
      );

      for (const violation of blockingViolations) {
        failures.push({
          route: routePath,
          viewport: viewport.name,
          type: "accessibility",
          id: violation.id,
          impact: violation.impact,
          detail: violation.help,
          nodes: violation.nodes.slice(0, 3).map((node) => ({
            target: node.target,
            html: node.html.slice(0, 240),
            failureSummary: node.failureSummary
          }))
        });
      }

      console.log(
        "AUDIT " + viewport.name + " " + routePath +
        " http=" + (response ? response.status() : "n/a") +
        " axe=" + audit.violations.length +
        " blocking=" + blockingViolations.length
      );
    } catch (error) {
      failures.push({
        route: routePath,
        viewport: viewport.name,
        type: "navigation-or-audit",
        detail: error instanceof Error ? error.message : String(error)
      });
    } finally {
      page.off("pageerror", onPageError);
    }
  }

  await context.close();
}

// Verify the client-side access gates independently of the authenticated page audit.
const guestContext = await browser.newContext({ viewport: { width: 375, height: 812 } });
const guestPage = await guestContext.newPage();
await guestPage.route("**/api/v1/**", async (route) => {
  const path = new URL(route.request().url()).pathname;
  if (path.endsWith("/auth/me")) {
    await route.fulfill(failure(401, "UNAUTHORIZED", "Sign in required"));
  } else {
    await route.fulfill(success([]));
  }
});
await guestPage.goto(baseUrl + "/safety", { waitUntil: "domcontentloaded" });
const guestHeading = await guestPage.locator("h1").first().textContent().catch(() => "");
if (!guestHeading?.toLowerCase().includes("sign in")) {
  failures.push({ route: "/safety", viewport: "guest", type: "auth-gate", detail: guestHeading || "No gate heading" });
}
await guestPage.goto(baseUrl + "/screens/create-post", { waitUntil: "domcontentloaded" });
if (new URL(guestPage.url()).pathname !== "/community") {
  await guestPage.waitForURL((url) => url.pathname === "/community", { timeout: 10000, waitUntil: "commit" });
}
const signInDialog = guestPage.getByRole("dialog");
await signInDialog.waitFor({ state: "visible", timeout: 5000 }).catch(() => {});
const signInHeading = await signInDialog.getByRole("heading", { name: "Sign in to create a post" }).count();
if (await signInDialog.count() !== 1 || signInHeading !== 1 || await signInDialog.getByRole("link", { name: "Sign in" }).count() !== 1) {
  failures.push({ route: "/screens/create-post", viewport: "guest", type: "create-post-auth-gate", detail: "Guests should be prompted to sign in before creating a post" });
}
const guestDialogAudit = await new AxeBuilder({ page: guestPage })
  .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"])
  .analyze();
for (const violation of guestDialogAudit.violations.filter((item) => item.impact === "critical" || item.impact === "serious")) {
  failures.push({ route: "/screens/create-post", viewport: "guest", type: "accessibility", id: violation.id, impact: violation.impact, detail: violation.help });
}
await guestContext.close();

const incompleteContext = await browser.newContext({ viewport: { width: 375, height: 812 } });
const incompletePage = await incompleteContext.newPage();
await incompletePage.route("**/api/v1/**", async (route) => {
  const path = new URL(route.request().url()).pathname;
  if (path.endsWith("/auth/me")) {
    await route.fulfill(success({ user: member({ isEmailVerified: false, onboardingCompleted: false }) }));
  } else {
    await route.fulfill(success([]));
  }
});
await incompletePage.goto(baseUrl + "/dashboard", { waitUntil: "domcontentloaded" });
const onboardingGate = await incompletePage.locator("h1").first().textContent().catch(() => "");
if (!onboardingGate?.toLowerCase().includes("complete your learning profile")) {
  failures.push({ route: "/dashboard", viewport: "unverified-incomplete", type: "onboarding-gate", detail: onboardingGate || "No gate heading" });
}
await incompletePage.goto(baseUrl + "/onboarding", { waitUntil: "domcontentloaded" });
const onboardingHeading = await incompletePage.locator("h1").first().textContent().catch(() => "");
if (!onboardingHeading || onboardingHeading.toLowerCase().includes("complete your learning profile")) {
  failures.push({ route: "/onboarding", viewport: "unverified-incomplete", type: "onboarding-access", detail: onboardingHeading || "Onboarding did not render" });
}
await incompleteContext.close();

const unverifiedContext = await browser.newContext({ viewport: { width: 375, height: 812 } });
const unverifiedPage = await unverifiedContext.newPage();
await unverifiedPage.route("**/api/v1/**", async (route) => {
  const path = new URL(route.request().url()).pathname;
  if (path.endsWith("/auth/me")) {
    await route.fulfill(success({ user: member({ isEmailVerified: false, onboardingCompleted: true }) }));
  } else {
    await route.fulfill(success([]));
  }
});
await unverifiedPage.goto(baseUrl + "/dashboard", { waitUntil: "domcontentloaded" });
const verificationGate = await unverifiedPage.locator("h1").first().textContent().catch(() => "");
if (!verificationGate?.toLowerCase().includes("verify your email")) {
  failures.push({ route: "/dashboard", viewport: "unverified-complete", type: "verification-gate", detail: verificationGate || "No gate heading" });
}
await unverifiedPage.goto(baseUrl + "/screens/create-post", { waitUntil: "domcontentloaded" });
if (new URL(unverifiedPage.url()).pathname !== "/community") {
  await unverifiedPage.waitForURL((url) => url.pathname === "/community", { timeout: 10000, waitUntil: "commit" });
}
const createPostVerificationDialog = unverifiedPage.getByRole("dialog");
await createPostVerificationDialog.waitFor({ state: "visible", timeout: 5000 }).catch(() => {});
const createPostVerificationHeading = await createPostVerificationDialog.getByRole("heading", { name: "Verify your email to create a post" }).count();
if (await createPostVerificationDialog.count() !== 1 || createPostVerificationHeading !== 1 || await createPostVerificationDialog.getByRole("link", { name: "Verify email" }).count() !== 1) {
  failures.push({ route: "/screens/create-post", viewport: "unverified-complete", type: "create-post-verification-gate", detail: "Unverified members must be prompted to verify before posting" });
}
const verificationDialogAudit = await new AxeBuilder({ page: unverifiedPage })
  .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"])
  .analyze();
for (const violation of verificationDialogAudit.violations.filter((item) => item.impact === "critical" || item.impact === "serious")) {
  failures.push({ route: "/screens/create-post", viewport: "unverified-complete", type: "accessibility", id: violation.id, impact: violation.impact, detail: violation.help });
}
await unverifiedContext.close();

await browser.close();

if (failures.length) {
  console.error("Browser accessibility smoke failures:");
  for (const item of failures) console.error(JSON.stringify(item));
  process.exitCode = 1;
} else {
  console.log("All route, responsive overflow, runtime, access-gate, and serious/critical axe checks passed.");
}
