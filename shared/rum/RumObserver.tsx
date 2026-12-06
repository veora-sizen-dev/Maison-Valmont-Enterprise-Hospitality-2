'use client';
/*
 * Copyright (c) [YEAR] [OWNER_LEGAL_NAME]. All rights reserved.
 * Licensed under the Proprietary Commercial License (SEE LICENSE IN LICENSE).
 */

import { useEffect } from 'react';

export interface RumMetric {
  name: 'LCP' | 'CLS' | 'INP' | 'FCP' | 'TTFB';
  value: number;
  rating: 'good' | 'needs-improvement' | 'poor';
}

interface RumSample extends RumMetric {
  path: string;
}

function getRating(name: RumMetric['name'], value: number): RumMetric['rating'] {
  switch (name) {
    case 'LCP':
      return value <= 2500 ? 'good' : value <= 4000 ? 'needs-improvement' : 'poor';
    case 'CLS':
      return value <= 0.1 ? 'good' : value <= 0.25 ? 'needs-improvement' : 'poor';
    case 'INP':
      return value <= 200 ? 'good' : value <= 500 ? 'needs-improvement' : 'poor';
    case 'FCP':
      return value <= 1800 ? 'good' : value <= 3000 ? 'needs-improvement' : 'poor';
    case 'TTFB':
      return value <= 800 ? 'good' : value <= 1800 ? 'needs-improvement' : 'poor';
  }
}

export function RumObserver() {
  useEffect(() => {
    if (typeof window === 'undefined' || typeof PerformanceObserver === 'undefined') return;

    const observers: PerformanceObserver[] = [];
    const latestByName = new Map<RumMetric['name'], RumSample>();
    const sentValues = new Map<RumMetric['name'], string>();

    let lcpFinalized = false;
    let latestLcpVal: number | null = null;
    let clsScore = 0;
    let maxInteraction = 0;

    const updateMetric = (name: RumMetric['name'], value: number) => {
      const sample: RumSample = {
        name,
        value,
        rating: getRating(name, value),
        path: window.location.pathname.slice(0, 120) || '/',
      };
      latestByName.set(name, sample);
      const snapshot = Array.from(latestByName.values()).map(({ name: n, value: v, rating: r }) => ({
        name: n,
        value: v,
        rating: r,
      }));
      (window as unknown as { __VALMONT_RUM__?: RumMetric[] }).__VALMONT_RUM__ = snapshot;
    };

    const flushMetrics = () => {
      if (typeof navigator === 'undefined' || typeof navigator.sendBeacon !== 'function') return;

      const unsent: RumSample[] = [];
      for (const [name, sample] of latestByName.entries()) {
        const fingerprint = `${sample.path}:${sample.value}`;
        if (sentValues.get(name) !== fingerprint) {
          unsent.push(sample);
          sentValues.set(name, fingerprint);
        }
      }

      if (unsent.length === 0) return;
      const body = unsent.length === 1 ? JSON.stringify(unsent[0]) : JSON.stringify({ samples: unsent });
      const blob = new Blob([body], { type: 'application/json' });
      navigator.sendBeacon('/api/telemetry', blob);
    };

    const finalizeLcp = () => {
      lcpFinalized = true;
      if (latestLcpVal !== null) {
        updateMetric('LCP', latestLcpVal);
      }
    };

    try {
      const lcpObserver = new PerformanceObserver((list) => {
        if (lcpFinalized) return;
        const last = list.getEntries().at(-1);
        if (!last) return;
        latestLcpVal = Math.round(last.startTime);
        updateMetric('LCP', latestLcpVal);
      });
      lcpObserver.observe({ type: 'largest-contentful-paint', buffered: true });
      observers.push(lcpObserver);
    } catch {
      // Unsupported observer entry type
    }

    try {
      const clsObserver = new PerformanceObserver((list) => {
        let changed = false;
        for (const entry of list.getEntries() as Array<
          PerformanceEntry & { hadRecentInput?: boolean; value?: number }
        >) {
          if (!entry.hadRecentInput && typeof entry.value === 'number' && entry.value > 0) {
            clsScore += entry.value;
            changed = true;
          }
        }
        if (changed || clsScore === 0) {
          updateMetric('CLS', Number(clsScore.toFixed(3)));
        }
      });
      clsObserver.observe({ type: 'layout-shift', buffered: true });
      observers.push(clsObserver);
    } catch {
      // Unsupported observer entry type
    }

    try {
      const paintObserver = new PerformanceObserver((list) => {
        for (const entry of list.getEntries()) {
          if (entry.name === 'first-contentful-paint') {
            updateMetric('FCP', Math.round(entry.startTime));
            paintObserver.disconnect();
          }
        }
      });
      paintObserver.observe({ type: 'paint', buffered: true });
      observers.push(paintObserver);
    } catch {
      // Unsupported observer entry type
    }

    try {
      const navEntry = performance.getEntriesByType('navigation')[0] as
        | PerformanceNavigationTiming
        | undefined;
      if (navEntry && navEntry.responseStart > 0) {
        const ttfb = Math.round(Math.max(0, navEntry.responseStart - navEntry.requestStart));
        updateMetric('TTFB', ttfb);
      }
    } catch {
      // Unsupported navigation timing entry
    }

    try {
      const inpObserver = new PerformanceObserver((list) => {
        let updated = false;
        for (const entry of list.getEntries() as Array<
          PerformanceEntry & { interactionId?: number; duration?: number }
        >) {
          if (entry.interactionId && typeof entry.duration === 'number' && entry.duration > maxInteraction) {
            maxInteraction = entry.duration;
            updated = true;
          }
        }
        if (updated && maxInteraction > 0) {
          updateMetric('INP', Math.round(maxInteraction));
        }
      });
      inpObserver.observe({ type: 'event', buffered: true });
      observers.push(inpObserver);
    } catch {
      // Unsupported observer entry type
    }

    const onFirstInteraction = () => {
      finalizeLcp();
    };
    const onVisibilityChange = () => {
      if (document.visibilityState === 'hidden') {
        finalizeLcp();
        flushMetrics();
      }
    };
    const onPageHide = () => {
      finalizeLcp();
      flushMetrics();
    };

    window.addEventListener('pointerdown', onFirstInteraction, { once: true, capture: true, passive: true });
    window.addEventListener('keydown', onFirstInteraction, { once: true, capture: true, passive: true });
    document.addEventListener('visibilitychange', onVisibilityChange);
    window.addEventListener('pagehide', onPageHide);

    return () => {
      finalizeLcp();
      flushMetrics();
      window.removeEventListener('pointerdown', onFirstInteraction, true);
      window.removeEventListener('keydown', onFirstInteraction, true);
      document.removeEventListener('visibilitychange', onVisibilityChange);
      window.removeEventListener('pagehide', onPageHide);
      for (const obs of observers) obs.disconnect();
    };
  }, []);

  return null;
}
