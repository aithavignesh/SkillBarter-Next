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
