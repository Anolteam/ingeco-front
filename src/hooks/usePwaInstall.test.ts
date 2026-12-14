import { act, renderHook } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { usePwaInstall, type BeforeInstallPromptEvent } from './usePwaInstall';

describe('usePwaInstall', () => {
  const origUserAgent = navigator.userAgent;

  beforeEach(() => {
    window.sessionStorage.clear();
  });

  afterEach(() => {
    Object.defineProperty(navigator, 'userAgent', {
      configurable: true,
      value: origUserAgent,
    });
    vi.unstubAllGlobals();
  });

  it('captures beforeinstallprompt on Android/desktop, prompts install, and handles appinstalled', async () => {
    Object.defineProperty(navigator, 'userAgent', {
      configurable: true,
      value: 'Mozilla/5.0 (Linux; Android 14) Chrome/126.0 Mobile Safari/537.36',
    });

    const { result } = renderHook(() => usePwaInstall());
    expect(result.current.platform).toBe('android');
    expect(result.current.canInstall).toBe(false);

    const promptSpy = vi.fn().mockResolvedValue(undefined);
    const fakeEvent = new Event('beforeinstallprompt') as BeforeInstallPromptEvent;
    Object.assign(fakeEvent, {
      prompt: promptSpy,
      userChoice: Promise.resolve({ outcome: 'accepted' as const, platform: 'web' }),
    });

    act(() => {
      window.dispatchEvent(fakeEvent);
    });

    expect(result.current.canPromptNative).toBe(true);
    expect(result.current.canInstall).toBe(true);

    let outcome: string | undefined;
    await act(async () => {
      outcome = await result.current.promptInstall();
    });
    expect(promptSpy).toHaveBeenCalledTimes(1);
    expect(outcome).toBe('accepted');
    expect(result.current.isInstalled).toBe(true);
    expect(result.current.canInstall).toBe(false);

    act(() => {
      window.dispatchEvent(new Event('appinstalled'));
    });
    expect(result.current.isInstalled).toBe(true);
  });

  it('exposes iOS install guide when running on iOS Safari and supports dismiss', () => {
    Object.defineProperty(navigator, 'userAgent', {
      configurable: true,
      value: 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_5 like Mac OS X) AppleWebKit/605.1.15 Mobile/15E148 Safari/604.1',
    });

    const { result } = renderHook(() => usePwaInstall());
    expect(result.current.platform).toBe('ios');
    expect(result.current.canShowIosGuide).toBe(true);
    expect(result.current.canInstall).toBe(true);

    act(() => {
      result.current.dismiss();
    });
    expect(result.current.dismissed).toBe(true);
    expect(window.sessionStorage.getItem('ingeco:pwa-install-dismissed')).toBe('1');
  });
});
