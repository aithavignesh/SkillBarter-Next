export const ANDROID_APK_DOWNLOAD_URL =
  "https://github.com/aithavignesh/SkillBarter-Next/releases/download/mobile-v1.0.0/application-3ae195db-aa51-4e36-8654-423972bed0eb.apk";
export const ANDROID_APK_FILENAME = "SkillBarter-Android.apk";

export function detectIsIos(userAgent: string, maxTouchPoints = 0, platform = ""): boolean {
  const ua = userAgent.toLowerCase();
  const isClassicIos = /iphone|ipad|ipod/.test(ua);
  const isIpadOsDesktopUa = platform === "MacIntel" && maxTouchPoints > 1;
  return isClassicIos || isIpadOsDesktopUa;
}

export function detectInstallPlatform(
  userAgent: string,
  maxTouchPoints = 0,
  platform = "",
): "ios" | "android" | "desktop" {
  if (detectIsIos(userAgent, maxTouchPoints, platform)) return "ios";
  if (/android/i.test(userAgent)) return "android";
  return "desktop";
}

export function detectIsStandalone(): boolean {
  if (typeof window === "undefined") return false;
  const mediaStandalone = window.matchMedia?.("(display-mode: standalone)")?.matches ?? false;
  const navigatorStandalone = (window.navigator as Navigator & { standalone?: boolean }).standalone === true;
  return mediaStandalone || navigatorStandalone;
}

const AUTH_PWA_HIDDEN_PREFIXES = [
  "/login",
  "/register",
  "/signup",
  "/forgot-password",
  "/reset-password",
  "/verify-email",
];

export function isPwaInstallHiddenPath(pathname: string | null | undefined): boolean {
  if (!pathname) return false;
  const normalized = pathname.split("?")[0]?.split("#")[0] || "/";
  return AUTH_PWA_HIDDEN_PREFIXES.some(
    (prefix) => normalized === prefix || normalized.startsWith(`${prefix}/`),
  );
}

export function triggerAndroidApkDownload(
  url: string = ANDROID_APK_DOWNLOAD_URL,
  filename: string = ANDROID_APK_FILENAME,
): boolean {
  if (typeof document === "undefined" || typeof window === "undefined") return false;
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  link.rel = "noopener noreferrer";
  link.style.display = "none";
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  return true;
}
