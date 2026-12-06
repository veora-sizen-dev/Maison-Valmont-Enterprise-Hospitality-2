'use client';
/*
 * Copyright (c) [YEAR] [OWNER_LEGAL_NAME]. All rights reserved.
 * Licensed under the Proprietary Commercial License (SEE LICENSE IN LICENSE).
 */

import React, { useEffect, useState } from 'react';
import { Download, WifiOff, X } from 'lucide-react';
import { usePlatformData } from '../api/dal/PlatformDataProvider';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed'; platform: string }>;
}

export function usePWAInstall() {
  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [isInstalled, setIsInstalled] = useState(false);
  const [isIOS, setIsIOS] = useState(false);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    if ('serviceWorker' in navigator) {
      navigator.serviceWorker.register('/sw.js').catch(() => undefined);
    }

    const isStandalone =
      window.matchMedia('(display-mode: standalone)').matches ||
      (window.navigator as unknown as { standalone?: boolean }).standalone === true;
    const ua = window.navigator.userAgent.toLowerCase();
    queueMicrotask(() => {
      setIsInstalled(isStandalone);
      setIsIOS(/iphone|ipad|ipod/.test(ua));
    });

    const handleBeforeInstall = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e as BeforeInstallPromptEvent);
    };
    const handleInstalled = () => {
      setIsInstalled(true);
      setDeferredPrompt(null);
    };

    window.addEventListener('beforeinstallprompt', handleBeforeInstall);
    window.addEventListener('appinstalled', handleInstalled);
    return () => {
      window.removeEventListener('beforeinstallprompt', handleBeforeInstall);
      window.removeEventListener('appinstalled', handleInstalled);
    };
  }, []);

  const install = async () => {
    if (!deferredPrompt) return false;
    await deferredPrompt.prompt();
    const { outcome } = await deferredPrompt.userChoice;
    if (outcome === 'accepted') {
      setIsInstalled(true);
      setDeferredPrompt(null);
      return true;
    }
    return false;
  };

  return { isInstallable: !!deferredPrompt, isInstalled, isIOS, install };
}

export function PWAInstallButton() {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showIOSGuide, setShowIOSGuide] = useState(false);
  const { featureFlags } = usePlatformData();

  if (!featureFlags.enablePwaInstall || isInstalled) return null;

  if (isInstallable) {
    return (
      <button
        type="button"
        onClick={install}
        className="inline-flex items-center gap-1.5 rounded-md border border-stone-300 dark:border-stone-700 px-2.5 py-1 text-xs font-medium hover:bg-stone-100 dark:hover:bg-stone-800 transition-colors whitespace-nowrap shrink-0"
      >
        <Download className="w-3.5 h-3.5" aria-hidden="true" />
        Install App
      </button>
    );
  }

  if (isIOS) {
    return (
      <>
        <button
          type="button"
          onClick={() => setShowIOSGuide(true)}
          className="inline-flex items-center gap-1.5 rounded-md border border-stone-300 dark:border-stone-700 px-2.5 py-1 text-xs font-medium hover:bg-stone-100 dark:hover:bg-stone-800 transition-colors whitespace-nowrap shrink-0"
        >
          <Download className="w-3.5 h-3.5" aria-hidden="true" />
          Install iOS App
        </button>
        {showIOSGuide && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4" role="dialog" aria-modal="true">
            <div className="w-full max-w-sm rounded-xl bg-white dark:bg-stone-900 p-6 border border-stone-200 dark:border-stone-800">
              <div className="flex items-center justify-between">
                <h3 className="text-lg font-semibold">Install on iPhone or iPad</h3>
                <button type="button" onClick={() => setShowIOSGuide(false)} aria-label="Close iOS install guide" className="p-1">
                  <X className="w-4 h-4" />
                </button>
              </div>
              <p className="mt-3 text-sm text-stone-600 dark:text-stone-300 leading-relaxed">
                1. Tap the <strong>Share</strong> icon in Safari.<br />
                2. Select <strong>Add to Home Screen</strong> for offline menu and stay access.
              </p>
            </div>
          </div>
        )}
      </>
    );
  }

  return null;
}

export function OfflineIndicator() {
  const { isOnline, offlineQueue, flushOfflineQueue, pushToast } = usePlatformData();

  if (isOnline && offlineQueue.length === 0) return null;

  return (
    <div className="fixed bottom-20 md:bottom-4 start-4 z-40 flex items-center gap-3 rounded-lg bg-amber-950 text-amber-50 px-3.5 py-2 text-xs shadow-lg border border-amber-700/60">
      <WifiOff className="w-3.5 h-3.5 text-amber-300 shrink-0" aria-hidden="true" />
      <span>
        {!isOnline
          ? `Offline Mode · ${offlineQueue.length} queued actions`
          : `${offlineQueue.length} offline mutation(s) ready to sync`}
      </span>
      {isOnline && offlineQueue.length > 0 && (
        <button
          type="button"
          onClick={async () => {
            const res = await flushOfflineQueue();
            pushToast({
              title: 'Offline Queue Synchronized',
              description: `${res.synced} action(s) synced cleanly.`,
              tone: 'success',
            });
          }}
          className="rounded bg-amber-400 text-stone-950 px-2 py-0.5 font-medium hover:bg-amber-300 transition-colors"
        >
          Sync Now
        </button>
      )}
    </div>
  );
}
