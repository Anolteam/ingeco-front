import { useCallback, useEffect, useState } from 'react';

export interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed'; platform: string }>;
}

export type PwaPlatform = 'ios' | 'android' | 'desktop';

const DISMISS_STORAGE_KEY = 'ingeco:pwa-install-dismissed';

function detectPlatform(): PwaPlatform {
  if (typeof navigator === 'undefined') return 'desktop';
  const ua = navigator.userAgent || '';
  const isIos =
    /iPad|iPhone|iPod/i.test(ua) ||
    (navigator.platform === 'MacIntel' && (navigator.maxTouchPoints ?? 0) > 1);
  if (isIos) return 'ios';
  if (/Android/i.test(ua)) return 'android';
  return 'desktop';
}

function checkStandalone(): boolean {
  if (typeof window === 'undefined') return false;
  const nav = navigator as Navigator & { standalone?: boolean };
  if (nav.standalone === true) return true;
  if (typeof window.matchMedia === 'function') {
    return window.matchMedia('(display-mode: standalone)').matches;
  }
  return false;
}

function readDismissed(): boolean {
  try {
    return window.sessionStorage?.getItem(DISMISS_STORAGE_KEY) === '1';
  } catch {
    return false;
  }
}

export function usePwaInstall() {
  const [platform] = useState<PwaPlatform>(() => detectPlatform());
  const [isInstalled, setIsInstalled] = useState<boolean>(() => checkStandalone());
  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [dismissed, setDismissed] = useState<boolean>(() => readDismissed());

  useEffect(() => {
    if (typeof window === 'undefined') return;

    const handleBeforeInstallPrompt = (event: Event) => {
      event.preventDefault();
      setDeferredPrompt(event as BeforeInstallPromptEvent);
    };

    const handleAppInstalled = () => {
      setIsInstalled(true);
      setDeferredPrompt(null);
    };

    window.addEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
    window.addEventListener('appinstalled', handleAppInstalled);

    let mediaCleanup: (() => void) | undefined;
    if (typeof window.matchMedia === 'function') {
      const mql = window.matchMedia('(display-mode: standalone)');
      const onModeChange = (ev: MediaQueryListEvent) => {
        if (ev.matches) {
          setIsInstalled(true);
          setDeferredPrompt(null);
        }
      };
      mql.addEventListener('change', onModeChange);
      mediaCleanup = () => mql.removeEventListener('change', onModeChange);
    }

    return () => {
      window.removeEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
      window.removeEventListener('appinstalled', handleAppInstalled);
      mediaCleanup?.();
    };
  }, []);

  const promptInstall = useCallback(async (): Promise<'accepted' | 'dismissed' | 'unavailable'> => {
    if (!deferredPrompt) return 'unavailable';
    await deferredPrompt.prompt();
    const choice = await deferredPrompt.userChoice;
    if (choice.outcome === 'accepted') {
      setIsInstalled(true);
    }
    setDeferredPrompt(null);
    return choice.outcome;
  }, [deferredPrompt]);

  const dismiss = useCallback(() => {
    setDismissed(true);
    try {
      window.sessionStorage?.setItem(DISMISS_STORAGE_KEY, '1');
    } catch {
      // Ignore storage restriction
    }
  }, []);

  const canPromptNative = !isInstalled && deferredPrompt !== null;
  const canShowIosGuide = !isInstalled && platform === 'ios' && deferredPrompt === null;
  const canInstall = canPromptNative || canShowIosGuide;

  return {
    platform,
    isInstalled,
    canPromptNative,
    canShowIosGuide,
    canInstall,
    dismissed,
    promptInstall,
    dismiss,
  };
}
