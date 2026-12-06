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

function sendMetric(metric: RumMetric) {
  if (typeof navigator === 'undefined' || typeof navigator.sendBeacon !== 'function') return;
  const blob = new Blob(
    [
      JSON.stringify({
        ...metric,
        path: typeof window !== 'undefined' ? window.location.pathname.slice(0, 120) : '/',
      }),
    ],
    { type: 'application/json' }
  );
  navigator.sendBeacon('/api/telemetry', blob);
}

export function RumObserver() {
  useEffect(() => {
    if (typeof window === 'undefined' || typeof PerformanceObserver === 'undefined') return;
    const metrics: RumMetric[] = [];
    const observers: PerformanceObserver[] = [];

    const record = (metric: RumMetric) => {
      metrics.push(metric);
      (window as unknown as { __VALMONT_RUM__?: RumMetric[] }).__VALMONT_RUM__ = metrics;
      sendMetric(metric);
    };

    try {
      let sentLcp = false;
      const lcpObserver = new PerformanceObserver((list) => {
        const last = list.getEntries().at(-1);
        if (!last || sentLcp) return;
        sentLcp = true;
        const val = Math.round(last.startTime);
        record({
          name: 'LCP',
          value: val,
          rating: val <= 2500 ? 'good' : val <= 4000 ? 'needs-improvement' : 'poor',
        });
      });
      lcpObserver.observe({ type: 'largest-contentful-paint', buffered: true });
      observers.push(lcpObserver);
    } catch {
      // Unsupported observer entry type
    }

    try {
      let clsScore = 0;
      let sentCls = false;
      const clsObserver = new PerformanceObserver((list) => {
        for (const entry of list.getEntries() as Array<PerformanceEntry & { hadRecentInput?: boolean; value?: number }>) {
          if (!entry.hadRecentInput && typeof entry.value === 'number') {
            clsScore += entry.value;
          }
        }
        if (!sentCls && clsScore > 0) {
          sentCls = true;
          const rounded = Number(clsScore.toFixed(3));
          record({
            name: 'CLS',
            value: rounded,
            rating: rounded <= 0.1 ? 'good' : rounded <= 0.25 ? 'needs-improvement' : 'poor',
          });
        }
      });
      clsObserver.observe({ type: 'layout-shift', buffered: true });
      observers.push(clsObserver);
    } catch {
      // Unsupported observer entry type
    }

    return () => {
      for (const obs of observers) obs.disconnect();
    };
  }, []);

  return null;
}
