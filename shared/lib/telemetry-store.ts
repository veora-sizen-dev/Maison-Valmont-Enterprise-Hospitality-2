/*
 * Copyright (c) [YEAR] [OWNER_LEGAL_NAME]. All rights reserved.
 * Licensed under the Proprietary Commercial License (SEE LICENSE IN LICENSE).
 */

export type RumMetricName = 'LCP' | 'CLS' | 'INP' | 'FCP' | 'TTFB';
export type RumMetricRating = 'good' | 'needs-improvement' | 'poor';

export interface RumTelemetrySample {
  name: RumMetricName;
  value: number;
  rating: RumMetricRating;
  path: string;
  recordedAt: string;
}

export interface RumMetricAggregate {
  name: RumMetricName;
  targetGoodThreshold: number;
  unit: 'ms' | 'score';
  count: number;
  p75: number;
  avg: number;
  goodCount: number;
  needsImprovementCount: number;
  poorCount: number;
  goodRatePercent: number;
  sloMet: boolean;
}

export interface RumRouteAggregate {
  path: string;
  sampleCount: number;
  goodRatePercent: number;
  lcpP75Ms: number | null;
  inpP75Ms: number | null;
  clsP75: number | null;
}

export interface RumTelemetrySnapshot {
  totalSamples: number;
  overallSloCompliancePercent: number;
  errorBudgetRemainingPercent: number;
  sloTargetPercent: number;
  metrics: RumMetricAggregate[];
  topRoutes: RumRouteAggregate[];
  recentSamples: RumTelemetrySample[];
  generatedAt: string;
}

const MAX_TELEMETRY_SAMPLES = 500;
const SLO_TARGET_PERCENT = 75;

const METRIC_SPEC: Record<RumMetricName, { targetGoodThreshold: number; unit: 'ms' | 'score' }> = {
  LCP: { targetGoodThreshold: 2500, unit: 'ms' },
  INP: { targetGoodThreshold: 200, unit: 'ms' },
  CLS: { targetGoodThreshold: 0.1, unit: 'score' },
  FCP: { targetGoodThreshold: 1800, unit: 'ms' },
  TTFB: { targetGoodThreshold: 800, unit: 'ms' },
};

const METRIC_ORDER: RumMetricName[] = ['LCP', 'INP', 'CLS', 'FCP', 'TTFB'];

const telemetryRingBuffer: RumTelemetrySample[] = [];

export function computePercentile(values: number[], percentile = 75): number {
  if (values.length === 0) return 0;
  const sorted = [...values].sort((a, b) => a - b);
  const rank = Math.ceil((percentile / 100) * sorted.length) - 1;
  const idx = Math.max(0, Math.min(sorted.length - 1, rank));
  return sorted[idx];
}

export function recordRumTelemetrySample(sample: Omit<RumTelemetrySample, 'recordedAt'> & { recordedAt?: string }): void {
  const normalizedPath = (sample.path || '/').trim().slice(0, 120) || '/';
  telemetryRingBuffer.push({
    name: sample.name,
    value: sample.value,
    rating: sample.rating,
    path: normalizedPath,
    recordedAt: sample.recordedAt || new Date().toISOString(),
  });
  while (telemetryRingBuffer.length > MAX_TELEMETRY_SAMPLES) {
    telemetryRingBuffer.shift();
  }
}

export function resetRumTelemetryForTests(): void {
  telemetryRingBuffer.length = 0;
}

export function buildRumTelemetrySnapshot(
  samples: readonly RumTelemetrySample[] = telemetryRingBuffer
): RumTelemetrySnapshot {
  const byMetric = new Map<RumMetricName, RumTelemetrySample[]>();
  const byRoute = new Map<string, RumTelemetrySample[]>();

  for (const name of METRIC_ORDER) {
    byMetric.set(name, []);
  }

  let totalGood = 0;
  for (const sample of samples) {
    byMetric.get(sample.name)?.push(sample);
    const list = byRoute.get(sample.path) || [];
    list.push(sample);
    byRoute.set(sample.path, list);
    if (sample.rating === 'good') totalGood += 1;
  }

  const metrics: RumMetricAggregate[] = METRIC_ORDER.map((name) => {
    const list = byMetric.get(name) || [];
    const spec = METRIC_SPEC[name];
    const values = list.map((item) => item.value);
    const count = list.length;
    const goodCount = list.filter((item) => item.rating === 'good').length;
    const needsImprovementCount = list.filter((item) => item.rating === 'needs-improvement').length;
    const poorCount = list.filter((item) => item.rating === 'poor').length;
    const rawP75 = computePercentile(values, 75);
    const p75 = spec.unit === 'score' ? Number(rawP75.toFixed(3)) : Math.round(rawP75);
    const rawAvg = count > 0 ? values.reduce((acc, val) => acc + val, 0) / count : 0;
    const avg = spec.unit === 'score' ? Number(rawAvg.toFixed(3)) : Math.round(rawAvg);
    const goodRatePercent = count > 0 ? Math.round((goodCount / count) * 100) : 100;
    const sloMet = count === 0 ? true : p75 <= spec.targetGoodThreshold && goodRatePercent >= SLO_TARGET_PERCENT;

    return {
      name,
      targetGoodThreshold: spec.targetGoodThreshold,
      unit: spec.unit,
      count,
      p75,
      avg,
      goodCount,
      needsImprovementCount,
      poorCount,
      goodRatePercent,
      sloMet,
    };
  });

  const topRoutes: RumRouteAggregate[] = Array.from(byRoute.entries())
    .map(([routePath, list]) => {
      const good = list.filter((s) => s.rating === 'good').length;
      const lcpVals = list.filter((s) => s.name === 'LCP').map((s) => s.value);
      const inpVals = list.filter((s) => s.name === 'INP').map((s) => s.value);
      const clsVals = list.filter((s) => s.name === 'CLS').map((s) => s.value);
      return {
        path: routePath,
        sampleCount: list.length,
        goodRatePercent: list.length > 0 ? Math.round((good / list.length) * 100) : 100,
        lcpP75Ms: lcpVals.length > 0 ? Math.round(computePercentile(lcpVals, 75)) : null,
        inpP75Ms: inpVals.length > 0 ? Math.round(computePercentile(inpVals, 75)) : null,
        clsP75: clsVals.length > 0 ? Number(computePercentile(clsVals, 75).toFixed(3)) : null,
      };
    })
    .sort((a, b) => b.sampleCount - a.sampleCount)
    .slice(0, 8);

  const totalSamples = samples.length;
  const overallSloCompliancePercent =
    totalSamples > 0 ? Math.round((totalGood / totalSamples) * 100) : 100;
  const maxAllowedPoor = 100 - SLO_TARGET_PERCENT;
  const actualPoor = 100 - overallSloCompliancePercent;
  const errorBudgetRemainingPercent =
    totalSamples === 0
      ? 100
      : Math.max(0, Math.min(100, Math.round(((maxAllowedPoor - actualPoor) / maxAllowedPoor) * 100)));

  return {
    totalSamples,
    overallSloCompliancePercent,
    errorBudgetRemainingPercent,
    sloTargetPercent: SLO_TARGET_PERCENT,
    metrics,
    topRoutes,
    recentSamples: [...samples].slice(-12).reverse(),
    generatedAt: new Date().toISOString(),
  };
}
