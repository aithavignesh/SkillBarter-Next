import React, { useEffect, useState } from 'react';
import { Download, Share, PlusSquare, X } from 'lucide-react';

interface InstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed'; platform: string }>;
}

const DISMISS_KEY = 'skillbarter-install-prompt-dismissed';

export const InstallAppPrompt: React.FC = () => {
  const [installEvent, setInstallEvent] = useState<InstallPromptEvent | null>(null);
  const [visible, setVisible] = useState(false);
  const [iOSGuide, setIOSGuide] = useState(false);

  useEffect(() => {
    const standalone = window.matchMedia('(display-mode: standalone)').matches
      || ('standalone' in navigator && Boolean((navigator as Navigator & { standalone?: boolean }).standalone));

    if (standalone) return;

    const dismissedAt = Number(localStorage.getItem(DISMISS_KEY) || 0);
    const recentlyDismissed = dismissedAt > 0 && Date.now() - dismissedAt < 7 * 24 * 60 * 60 * 1000;
    if (recentlyDismissed) return;

    const handleBeforeInstall = (event: Event) => {
      event.preventDefault();
      setInstallEvent(event as InstallPromptEvent);
      setVisible(true);
    };

    window.addEventListener('beforeinstallprompt', handleBeforeInstall);

    const ua = navigator.userAgent.toLowerCase();
    const isIOS = /iphone|ipad|ipod/.test(ua);
    const isIOSSafari = isIOS && !/crios|fxios|edgios|opios/.test(ua);
    if (isIOSSafari) setVisible(true);

    return () => window.removeEventListener('beforeinstallprompt', handleBeforeInstall);
  }, []);

  const dismiss = () => {
    localStorage.setItem(DISMISS_KEY, String(Date.now()));
    setVisible(false);
  };

  const install = async () => {
    if (!installEvent) {
      setIOSGuide(true);
      return;
    }

    await installEvent.prompt();
    const choice = await installEvent.userChoice;
    if (choice.outcome === 'accepted') {
      setVisible(false);
    } else {
      dismiss();
    }
  };

  if (!visible) return null;

  return (
    <>
      <aside
        className="fixed bottom-[72px] right-3 z-[60] w-[calc(100%-1.5rem)] max-w-[360px] border border-[#dfe3e7] bg-white p-4 shadow-[0_18px_45px_rgba(23,35,59,.18)] sm:bottom-5 sm:right-5"
        aria-label="Install SkillBarter app"
      >
        <button type="button" onClick={dismiss} className="absolute right-2 top-2 flex h-8 w-8 items-center justify-center rounded-full text-slate-400 hover:bg-slate-100 hover:text-slate-700 focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#d31d24]" aria-label="Dismiss install prompt">
          <X className="h-4 w-4" aria-hidden="true" />
        </button>
        <div className="flex items-start gap-3 pr-8">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#d31d24] text-white">
            <Download className="h-5 w-5" aria-hidden="true" />
          </div>
          <div className="min-w-0">
            <p className="text-sm font-bold text-[#17233b]">Install SkillBarter</p>
            <p className="mt-1 text-xs leading-5 text-slate-500">
              {installEvent ? 'Add SkillBarter to your device for faster access.' : 'Use SkillBarter from your home screen.'}
            </p>
          </div>
        </div>
        <button type="button" onClick={install} className="mt-4 flex min-h-10 w-full items-center justify-center gap-2 rounded-xl bg-[#d31d24] px-4 py-2 text-sm font-bold text-white shadow-[0_7px_18px_rgba(211,29,36,.18)] hover:bg-[#b8171d] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#d31d24]">
          <Download className="h-4 w-4" aria-hidden="true" />
          {installEvent ? 'Install App' : 'View installation steps'}
        </button>
      </aside>

      {iOSGuide && (
        <div className="fixed inset-0 z-[70] flex items-end justify-center bg-slate-950/35 p-3 sm:items-center" role="dialog" aria-modal="true" aria-labelledby="ios-install-title" onMouseDown={(event) => { if (event.target === event.currentTarget) setIOSGuide(false); }}>
          <div className="w-full max-w-md rounded-2xl bg-white p-5 shadow-2xl">
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-[#d31d24]">iPhone & iPad</p>
                <h2 id="ios-install-title" className="mt-1 text-lg font-bold text-[#17233b]">Add SkillBarter to Home Screen</h2>
              </div>
              <button type="button" onClick={() => setIOSGuide(false)} className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-slate-400 hover:bg-slate-100 hover:text-slate-700" aria-label="Close installation guide">
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
            <ol className="mt-5 space-y-3 text-sm text-slate-600">
              <li className="flex items-start gap-3"><span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[#fff5f5] text-xs font-bold text-[#d31d24]">1</span><span className="pt-1">Tap the <strong className="inline-flex items-center gap-1 text-[#17233b]">Share <Share className="h-4 w-4" aria-hidden="true" /></strong> button in Safari.</span></li>
              <li className="flex items-start gap-3"><span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[#fff5f5] text-xs font-bold text-[#d31d24]">2</span><span className="pt-1">Choose <strong className="inline-flex items-center gap-1 text-[#17233b]">Add to Home Screen <PlusSquare className="h-4 w-4" aria-hidden="true" /></strong>.</span></li>
              <li className="flex items-start gap-3"><span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[#fff5f5] text-xs font-bold text-[#d31d24]">3</span><span className="pt-1">Tap <strong className="text-[#17233b]">Add</strong> to finish.</span></li>
            </ol>
            <button type="button" onClick={() => setIOSGuide(false)} className="mt-5 min-h-11 w-full rounded-xl border border-[#dfe3e7] text-sm font-bold text-[#17233b] hover:bg-slate-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#d31d24]">Got it</button>
          </div>
        </div>
      )}
    </>
  );
};
