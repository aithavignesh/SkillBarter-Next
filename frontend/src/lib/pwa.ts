export function detectIsIos(userAgent: string, maxTouchPoints = 0, platform = ""): boolean {
  const ua = userAgent.toLowerCase();
  const isClassicIos = /iphone|ipad|ipod/.test(ua);
  const isIpadOsDesktopUa = platform === "MacIntel" && maxTouchPoints > 1;
  return isClassicIos || isIpadOsDesktopUa;
}

export function detectIsStandalone(): boolean {
  if (typeof window === "undefined") return false;
  const mediaStandalone = window.matchMedia?.("(display-mode: standalone)")?.matches ?? false;
  const navigatorStandalone = (window.navigator as Navigator & { standalone?: boolean }).standalone === true;
  return mediaStandalone || navigatorStandalone;
}
