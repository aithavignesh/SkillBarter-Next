"use client";

import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import {
  ANDROID_APK_DOWNLOAD_URL,
  ANDROID_APK_FILENAME,
  detectInstallPlatform,
  detectIsIos,
  detectIsStandalone,
  triggerAndroidApkDownload,
} from "../lib/pwa";

export interface BeforeInstallPromptEvent extends Event {
  readonly platforms: string[];
  readonly userChoice: Promise<{ outcome: "accepted" | "dismissed"; platform: string }>;
  prompt(): Promise<void>;
}

declare global {
  interface Window {
    __sbDeferredInstallPrompt?: BeforeInstallPromptEvent | null;
  }
}

if (typeof window !== "undefined") {
  window.addEventListener("beforeinstallprompt", (event) => {
    event.preventDefault();
    window.__sbDeferredInstallPrompt = event as BeforeInstallPromptEvent;
  });
}

export type InstallState = "idle" | "prompting" | "installed" | "dismissed";

interface PwaContextValue {
  canInstallNatively: boolean;
  isIos: boolean;
  installPlatform: "ios" | "android" | "desktop";
  isStandalone: boolean;
  isInstalled: boolean;
  installState: InstallState;
  iosModalOpen: boolean;
  setIosModalOpen: (open: boolean) => void;
  installGuideOpen: boolean;
  setInstallGuideOpen: (open: boolean) => void;
  bannerDismissed: boolean;
  dismissBanner: () => void;
  triggerInstall: () => Promise<void>;
  updateAvailable: boolean;
  applyingUpdate: boolean;
  applyUpdate: () => void;
  dismissUpdate: () => void;
  swRegistered: boolean;
  swScope: string | null;
}

const PwaContext = createContext<PwaContextValue | undefined>(undefined);

export function PwaProvider({ children }: { children: React.ReactNode }) {
  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [isIos, setIsIos] = useState(false);
  const [installPlatform, setInstallPlatform] = useState<"ios" | "android" | "desktop">("desktop");
  const [isStandalone, setIsStandalone] = useState(false);
  const [isInstalled, setIsInstalled] = useState(false);
  const [installState, setInstallState] = useState<InstallState>("idle");
  const [iosModalOpen, setIosModalOpen] = useState(false);
  const [installGuideOpen, setInstallGuideOpen] = useState(false);
  const [bannerDismissed, setBannerDismissed] = useState(false);
  const [updateAvailable, setUpdateAvailable] = useState(false);
  const [applyingUpdate, setApplyingUpdate] = useState(false);
  const [swRegistered, setSwRegistered] = useState(false);
  const [swScope, setSwScope] = useState<string | null>(null);

  const waitingWorkerRef = useRef<ServiceWorker | null>(null);
  const reloadingRef = useRef(false);

  useEffect(() => {
    setIsIos(detectIsIos(navigator.userAgent, navigator.maxTouchPoints, navigator.platform));
    setInstallPlatform(detectInstallPlatform(navigator.userAgent, navigator.maxTouchPoints, navigator.platform));
    const standalone = detectIsStandalone();
    setIsStandalone(standalone);
    if (standalone) {
      setIsInstalled(true);
      setInstallState("installed");
    }

    if (window.__sbDeferredInstallPrompt) {
      setDeferredPrompt(window.__sbDeferredInstallPrompt);
    }

    try {
      if (window.sessionStorage.getItem("skillbarter_pwa_banner_dismissed") === "1") {
        setBannerDismissed(true);
      }
    } catch {
      // Ignore storage access errors
    }

    const mediaQuery = window.matchMedia?.("(display-mode: standalone)");
    const onDisplayModeChange = (event: MediaQueryListEvent) => {
      setIsStandalone(event.matches);
      if (event.matches) {
        setIsInstalled(true);
        setInstallState("installed");
      }
    };
    mediaQuery?.addEventListener?.("change", onDisplayModeChange);

    const onBeforeInstallPrompt = (event: Event) => {
      event.preventDefault();
      const promptEvent = event as BeforeInstallPromptEvent;
      window.__sbDeferredInstallPrompt = promptEvent;
      setDeferredPrompt(promptEvent);
      setInstallState((prev) => (prev === "installed" ? prev : "idle"));
    };

    const onAppInstalled = () => {
      window.__sbDeferredInstallPrompt = null;
      setDeferredPrompt(null);
      setIsInstalled(true);
      setInstallState("installed");
      setIosModalOpen(false);
      setInstallGuideOpen(false);
    };

    window.addEventListener("beforeinstallprompt", onBeforeInstallPrompt);
    window.addEventListener("appinstalled", onAppInstalled);

    return () => {
      mediaQuery?.removeEventListener?.("change", onDisplayModeChange);
      window.removeEventListener("beforeinstallprompt", onBeforeInstallPrompt);
      window.removeEventListener("appinstalled", onAppInstalled);
    };
  }, []);

  useEffect(() => {
    if (typeof window === "undefined" || !("serviceWorker" in navigator)) return;

    let registrationRef: ServiceWorkerRegistration | null = null;
    let hadController = Boolean(navigator.serviceWorker.controller);
    const onControllerChange = () => {
      if (!hadController) {
        hadController = true;
        return;
      }
      if (reloadingRef.current) return;
      reloadingRef.current = true;
      window.location.reload();
    };

    navigator.serviceWorker.addEventListener("controllerchange", onControllerChange);

    const trackWaitingWorker = (worker: ServiceWorker | null) => {
      if (!worker) return;
      waitingWorkerRef.current = worker;
      setUpdateAvailable(true);
    };

    const registerSw = async () => {
      try {
        const registration = await navigator.serviceWorker.register("/sw.js", {
          scope: "/",
          updateViaCache: "none",
        });
        registrationRef = registration;
        setSwRegistered(true);
        setSwScope(registration.scope);

        if (registration.waiting && navigator.serviceWorker.controller) {
          trackWaitingWorker(registration.waiting);
        }

        if (registration.installing) {
          const installing = registration.installing;
          installing.addEventListener("statechange", () => {
            if (installing.state === "installed" && navigator.serviceWorker.controller) {
              trackWaitingWorker(installing);
            }
          });
        }

        registration.addEventListener("updatefound", () => {
          const newWorker = registration.installing;
          if (!newWorker) return;
          newWorker.addEventListener("statechange", () => {
            if (newWorker.state === "installed" && navigator.serviceWorker.controller) {
              trackWaitingWorker(newWorker);
            }
          });
        });
      } catch {
        setSwRegistered(false);
      }
    };

    void registerSw();

    const checkForUpdateOnFocus = () => {
      if (document.visibilityState === "visible" && registrationRef) {
        void registrationRef.update().catch(() => {});
      }
    };
    document.addEventListener("visibilitychange", checkForUpdateOnFocus);

    return () => {
      document.removeEventListener("visibilitychange", checkForUpdateOnFocus);
      navigator.serviceWorker.removeEventListener("controllerchange", onControllerChange);
    };
  }, []);

  const dismissBanner = useCallback(() => {
    setBannerDismissed(true);
    try {
      window.sessionStorage.setItem("skillbarter_pwa_banner_dismissed", "1");
    } catch {
      // Ignore storage access errors
    }
  }, []);

  const triggerInstall = useCallback(async () => {
    if (isStandalone || isInstalled) return;

    if (installPlatform === "android") {
      triggerAndroidApkDownload(ANDROID_APK_DOWNLOAD_URL, ANDROID_APK_FILENAME);
      return;
    }

    const promptToUse = deferredPrompt ?? window.__sbDeferredInstallPrompt ?? null;
    if (promptToUse) {
      setInstallState("prompting");
      try {
        await promptToUse.prompt();
        const choice = await promptToUse.userChoice;
        if (choice.outcome === "accepted") {
          window.__sbDeferredInstallPrompt = null;
          setIsInstalled(true);
          setInstallState("installed");
          setDeferredPrompt(null);
        } else {
          setInstallState("dismissed");
        }
      } catch {
        setInstallState("dismissed");
      }
      return;
    }

    if (isIos) {
      setIosModalOpen(true);
      return;
    }

    setInstallGuideOpen(true);
  }, [deferredPrompt, installPlatform, isInstalled, isIos, isStandalone]);

  const applyUpdate = useCallback(() => {
    setApplyingUpdate(true);
    const worker = waitingWorkerRef.current;
    if (worker) {
      worker.postMessage({ type: "SKIP_WAITING" });
      return;
    }
    if (typeof navigator !== "undefined" && "serviceWorker" in navigator) {
      void navigator.serviceWorker.getRegistration("/").then((reg) => {
        if (reg?.waiting) {
          reg.waiting.postMessage({ type: "SKIP_WAITING" });
        } else {
          setApplyingUpdate(false);
        }
      });
    }
  }, []);

  const dismissUpdate = useCallback(() => {
    setUpdateAvailable(false);
  }, []);

  const value = useMemo<PwaContextValue>(
    () => ({
      canInstallNatively: Boolean(deferredPrompt),
      isIos,
      installPlatform,
      isStandalone,
      isInstalled,
      installState,
      iosModalOpen,
      setIosModalOpen,
      installGuideOpen,
      setInstallGuideOpen,
      bannerDismissed,
      dismissBanner,
      triggerInstall,
      updateAvailable,
      applyingUpdate,
      applyUpdate,
      dismissUpdate,
      swRegistered,
      swScope,
    }),
    [
      deferredPrompt,
      isIos,
      installPlatform,
      isStandalone,
      isInstalled,
      installState,
      iosModalOpen,
      installGuideOpen,
      bannerDismissed,
      dismissBanner,
      triggerInstall,
      updateAvailable,
      applyingUpdate,
      applyUpdate,
      dismissUpdate,
      swRegistered,
      swScope,
    ],
  );

  return <PwaContext.Provider value={value}>{children}</PwaContext.Provider>;
}

export function usePwa() {
  const context = useContext(PwaContext);
  if (!context) {
    throw new Error("usePwa must be used inside PwaProvider");
  }
  return context;
}
