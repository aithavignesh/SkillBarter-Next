import assert from "node:assert/strict";
import fs from "node:fs";
import http from "node:http";
import path from "node:path";
import { chromium } from "playwright";

const BASE_URL = (process.env.BASE_URL || "http://127.0.0.1:3000").replace(/\/+$/, "");
const SCREENSHOT_DIR = process.env.SCREENSHOT_DIR || "";
const CHROMIUM_EXECUTABLE_PATH = process.env.CHROMIUM_EXECUTABLE_PATH || undefined;

const AUTH_MOCK_USER = {
  id: "507f1f77bcf86cd799439011",
  email: "admin@example.com",
  displayName: "SkillBarter QA Admin",
  role: "admin",
  isEmailVerified: true,
  onboardingCompleted: true,
  reputationScore: 4.9,
  completedExchangesCount: 12,
  preferredSessionFormat: "video",
  bio: "Automated QA verification profile",
  location: "Remote",
  offeredSkills: [],
  wantedSkills: [],
  createdAt: "2026-01-01T00:00:00.000Z",
};

async function installMockApi(page, signedIn = true) {
  await page.route("**/api/v1/**", async (route) => {
    const pathname = new URL(route.request().url()).pathname;
    if (pathname.endsWith("/auth/me")) {
      if (!signedIn) {
        await route.fulfill({
          status: 401,
          contentType: "application/json",
          body: JSON.stringify({
            success: false,
            error: { code: "UNAUTHORIZED", message: "Sign in required" },
          }),
        });
        return;
      }
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({ success: true, data: { user: AUTH_MOCK_USER } }),
      });
      return;
    }
    if (pathname.endsWith("/notifications/unread-count")) {
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({ success: true, data: { unreadCount: 2 } }),
      });
      return;
    }
    if (pathname.endsWith("/admin/stats")) {
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({
          success: true,
          data: {
            stats: {
              totalUsers: 48,
              totalExchanges: 34,
              completedExchanges: 19,
              activeSessions: 6,
              totalSkills: 72,
              pendingReports: 1,
            },
          },
        }),
      });
      return;
    }
    if (
      pathname.startsWith("/api/v1/admin/users") ||
      pathname.startsWith("/api/v1/admin/reports") ||
      pathname.startsWith("/api/v1/admin/audit-logs")
    ) {
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({
          success: true,
          data: [],
          meta: { page: 1, limit: 20, total: 0, totalPages: 0 },
        }),
      });
      return;
    }
    if (pathname.endsWith("/messages/conversations")) {
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({ success: true, data: { conversations: [] } }),
      });
      return;
    }
    if (pathname.endsWith("/community/connections")) {
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({ success: true, data: { connections: [] } }),
      });
      return;
    }
    if (pathname.endsWith("/safety/blocked")) {
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({ success: true, data: { blockedUsers: [] } }),
      });
      return;
    }
    if (pathname.endsWith("/skills/user")) {
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({ success: true, data: { skills: [] } }),
      });
      return;
    }
    if (pathname.endsWith("/exchanges")) {
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({ success: true, data: { exchanges: [] } }),
      });
      return;
    }
    if (pathname.endsWith("/users/507f1f77bcf86cd799439011")) {
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({ success: true, data: { profile: AUTH_MOCK_USER } }),
      });
      return;
    }
    if (pathname.endsWith("/reviews/user/507f1f77bcf86cd799439011")) {
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({ success: true, data: { reviews: [] } }),
      });
      return;
    }
    await route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify({ success: true, data: [] }),
    });
  });
}

async function maybeSaveScreenshot(page, fileName) {
  if (!SCREENSHOT_DIR) return;
  fs.mkdirSync(SCREENSHOT_DIR, { recursive: true });
  await page.screenshot({
    path: path.join(SCREENSHOT_DIR, fileName),
    fullPage: false,
    animations: "disabled",
    timeout: 15000,
  });
}

const browser = await chromium.launch({
  headless: true,
  args: ["--disable-gpu"],
  ...(CHROMIUM_EXECUTABLE_PATH ? { executablePath: CHROMIUM_EXECUTABLE_PATH } : {}),
});

try {
  // 1. Manifest, icons, and service worker headers
  {
    const manifestRes = await fetch(`${BASE_URL}/manifest.webmanifest`);
    assert.equal(manifestRes.status, 200);
    const manifestJson = await manifestRes.json();
    assert.equal(manifestJson.name, "SkillBarter");
    assert.equal(manifestJson.display, "standalone");

    for (const iconPath of [
      "/icons/icon-192x192.png",
      "/icons/icon-512x512.png",
      "/icons/icon-maskable-192x192.png",
      "/icons/icon-maskable-512x512.png",
      "/apple-touch-icon.png",
      "/favicon.svg",
    ]) {
      const res = await fetch(`${BASE_URL}${iconPath}`);
      assert.equal(res.status, 200, `Icon failed: ${iconPath}`);
    }

    const swRes = await fetch(`${BASE_URL}/sw.js`);
    assert.equal(swRes.status, 200);
    assert.equal(swRes.headers.get("service-worker-allowed"), "/");
    console.log("PASS: Manifest, icons, apple-touch-icon, and sw.js headers verified.");
  }

  // 2. Public homepage, migrated UI, auth-route hiding, and guest desktop Install App visibility
  {
    const ctx = await browser.newContext({ viewport: { width: 1280, height: 800 } });
    const page = await ctx.newPage();
    await installMockApi(page, false);

    await page.goto(`${BASE_URL}/`, { waitUntil: "networkidle" });
    await page.getByRole("heading", { name: /Teach what you know/i }).waitFor({ state: "visible" });
    await page.locator("nav.spotlight-nav").waitFor({ state: "visible" });
    await page.locator("footer.footer-cinematic").waitFor({ state: "visible" });

    // Install App MUST be visible on Public Home Page before login
    const homeInstallBtn = page.getByRole("button", { name: "Install App" });
    await homeInstallBtn.waitFor({ state: "visible" });
    assert.equal(await homeInstallBtn.count(), 1, "Public Home Page must show single Install App button");

    await maybeSaveScreenshot(page, "01-homepage-desktop.png");

    // Clicking Install App on desktop without native beforeinstallprompt shows honest browser guide
    await homeInstallBtn.click();
    const guideDialog = page.getByRole("dialog", { name: "Install SkillBarter App" });
    await guideDialog.waitFor({ state: "visible" });
    await page.getByRole("button", { name: "Close install instructions" }).click({ force: true });

    // Dark mode toggle & migrated interactive FAQ accordion
    await page.getByRole("button", { name: "Switch to dark mode" }).click();
    assert.equal(
      await page.evaluate(() => document.documentElement.classList.contains("dark")),
      true,
    );
    await page.getByRole("button", { name: "Switch to light mode" }).click();

    // Auth routes MUST show migrated UI AND MUST NOT show Install App
    for (const authRoute of [
      "/login",
      "/register",
      "/forgot-password",
      "/reset-password?token=test",
      "/verify-email",
    ]) {
      await page.goto(`${BASE_URL}${authRoute}`, { waitUntil: "domcontentloaded" });
      await page.waitForTimeout(150);
      const installCount = await page.getByRole("button", { name: "Install App" }).count();
      assert.equal(installCount, 0, `Install App must be hidden on ${authRoute}`);
    }

    await page.goto(`${BASE_URL}/login`, { waitUntil: "domcontentloaded" });
    await page.getByText("Welcome back to your learning network.").waitFor({ state: "visible" });

    await page.goto(`${BASE_URL}/register`, { waitUntil: "domcontentloaded" });
    await page.getByText("Create your SkillBarter learning profile.").waitFor({ state: "visible" });

    console.log("PASS: Public homepage, migrated UI, auth-route Install App exclusion verified.");
    await ctx.close();
  }

  // 3. Authenticated pages UI migration + Install App button visibility across Desktop and Mobile
  {
    const ctx = await browser.newContext({ viewport: { width: 1280, height: 800 } });
    const page = await ctx.newPage();
    await installMockApi(page, true);

    const requiredAuthRoutes = [
      ["/dashboard", /Hello, SkillBarter QA Admin!/i, "02-dashboard-desktop.png"],
      ["/discover", /Discover/i, null],
      ["/exchanges", /Exchanges/i, null],
      ["/messages", /Messages/i, null],
      ["/community", /Community/i, null],
      ["/admin", /Platform Governance & Moderation/i, "03-admin-desktop.png"],
      ["/profile/507f1f77bcf86cd799439011", /SkillBarter QA Admin/i, null],
      ["/settings", /Settings/i, null],
    ];

    for (const [routePath, headingPattern, screenshotName] of requiredAuthRoutes) {
      await page.goto(`${BASE_URL}${routePath}`, { waitUntil: "domcontentloaded" });
      await page.getByRole("heading", { name: headingPattern }).first().waitFor({ state: "visible", timeout: 10000 });
      const installBtn = page.getByRole("banner").getByRole("button", { name: "Install App" });
      await installBtn.waitFor({ state: "visible", timeout: 5000 });
      assert.equal(await installBtn.count(), 1, `Expected Navbar Install App button on ${routePath}`);
      if (screenshotName) {
        await maybeSaveScreenshot(page, screenshotName);
      }
    }

    // Also verify mobile (375x812) zero horizontal overflow and visible Install App on / and /dashboard
    await page.setViewportSize({ width: 375, height: 812 });
    await page.goto(`${BASE_URL}/`, { waitUntil: "networkidle" });
    await page.locator("nav.spotlight-mobile").waitFor({ state: "visible" });
    await page.getByRole("button", { name: "Install App" }).waitFor({ state: "visible" });
    assert.equal(
      await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth),
      false,
      "Mobile / must have zero horizontal overflow",
    );
    await maybeSaveScreenshot(page, "04-homepage-mobile.png");

    await page.goto(`${BASE_URL}/dashboard`, { waitUntil: "domcontentloaded" });
    await page.getByRole("heading", { name: /Hello, SkillBarter QA Admin!/i }).waitFor({ state: "visible" });
    await page.getByRole("button", { name: "Install App" }).waitFor({ state: "visible" });
    assert.equal(
      await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth),
      false,
      "Mobile /dashboard must have zero horizontal overflow",
    );
    await maybeSaveScreenshot(page, "05-dashboard-mobile.png");

    console.log("PASS: Migrated UI & Install App visibility verified on all required authenticated routes (desktop & mobile).");
    await ctx.close();
  }

  // 4A. Android direct GitHub Release APK download
  {
    const ANDROID_APK_URL =
      "https://github.com/aithavignesh/SkillBarter-Next/releases/download/mobile-v1.0.0/application-3ae195db-aa51-4e36-8654-423972bed0eb.apk";
    const ctx = await browser.newContext({
      viewport: { width: 390, height: 844 },
      acceptDownloads: true,
      userAgent:
        "Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Mobile Safari/537.36",
    });
    const page = await ctx.newPage();
    await installMockApi(page, false);
    await page.addInitScript(() => {
      window.__promptCalled = false;
      window.__apkAnchor = null;
      const origClick = HTMLAnchorElement.prototype.click;
      HTMLAnchorElement.prototype.click = function (...args) {
        if (this.href && this.href.includes(".apk")) {
          window.__apkAnchor = {
            href: this.href,
            download: this.download,
            rel: this.rel,
          };
        }
        return origClick.apply(this, args);
      };
    });

    await page.goto(`${BASE_URL}/`, { waitUntil: "networkidle" });
    await page.evaluate(() => {
      const evt = new Event("beforeinstallprompt", { cancelable: true });
      Object.defineProperty(evt, "platforms", { value: ["web"] });
      Object.defineProperty(evt, "prompt", {
        value: async () => {
          window.__promptCalled = true;
        },
      });
      Object.defineProperty(evt, "userChoice", {
        value: Promise.resolve({ outcome: "accepted", platform: "web" }),
      });
      window.dispatchEvent(evt);
    });

    const installBtn = page.getByRole("button", { name: "Install App" }).first();
    await installBtn.waitFor({ state: "visible" });
    const [download] = await Promise.all([
      page.waitForEvent("download", { timeout: 20000 }),
      installBtn.click(),
    ]);

    assert.ok(
      download.url() === ANDROID_APK_URL ||
        download.url().includes("application-3ae195db-aa51-4e36-8654-423972bed0eb.apk"),
      `Unexpected download URL: ${download.url()}`,
    );
    await download.cancel().catch(() => {});

    const anchorInfo = await page.evaluate(() => ({
      promptCalled: window.__promptCalled,
      apkAnchor: window.__apkAnchor,
    }));
    assert.equal(anchorInfo.promptCalled, false, "Android click must download APK directly instead of PWA prompt");
    assert.equal(anchorInfo.apkAnchor?.href, ANDROID_APK_URL);
    assert.equal(anchorInfo.apkAnchor?.download, "SkillBarter-Android.apk");

    console.log("PASS: Android direct APK download (SkillBarter-Android.apk) verified.");
    await ctx.close();
  }

  // 4B. Desktop beforeinstallprompt PWA flow + post-install Installed state
  {
    const ctx = await browser.newContext({
      viewport: { width: 1280, height: 800 },
      userAgent:
        "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36",
    });
    const page = await ctx.newPage();
    await installMockApi(page, false);
    await page.addInitScript(() => {
      window.__promptCalled = false;
    });

    await page.goto(`${BASE_URL}/`, { waitUntil: "networkidle" });
    await page.evaluate(() => {
      const evt = new Event("beforeinstallprompt", { cancelable: true });
      Object.defineProperty(evt, "platforms", { value: ["web"] });
      Object.defineProperty(evt, "prompt", {
        value: async () => {
          window.__promptCalled = true;
        },
      });
      Object.defineProperty(evt, "userChoice", {
        value: Promise.resolve({ outcome: "accepted", platform: "web" }),
      });
      window.dispatchEvent(evt);
    });

    const installBtn = page.getByRole("button", { name: "Install App" }).first();
    await installBtn.waitFor({ state: "visible" });
    await installBtn.click();

    assert.equal(await page.evaluate(() => window.__promptCalled), true);
    await page.getByTestId("pwa-installed-badge").waitFor({ state: "visible" });
    assert.equal(await page.getByRole("button", { name: "Install App" }).count(), 0);
    await page.getByText(/SkillBarter has been installed!/i).waitFor({ state: "visible" });

    console.log("PASS: Desktop beforeinstallprompt PWA flow and Installed state verified.");
    await ctx.close();
  }

  // 5. iOS Safari Detection & Share -> Add to Home Screen modal
  {
    const ctx = await browser.newContext({
      viewport: { width: 390, height: 844 },
      userAgent:
        "Mozilla/5.0 (iPhone; CPU iPhone OS 17_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.5 Mobile/15E148 Safari/604.1",
    });
    const page = await ctx.newPage();
    await installMockApi(page, false);
    await page.goto(`${BASE_URL}/`, { waitUntil: "networkidle" });

    const installBtn = page.getByRole("button", { name: "Install App" }).first();
    await installBtn.waitFor({ state: "visible" });
    await installBtn.click();

    const iosDialog = page.getByRole("dialog", { name: "Install SkillBarter on iOS" });
    await iosDialog.waitFor({ state: "visible" });
    await iosDialog.getByText(/Add to Home Screen/i).waitFor();

    console.log("PASS: iOS Safari Share -> Add to Home Screen instructions verified.");
    await ctx.close();
  }

  // 6. Service Worker registration, cache security, offline fallback, and v1->v2 update
  if (BASE_URL.startsWith("http://127.0.0.1") || BASE_URL.startsWith("http://localhost")) {
    let serveV2 = false;
    const proxyServer = http.createServer(async (req, res) => {
      try {
        const targetUrl = `${BASE_URL}${req.url || "/"}`;
        const upstream = await fetch(targetUrl, {
          method: req.method,
          headers: { ...req.headers, host: new URL(BASE_URL).host },
        });
        const headers = {};
        upstream.headers.forEach((v, k) => {
          if (k.toLowerCase() !== "content-encoding" && k.toLowerCase() !== "content-length") {
            headers[k] = v;
          }
        });
        if (req.url === "/sw.js") {
          let body = await upstream.text();
          if (serveV2) {
            body = body.replace('CACHE_VERSION = "skillbarter-v1"', 'CACHE_VERSION = "skillbarter-v2"');
          }
          res.writeHead(upstream.status, headers);
          res.end(body);
          return;
        }
        const buf = Buffer.from(await upstream.arrayBuffer());
        res.writeHead(upstream.status, headers);
        res.end(buf);
      } catch (err) {
        res.writeHead(502);
        res.end(String(err));
      }
    });

    await new Promise((resolve) => proxyServer.listen(3001, "127.0.0.1", resolve));
    const PROXY_URL = "http://127.0.0.1:3001";

    const ctx = await browser.newContext({ viewport: { width: 1280, height: 800 } });
    const page = await ctx.newPage();

    try {
      await installMockApi(page, true);
      await page.goto(`${PROXY_URL}/`, { waitUntil: "networkidle" });

      const swStatus = await page.evaluate(async () => {
        const reg = await navigator.serviceWorker.ready;
        return { scope: reg.scope, activeState: reg.active?.state };
      });
      assert.equal(swStatus.scope, `${PROXY_URL}/`);
      assert.equal(swStatus.activeState, "activated");

      await page.evaluate(async () => {
        await fetch("/api/v1/auth/me", { headers: { Authorization: "Bearer secret-jwt-token" } });
      });

      const cachedUrls = await page.evaluate(async () => {
        const names = await caches.keys();
        const urls = [];
        for (const name of names) {
          const cache = await caches.open(name);
          const keys = await cache.keys();
          urls.push(...keys.map((r) => new URL(r.url).pathname));
        }
        return urls;
      });
      assert.equal(cachedUrls.some((u) => u.startsWith("/api/")), false);
      assert.equal(cachedUrls.includes("/offline"), true);

      await ctx.setOffline(true);
      await page.goto(`${PROXY_URL}/offline`, { waitUntil: "domcontentloaded" });
      await page.getByText(/You are currently offline/i).waitFor({ state: "visible" });
      await ctx.setOffline(false);

      await page.goto(`${PROXY_URL}/`, { waitUntil: "networkidle" });
      serveV2 = true;
      await page.evaluate(async () => {
        const reg = await navigator.serviceWorker.getRegistration("/");
        await reg?.update();
      });

      const updateBtn = page.getByRole("button", { name: "Update" });
      await updateBtn.waitFor({ state: "visible", timeout: 10000 });
      await Promise.all([page.waitForNavigation({ waitUntil: "networkidle" }), updateBtn.click()]);

      const cacheNames = await page.evaluate(async () => caches.keys());
      assert.equal(cacheNames.some((n) => n.startsWith("skillbarter-v1")), false);
      assert.equal(cacheNames.some((n) => n.startsWith("skillbarter-v2")), true);

      console.log("PASS: Service Worker registration, cache security, offline fallback, and v1->v2 update verified.");
    } finally {
      await ctx.close();
      await new Promise((resolve) => proxyServer.close(resolve));
    }
  }
} finally {
  await browser.close();
}
