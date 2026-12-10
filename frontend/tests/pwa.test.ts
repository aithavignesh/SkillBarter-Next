import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import manifest from "../src/app/manifest";
import {
  ANDROID_APK_DOWNLOAD_URL,
  ANDROID_APK_FILENAME,
  detectInstallPlatform,
  detectIsIos,
  isPwaInstallHiddenPath,
  triggerAndroidApkDownload,
} from "../src/lib/pwa";

const publicDir = path.resolve(process.cwd(), "public");

function readPngDimensions(filePath: string) {
  const buf = fs.readFileSync(filePath);
  expect(buf.subarray(0, 8)).toEqual(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]));
  return {
    width: buf.readUInt32BE(16),
    height: buf.readUInt32BE(20),
  };
}

describe("PWA Manifest and Assets", () => {
  it("returns a valid Web App Manifest matching SkillBarter branding", () => {
    const data = manifest();
    expect(data.name).toBe("SkillBarter");
    expect(data.short_name).toBe("SkillBarter");
    expect(data.description).toBe("Exchange skills, connect with people and learn together.");
    expect(data.start_url).toBe("/");
    expect(data.scope).toBe("/");
    expect(data.display).toBe("standalone");
    expect(data.orientation).toBe("portrait");
    expect(data.theme_color).toBe("#d31d24");
    expect(data.background_color).toBe("#f7f7f5");
    expect(Array.isArray(data.icons)).toBe(true);
    expect(data.icons?.length).toBeGreaterThanOrEqual(4);
  });

  it("ships valid 192x192, 512x512, maskable, and Apple Touch PNG icons", () => {
    const expectedIcons: Array<[string, number, number]> = [
      ["icons/icon-192x192.png", 192, 192],
      ["icons/icon-512x512.png", 512, 512],
      ["icons/icon-maskable-192x192.png", 192, 192],
      ["icons/icon-maskable-512x512.png", 512, 512],
      ["apple-touch-icon.png", 180, 180],
    ];

    for (const [relPath, w, h] of expectedIcons) {
      const fullPath = path.join(publicDir, relPath);
      expect(fs.existsSync(fullPath)).toBe(true);
      const dims = readPngDimensions(fullPath);
      expect(dims).toEqual({ width: w, height: h });
    }

    expect(fs.existsSync(path.join(publicDir, "favicon.svg"))).toBe(true);
    expect(fs.existsSync(path.join(publicDir, "images/landingpageimage.png"))).toBe(true);
  });
});

describe("Service Worker Security & Update Lifecycle", () => {
  const swSource = fs.readFileSync(path.join(publicDir, "sw.js"), "utf8");

  it("includes cache versioning, obsolete cleanup, offline fallback, and SKIP_WAITING update support", () => {
    expect(swSource).toContain("CACHE_VERSION");
    expect(swSource).toContain("caches.delete");
    expect(swSource).toContain("/offline");
    expect(swSource).toContain("SKIP_WAITING");
    expect(swSource).toContain("self.skipWaiting()");
  });

  it("never caches API calls or private authenticated routes", () => {
    expect(swSource).toContain('url.pathname.startsWith("/api/")');
    for (const sensitivePrefix of [
      "/dashboard",
      "/messages",
      "/notifications",
      "/profile",
      "/exchanges",
      "/admin",
      "/settings",
    ]) {
      expect(swSource).toContain(`"${sensitivePrefix}"`);
    }
  });
});

describe("PWA Platform Detection", () => {
  it("detects iPhone and iPad user agents accurately without false positives on Android or Desktop", () => {
    expect(
      detectIsIos(
        "Mozilla/5.0 (iPhone; CPU iPhone OS 17_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.5 Mobile/15E148 Safari/604.1",
      ),
    ).toBe(true);
    expect(detectIsIos("Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7)", 5, "MacIntel")).toBe(true);
    expect(
      detectIsIos(
        "Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Mobile Safari/537.36",
      ),
    ).toBe(false);
    expect(
      detectIsIos(
        "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36",
        0,
        "Win32",
      ),
    ).toBe(false);

    expect(
      detectInstallPlatform(
        "Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Mobile Safari/537.36",
      ),
    ).toBe("android");
    expect(
      detectInstallPlatform(
        "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36",
        0,
        "Win32",
      ),
    ).toBe("desktop");
  });

  it("shows Install App on public homepage and app routes, and hides it on auth routes", () => {
    for (const visiblePath of [
      "/",
      "/dashboard",
      "/discover",
      "/exchanges",
      "/messages",
      "/community",
      "/admin",
      "/profile",
      "/profile/507f1f77bcf86cd799439011",
      "/settings",
      "/skills",
      "/notifications",
    ]) {
      expect(isPwaInstallHiddenPath(visiblePath)).toBe(false);
    }

    for (const hiddenPath of [
      "/login",
      "/register",
      "/signup",
      "/forgot-password",
      "/reset-password",
      "/verify-email",
      "/reset-password?token=abc",
    ]) {
      expect(isPwaInstallHiddenPath(hiddenPath)).toBe(true);
    }
  });

  it("configures direct GitHub Release Android APK download with SkillBarter-Android.apk filename", () => {
    expect(ANDROID_APK_DOWNLOAD_URL).toBe(
      "https://github.com/aithavignesh/SkillBarter-Next/releases/download/mobile-v1.0.0/application-3ae195db-aa51-4e36-8654-423972bed0eb.apk",
    );
    expect(ANDROID_APK_FILENAME).toBe("SkillBarter-Android.apk");

    let clicked = false;
    const fakeLink = {
      href: "",
      download: "",
      rel: "",
      style: { display: "" },
      click() {
        clicked = true;
      },
    };
    const origWindow = globalThis.window;
    const origDocument = globalThis.document;
    try {
      Object.defineProperty(globalThis, "window", { value: {}, configurable: true });
      Object.defineProperty(globalThis, "document", {
        value: {
          createElement: () => fakeLink,
          body: { appendChild: () => {}, removeChild: () => {} },
        },
        configurable: true,
      });

      const ok = triggerAndroidApkDownload();
      expect(ok).toBe(true);
      expect(clicked).toBe(true);
      expect(fakeLink.href).toBe(ANDROID_APK_DOWNLOAD_URL);
      expect(fakeLink.download).toBe("SkillBarter-Android.apk");
      expect(fakeLink.rel).toBe("noopener noreferrer");
    } finally {
      Object.defineProperty(globalThis, "window", { value: origWindow, configurable: true });
      Object.defineProperty(globalThis, "document", { value: origDocument, configurable: true });
    }
  });
});
