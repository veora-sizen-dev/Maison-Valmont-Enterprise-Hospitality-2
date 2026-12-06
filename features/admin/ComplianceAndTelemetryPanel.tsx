'use client';
/*
 * Copyright (c) [YEAR] [OWNER_LEGAL_NAME]. All rights reserved.
 * Licensed under the Proprietary Commercial License (SEE LICENSE IN LICENSE).
 */

import React, { useCallback, useEffect, useState } from 'react';
import { Activity, CheckCircle2, RefreshCw, ShieldCheck } from 'lucide-react';
import { useAuth } from '../../shared/api/auth/AuthProvider';
import { usePlatformData } from '../../shared/api/dal/PlatformDataProvider';
import type { RumTelemetrySnapshot } from '../../shared/lib/telemetry-store';

interface ErasureQueueItem {
  id: string;
  ownerUid?: string;
  email?: string;
  status?: 'pending' | 'completed';
  requestedAt?: string;
  updatedAt?: string;
}

export function ComplianceAndTelemetryPanel() {
  const { getIdToken } = useAuth();
  const { adapterId, pushToast } = usePlatformData();

  const [telemetry, setTelemetry] = useState<RumTelemetrySnapshot | null>(null);
  const [telemetryError, setTelemetryError] = useState<string | null>(null);
  const [loadingTelemetry, setLoadingTelemetry] = useState(true);

  const [erasureQueue, setErasureQueue] = useState<ErasureQueueItem[]>([]);
  const [erasureError, setErasureError] = useState<string | null>(null);
  const [loadingErasure, setLoadingErasure] = useState(true);
  const [resolvingId, setResolvingId] = useState<string | null>(null);

  const loadData = useCallback(async () => {
    setLoadingTelemetry(true);
    setLoadingErasure(true);
    setTelemetryError(null);
    setErasureError(null);

    const token = await getIdToken();
    if (!token) {
      const msg =
        adapterId === 'mock'
          ? 'Sign in with a verified staff token to inspect live server RUM SLOs and DPO queue.'
          : 'Verified staff authentication token is required to load live SLO & GDPR metrics.';
      setTelemetryError(msg);
      setErasureError(msg);
      setLoadingTelemetry(false);
      setLoadingErasure(false);
      return;
    }

    await Promise.all([
      fetch('/api/telemetry', {
        headers: { Authorization: `Bearer ${token}` },
      })
        .then(async (res) => {
          const json = (await res.json()) as RumTelemetrySnapshot & { error?: string };
          if (!res.ok) throw new Error(json.error || 'Unable to load telemetry SLOs');
          setTelemetry(json);
        })
        .catch((err) => {
          setTelemetryError(err instanceof Error ? err.message : 'Unable to load telemetry SLOs');
        })
        .finally(() => setLoadingTelemetry(false)),

      fetch('/api/gdpr?scope=admin', {
        headers: { Authorization: `Bearer ${token}` },
      })
        .then(async (res) => {
          const json = (await res.json()) as { requests?: ErasureQueueItem[]; error?: string };
          if (!res.ok) throw new Error(json.error || 'Unable to load DPO erasure queue');
          setErasureQueue(json.requests || []);
        })
        .catch((err) => {
          setErasureError(err instanceof Error ? err.message : 'Unable to load DPO erasure queue');
        })
        .finally(() => setLoadingErasure(false)),
    ]);
  }, [adapterId, getIdToken]);

  useEffect(() => {
    queueMicrotask(() => {
      void loadData();
    });
  }, [loadData]);

  const handleResolveRequest = async (requestId: string) => {
    setResolvingId(requestId);
    try {
      const token = await getIdToken();
      if (!token) throw new Error('Verified staff session required.');
      const res = await fetch('/api/gdpr', {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ requestId, status: 'completed' }),
      });
      const json = (await res.json()) as { request?: ErasureQueueItem; error?: string };
      if (!res.ok) throw new Error(json.error || 'Unable to complete erasure request');

      setErasureQueue((prev) =>
        prev.map((item) => (item.id === requestId ? { ...item, status: 'completed' } : item))
      );
      pushToast({
        title: `GDPR Request ${requestId} Completed`,
        description: 'Mutable personal documents verified deleted.',
        tone: 'success',
      });
    } catch (err) {
      pushToast({
        title: 'Resolution Failed',
        description: err instanceof Error ? err.message : 'Unable to resolve request.',
        tone: 'error',
      });
    } finally {
      setResolvingId(null);
    }
  };

  return (
    <div className="space-y-8">
      {/* Section 1: Core Web Vitals & Error-Budget SLO Monitor */}
      <section className="rounded-xl bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-800 p-6 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <Activity className="w-4 h-4 text-[var(--mv-accent)]" aria-hidden="true" />
            <div>
              <h2 className="font-display text-2xl font-semibold">Core Web Vitals & SLO Monitor</h2>
              <p className="text-xs text-stone-500">
                Live p75 telemetry aggregator (LCP, INP, CLS, FCP, TTFB) against 75% good-rating SLO budget.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => void loadData()}
            className="inline-flex items-center gap-1.5 rounded-lg border border-stone-300 dark:border-stone-700 px-3 py-1.5 text-xs font-medium hover:bg-stone-100 dark:hover:bg-stone-800"
          >
            <RefreshCw className="w-3.5 h-3.5" aria-hidden="true" />
            Refresh
          </button>
        </div>

        {loadingTelemetry ? (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 animate-pulse">
            <div className="h-24 rounded-lg bg-stone-100 dark:bg-stone-800" />
            <div className="h-24 rounded-lg bg-stone-100 dark:bg-stone-800" />
            <div className="h-24 rounded-lg bg-stone-100 dark:bg-stone-800" />
          </div>
        ) : telemetryError ? (
          <div className="rounded-lg border border-amber-200 dark:border-amber-900 bg-amber-50/60 dark:bg-amber-950/30 p-4 text-xs text-amber-900 dark:text-amber-200">
            {telemetryError}
          </div>
        ) : telemetry ? (
          <div className="space-y-5">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div className="rounded-lg border border-stone-200 dark:border-stone-800 p-4">
                <p className="text-xs text-stone-500">Overall SLO Compliance</p>
                <p className="font-mono tabular-nums text-2xl font-semibold mt-1">
                  {telemetry.overallSloCompliancePercent}%
                </p>
                <p className="text-[11px] text-stone-500 mt-0.5">Target &ge; {telemetry.sloTargetPercent}% good</p>
              </div>
              <div className="rounded-lg border border-stone-200 dark:border-stone-800 p-4">
                <p className="text-xs text-stone-500">Error Budget Remaining</p>
                <p className="font-mono tabular-nums text-2xl font-semibold mt-1">
                  {telemetry.errorBudgetRemainingPercent}%
                </p>
                <p className="text-[11px] text-stone-500 mt-0.5">Allowance before SLO burn</p>
              </div>
              <div className="rounded-lg border border-stone-200 dark:border-stone-800 p-4">
                <p className="text-xs text-stone-500">Buffered RUM Samples</p>
                <p className="font-mono tabular-nums text-2xl font-semibold mt-1">
                  {telemetry.totalSamples}
                </p>
                <p className="text-[11px] text-stone-500 mt-0.5">Sliding window (max 500)</p>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
              {telemetry.metrics.map((metric) => (
                <div key={metric.name} className="rounded-lg border border-stone-200 dark:border-stone-800 p-3.5 space-y-1 text-xs">
                  <div className="flex items-center justify-between">
                    <span className="font-semibold">{metric.name}</span>
                    <span className={metric.sloMet ? 'text-emerald-700 dark:text-emerald-400 font-medium' : 'text-red-700 dark:text-red-400 font-medium'}>
                      {metric.sloMet ? 'SLO Met' : 'Alert'}
                    </span>
                  </div>
                  <p className="font-mono tabular-nums text-lg font-semibold">
                    {metric.count === 0
                      ? '—'
                      : metric.unit === 'ms'
                        ? `${metric.p75} ms`
                        : metric.p75}
                  </p>
                  <p className="text-[11px] text-stone-500 font-mono tabular-nums">
                    p75 target &le; {metric.targetGoodThreshold}{metric.unit === 'ms' ? ' ms' : ''} · {metric.goodRatePercent}% good ({metric.count})
                  </p>
                </div>
              ))}
            </div>

            {telemetry.topRoutes.length > 0 && (
              <div className="overflow-x-auto">
                <table className="w-full text-start text-xs">
                  <thead className="border-b border-stone-200 dark:border-stone-800 text-stone-500">
                    <tr>
                      <th className="py-2 pe-4 font-medium text-start">Route</th>
                      <th className="py-2 px-3 font-medium text-end">Samples</th>
                      <th className="py-2 px-3 font-medium text-end">Good %</th>
                      <th className="py-2 px-3 font-medium text-end">LCP p75</th>
                      <th className="py-2 px-3 font-medium text-end">INP p75</th>
                      <th className="py-2 ps-3 font-medium text-end">CLS p75</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-stone-100 dark:divide-stone-800 font-mono tabular-nums">
                    {telemetry.topRoutes.map((route) => (
                      <tr key={route.path}>
                        <td className="py-2 pe-4 text-start">{route.path}</td>
                        <td className="py-2 px-3 text-end">{route.sampleCount}</td>
                        <td className="py-2 px-3 text-end">{route.goodRatePercent}%</td>
                        <td className="py-2 px-3 text-end">{route.lcpP75Ms !== null ? `${route.lcpP75Ms} ms` : '—'}</td>
                        <td className="py-2 px-3 text-end">{route.inpP75Ms !== null ? `${route.inpP75Ms} ms` : '—'}</td>
                        <td className="py-2 ps-3 text-end">{route.clsP75 !== null ? route.clsP75 : '—'}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        ) : null}
      </section>

      {/* Section 2: GDPR Article 17 DPO Governance Queue */}
      <section className="rounded-xl bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-800 p-6 space-y-4">
        <div className="flex items-center gap-2">
          <ShieldCheck className="w-4 h-4 text-[var(--mv-accent)]" aria-hidden="true" />
          <div>
            <h2 className="font-display text-2xl font-semibold">GDPR Article 17 Erasure Governance</h2>
            <p className="text-xs text-stone-500">
              Review guest Right-to-Erasure tickets submitted via /account or DELETE /api/gdpr and finalize DPO sign-off.
            </p>
          </div>
        </div>

        {loadingErasure ? (
          <div className="h-24 rounded-lg bg-stone-100 dark:bg-stone-800 animate-pulse" />
        ) : erasureError ? (
          <div className="rounded-lg border border-amber-200 dark:border-amber-900 bg-amber-50/60 dark:bg-amber-950/30 p-4 text-xs text-amber-900 dark:text-amber-200">
            {erasureError}
          </div>
        ) : erasureQueue.length === 0 ? (
          <p className="text-xs text-stone-500 py-4">
            No pending or historical GDPR Article 17 erasure requests recorded.
          </p>
        ) : (
          <div className="divide-y divide-stone-100 dark:divide-stone-800 text-xs">
            {erasureQueue.map((reqItem) => {
              const isCompleted = reqItem.status === 'completed';
              return (
                <div key={reqItem.id} className="py-3 flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <p className="font-mono font-medium">{reqItem.id}</p>
                    <p className="text-stone-500">
                      UID: {reqItem.ownerUid || '—'} · Email: {reqItem.email || 'redacted'} · Requested:{' '}
                      {reqItem.requestedAt ? new Date(reqItem.requestedAt).toLocaleString() : '—'}
                    </p>
                  </div>
                  <div className="flex items-center gap-3">
                    <span
                      className={`font-medium capitalize ${
                        isCompleted ? 'text-emerald-700 dark:text-emerald-400' : 'text-amber-700 dark:text-amber-400'
                      }`}
                    >
                      {reqItem.status || 'pending'}
                    </span>
                    {isCompleted ? (
                      <span className="inline-flex items-center gap-1 text-emerald-700 dark:text-emerald-400">
                        <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                        Signed Off
                      </span>
                    ) : (
                      <button
                        type="button"
                        disabled={resolvingId === reqItem.id}
                        onClick={() => void handleResolveRequest(reqItem.id)}
                        className="rounded-lg bg-[var(--mv-accent)] text-white px-3 py-1.5 font-medium hover:opacity-90 disabled:opacity-50"
                      >
                        {resolvingId === reqItem.id ? 'Completing...' : 'Complete Erasure'}
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
