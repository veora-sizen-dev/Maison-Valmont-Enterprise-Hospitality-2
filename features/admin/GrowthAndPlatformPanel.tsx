'use client';
/*
 * Copyright (c) [YEAR] [OWNER_LEGAL_NAME]. All rights reserved.
 * Licensed under the Proprietary Commercial License (SEE LICENSE IN LICENSE).
 */

import React, { useState } from 'react';
import { CheckCircle2, Play, RotateCcw, Sparkles } from 'lucide-react';
import { useDomainQuery, usePlatformData } from '../../shared/api/dal/PlatformDataProvider';
import { useTheme } from '../../shared/theme/ThemeProvider';
import { DEFAULT_DESIGN_TOKENS, DesignTokens, THEME_PRESETS } from '../../shared/theme/tokens';
import { useAuth } from '../../shared/api/auth/AuthProvider';
import {
  API_SCOPE_MAP,
  ActionId,
  ROLES,
  RESOURCES,
  ResourceId,
  RoleId,
} from '../../shared/api/rbac/rbac';
import {
  ContractTestResult,
  listAvailableAdapters,
  runAdapterContractTests,
} from '../../shared/api/adapters/external-adapters';
import { seedTemplateCatalogToFirestore } from '../../shared/api/adapters/firebase-adapter';
import { AdapterId } from '../../shared/api/dal/repository';
import { Offer, Review, TenantSettings } from '../../shared/api/contracts/schemas';

export function GrowthAndPlatformPanel({ initialView = 'theme' }: { initialView?: 'growth' | 'theme' | 'rbac' | 'integrations' }) {
  const {
    adapterId,
    setAdapterId,
    environment,
    setEnvironment,
    provider,
    health,
    refreshHealth,
    fieldMappings,
    updateFieldMapping,
    featureFlags,
    toggleFeatureFlag,
    invalidateAll,
    invalidateDomains,
    pushToast,
    tenantId,
    branchId,
  } = usePlatformData();
  const { tokens, updateTokens, resetTokens, mode, toggleMode } = useTheme();
  const { user, isVerifiedAdmin, switchRole, roleMatrix, togglePermission, getIdToken } = useAuth();
  const { data: offers, loading: offersLoading } = useDomainQuery<Offer>('offers');
  const { data: reviews, loading: reviewsLoading } = useDomainQuery<Review>('reviews');

  const [tab, setTab] = useState<'growth' | 'theme' | 'rbac' | 'integrations'>(initialView);
  const [contractResults, setContractResults] = useState<ContractTestResult[]>([]);
  const [couponCode, setCouponCode] = useState('');
  const [couponDiscount, setCouponDiscount] = useState('15');
  const [replyDrafts, setReplyDrafts] = useState<Record<string, string>>({});
  const [draftingReviewId, setDraftingReviewId] = useState<string | null>(null);
  const [publishingTokens, setPublishingTokens] = useState(false);

  const [seedingCatalog, setSeedingCatalog] = useState(false);

  const adapters = listAvailableAdapters();

  const persistTenantSettings = async (patch: Record<string, unknown>, toastTitle?: string) => {
    if (!isVerifiedAdmin) return;
    setPublishingTokens(true);
    try {
      await (provider.settings as unknown as {
        update: (id: string, data: Partial<TenantSettings> & Record<string, unknown>) => Promise<TenantSettings>;
      }).update(tenantId, patch);
      await provider.auditLogs.create({
        actorEmail: user.email || 'staff-session',
        actorRole: user.role,
        action: toastTitle || 'Updated tenant settings',
        resource: 'settings',
        branchId,
        timestamp: new Date().toISOString(),
      });
      if (toastTitle) {
        pushToast({ title: toastTitle, tone: 'success' });
      }
    } catch (err) {
      pushToast({
        title: 'Cloud Save Failed',
        description: err instanceof Error ? err.message : 'Could not update tenant settings.',
        tone: 'error',
      });
    } finally {
      setPublishingTokens(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="font-display text-2xl font-semibold">Growth, Branding, RBAC & Backend Integrations</h2>
        <div className="flex flex-wrap gap-1 p-1 rounded-lg bg-stone-100 dark:bg-stone-800 text-xs">
          {(
            [
              { id: 'theme', label: 'Theme & White-Label' },
              { id: 'rbac', label: '14-Role RBAC Matrix' },
              { id: 'integrations', label: 'DAL Adapters & Schema' },
              { id: 'growth', label: 'Offers, Reviews & CMS' },
            ] as const
          ).map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id)}
              className={`px-3 py-1.5 rounded-md font-medium whitespace-nowrap ${
                tab === t.id ? 'bg-white dark:bg-stone-900 shadow-xs' : 'text-stone-500'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>
      </div>

      {/* Runtime Theme & White-Label Editor */}
      {tab === 'theme' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 text-xs">
          <div className="lg:col-span-7 rounded-xl bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-800 p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="font-semibold text-sm">Runtime Design Token & White-Label Editor</h3>
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  disabled={!isVerifiedAdmin || publishingTokens}
                  onClick={() => {
                    resetTokens();
                    void persistTenantSettings({ themeTokens: DEFAULT_DESIGN_TOKENS }, 'Theme Defaults Published');
                  }}
                  className="inline-flex items-center gap-1 text-stone-500 hover:underline disabled:opacity-40"
                >
                  <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                  Reset Defaults
                </button>
                <button
                  type="button"
                  disabled={!isVerifiedAdmin || publishingTokens}
                  onClick={() => void persistTenantSettings({ themeTokens: tokens }, 'Brand Tokens Published to Firestore')}
                  className="rounded-lg bg-[var(--mv-accent)] text-white px-3 py-1.5 font-medium disabled:opacity-40"
                >
                  {publishingTokens ? 'Saving...' : 'Publish to Cloud'}
                </button>
              </div>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label htmlFor="wl-brand" className="block font-medium mb-1">Brand Wordmark</label>
                <input
                  id="wl-brand"
                  type="text"
                  value={tokens.brandName}
                  onChange={(e) => updateTokens({ brandName: e.target.value })}
                  className="w-full rounded-lg border border-stone-300 dark:border-stone-700 bg-transparent px-3 py-2"
                />
              </div>
              <div>
                <label htmlFor="wl-accent" className="block font-medium mb-1">Primary Accent Hex</label>
                <div className="flex items-center gap-2">
                  <input
                    id="wl-accent"
                    type="color"
                    value={tokens.accentHex}
                    onChange={(e) => updateTokens({ accentHex: e.target.value })}
                    className="h-9 w-12 rounded border border-stone-300"
                  />
                  <input
                    type="text"
                    value={tokens.accentHex}
                    onChange={(e) => updateTokens({ accentHex: e.target.value })}
                    aria-label="Primary Accent Hex Text"
                    className="flex-1 rounded-lg border border-stone-300 dark:border-stone-700 bg-transparent px-3 py-2 font-mono"
                  />
                </div>
              </div>
              <div>
                <label htmlFor="wl-radius" className="block font-medium mb-1">Corner Radius ({tokens.radiusPx}px)</label>
                <input
                  id="wl-radius"
                  type="range"
                  min={0}
                  max={24}
                  value={tokens.radiusPx}
                  onChange={(e) => updateTokens({ radiusPx: Number(e.target.value) })}
                  className="w-full"
                />
              </div>
              <div className="flex items-end">
                <button
                  type="button"
                  onClick={toggleMode}
                  className="w-full py-2 rounded-lg border border-stone-300 dark:border-stone-700 font-medium"
                >
                  Active Mode: {mode.toUpperCase()} (Switch)
                </button>
              </div>
            </div>
          </div>

          <div className="lg:col-span-5 rounded-xl bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-800 p-5 space-y-3">
            <h3 className="font-semibold text-sm">White-Label Presets & Feature Flags</h3>
            {THEME_PRESETS.map((p) => (
              <button
                key={p.id}
                type="button"
                onClick={() => {
                  const nextTokens: DesignTokens = { ...tokens, ...p.tokens };
                  updateTokens(p.tokens);
                  void persistTenantSettings({ themeTokens: nextTokens }, `Applied ${p.label}`);
                }}
                className="w-full text-start rounded-lg border border-stone-200 dark:border-stone-800 px-3 py-2 hover:border-[var(--mv-accent)]"
              >
                {p.label}
              </button>
            ))}
            <div className="pt-2 border-t border-stone-200 dark:border-stone-800 space-y-2">
              {Object.entries(featureFlags).map(([flag, val]) => (
                <label key={flag} className="flex items-center justify-between">
                  <span className="font-mono text-[11px]">{flag}</span>
                  <input
                    type="checkbox"
                    checked={val}
                    onChange={() => {
                      const typedFlag = flag as keyof typeof featureFlags;
                      toggleFeatureFlag(typedFlag);
                      void persistTenantSettings({
                        featureFlags: { ...featureFlags, [typedFlag]: !featureFlags[typedFlag] },
                      });
                    }}
                  />
                </label>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* 14-Role RBAC Permission Matrix Editor */}
      {tab === 'rbac' && (
        <div className="space-y-4 text-xs">
          <div className="rounded-xl bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-800 p-4 flex flex-wrap items-center justify-between gap-3">
            <div>
              <p className="font-semibold">Live Role Impersonation / Simulator</p>
              <p className="text-stone-500">Switch active role to verify component guards and PII field masking.</p>
            </div>
            <select
              value={user.role}
              onChange={(e) => switchRole(e.target.value as RoleId)}
              aria-label="Simulate active RBAC role"
              className="rounded-lg border border-stone-300 dark:border-stone-700 bg-white dark:bg-stone-900 px-3 py-2 font-mono"
            >
              {ROLES.map((r) => (
                <option key={r} value={r}>{roleMatrix[r].label} ({r})</option>
              ))}
            </select>
          </div>

          <div className="rounded-xl bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-800 overflow-x-auto">
            <table className="w-full text-[11px] text-start">
              <thead className="border-b border-stone-200 dark:border-stone-800 text-stone-500">
                <tr>
                  <th className="py-2.5 px-3">Resource (API Scope)</th>
                  {(['guest', 'customer', 'waiter_host', 'kitchen', 'receptionist', 'branch_manager', 'finance', 'super_admin'] as const).map((r) => (
                    <th key={r} className="py-2.5 px-2 text-center font-mono">{r}</th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-100 dark:divide-stone-800">
                {RESOURCES.slice(0, 12).map((res: ResourceId) => (
                  <tr key={res}>
                    <td className="py-2 px-3">
                      <span className="font-semibold capitalize">{res}</span>
                      <span className="block font-mono text-[10px] text-stone-400">{API_SCOPE_MAP[res]}</span>
                    </td>
                    {(['guest', 'customer', 'waiter_host', 'kitchen', 'receptionist', 'branch_manager', 'finance', 'super_admin'] as const).map((r) => {
                      const canWrite = roleMatrix[r].permissions[res]?.includes('write') ?? false;
                      const canRead = roleMatrix[r].permissions[res]?.includes('read') ?? false;
                      const toggleAction: ActionId = canRead ? 'write' : 'read';
                      return (
                        <td key={r} className="py-2 px-2 text-center">
                          <button
                            type="button"
                            disabled={!isVerifiedAdmin}
                            onClick={() => togglePermission(r, res, toggleAction)}
                            className={`px-2 py-0.5 rounded font-mono disabled:opacity-40 ${
                              canWrite
                                ? 'bg-[var(--mv-accent)] text-white'
                                : canRead
                                ? 'bg-stone-200 dark:bg-stone-800 text-stone-800 dark:text-stone-200'
                                : 'text-stone-400'
                            }`}
                          >
                            {canWrite ? 'RW' : canRead ? 'R' : '—'}
                          </button>
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* DAL Adapter Switcher, Schema Mapper, Contract Tests & Integrations */}
      {tab === 'integrations' && (
        <div className="space-y-6 text-xs">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <div className="lg:col-span-7 rounded-xl bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-800 p-5 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h3 className="font-semibold text-sm">Provider-Agnostic DAL Adapter Switcher</h3>
                  <p className="text-stone-500">Hot-swap backend infrastructure with zero UI component changes.</p>
                </div>
                <select
                  value={environment}
                  onChange={(e) => setEnvironment(e.target.value as 'development' | 'staging' | 'production')}
                  aria-label="Target Environment"
                  className="rounded-lg border border-stone-300 dark:border-stone-700 bg-white dark:bg-stone-900 px-2.5 py-1.5 font-mono"
                >
                  <option value="development">development</option>
                  <option value="staging">staging</option>
                  <option value="production">production</option>
                </select>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 max-h-72 overflow-y-auto">
                {adapters.map((adp) => {
                  const active = adapterId === adp.id;
                  return (
                    <button
                      key={adp.id}
                      type="button"
                      onClick={() => {
                        setAdapterId(adp.id as AdapterId);
                        pushToast({ title: `Switched Adapter → ${adp.label}`, description: adp.transport, tone: 'success' });
                      }}
                      className={`rounded-lg border p-3 text-start transition-colors ${
                        active
                          ? 'border-[var(--mv-accent)] bg-stone-50 dark:bg-stone-800'
                          : 'border-stone-200 dark:border-stone-800'
                      }`}
                    >
                      <p className="font-semibold">{adp.label}</p>
                      <p className="text-[11px] text-stone-500 mt-0.5">{adp.transport}</p>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="lg:col-span-5 rounded-xl bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-800 p-5 space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="font-semibold text-sm">Backend Health & Contract Tests</h3>
                <button type="button" onClick={refreshHealth} className="text-[var(--mv-accent)] hover:underline">
                  Probe Health
                </button>
              </div>
              {health && (
                <div className="rounded-lg bg-stone-50 dark:bg-stone-950 p-3 font-mono space-y-1">
                  <p>Adapter: {health.adapterId} ({health.status})</p>
                  <p>Latency: {health.latencyMs}ms · API {health.apiVersion}</p>
                  <p>Circuit Breaker: {health.circuitState}</p>
                </div>
              )}

              <button
                type="button"
                onClick={async () => {
                  const res = await runAdapterContractTests(provider);
                  setContractResults(res);
                }}
                className="w-full py-2 rounded-lg bg-[var(--mv-accent)] text-white font-medium flex items-center justify-center gap-1.5"
              >
                <Play className="w-3.5 h-3.5" aria-hidden="true" />
                Run Adapter Contract Suite
              </button>

              {contractResults.length > 0 && (
                <div className="space-y-1.5">
                  {contractResults.map((r) => (
                    <div key={r.suite} className="flex items-center justify-between border-b border-stone-100 dark:border-stone-800 pb-1">
                      <span className="flex items-center gap-1.5">
                        <CheckCircle2 className={`w-3.5 h-3.5 ${r.passed ? 'text-emerald-600' : 'text-red-600'}`} />
                        {r.suite}
                      </span>
                      <span className="font-mono">{r.latencyMs}ms</span>
                    </div>
                  ))}
                </div>
              )}

              <div className="pt-3 border-t border-stone-200 dark:border-stone-800 space-y-2">
                <p className="font-semibold">Catalog Onboarding (Storefront Templates Only)</p>
                <p className="text-stone-500">
                  Publishes baseline storefront menu items, dining tables, suites, offers, and settings to Firestore without synthetic orders or PII.
                </p>
                <button
                  type="button"
                  disabled={!isVerifiedAdmin || seedingCatalog}
                  onClick={async () => {
                    setSeedingCatalog(true);
                    try {
                      const res = await seedTemplateCatalogToFirestore();
                      invalidateAll();
                      pushToast({
                        title: 'Storefront Catalog Initialized',
                        description: `${res.seededCount} catalog documents written to Firestore.`,
                        tone: 'success',
                      });
                    } catch (err) {
                      pushToast({
                        title: 'Catalog Initialization Failed',
                        description: err instanceof Error ? err.message : 'Unable to write catalog templates.',
                        tone: 'error',
                      });
                    } finally {
                      setSeedingCatalog(false);
                    }
                  }}
                  className="w-full py-2 rounded-lg border border-stone-300 dark:border-stone-700 font-medium hover:bg-stone-50 dark:hover:bg-stone-800 disabled:opacity-45"
                >
                  {seedingCatalog ? 'Publishing Storefront Templates...' : 'Initialize Sample Hospitality Catalog'}
                </button>
              </div>
            </div>
          </div>

          {/* Live Schema Field-Mapper */}
          <div className="rounded-xl bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-800 p-5 space-y-3">
            <h3 className="font-semibold text-sm">Editable Schema Field-Mapping Layer (menu domain)</h3>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              {Object.entries(fieldMappings.menu || {}).map(([domainKey, extKey]) => (
                <div key={domainKey} className="flex items-center gap-2">
                  <span className="font-mono w-24 text-stone-500">{domainKey}</span>
                  <input
                    type="text"
                    value={extKey}
                    onChange={(e) => updateFieldMapping('menu', domainKey, e.target.value)}
                    aria-label={`External column mapping for ${domainKey}`}
                    className="flex-1 rounded border border-stone-300 dark:border-stone-700 bg-transparent px-2 py-1 font-mono"
                  />
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Growth & Content Tools */}
      {tab === 'growth' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 text-xs">
          <div className="rounded-xl bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-800 p-5 space-y-4">
            <h3 className="font-semibold text-sm">Offer & Coupon Builder</h3>
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                if (!couponCode.trim() || !isVerifiedAdmin) return;
                const cleanCode = couponCode.trim().toUpperCase();
                await provider.offers.create({
                  tenantId,
                  code: cleanCode,
                  title: `${couponDiscount}% Hospitality Privilege`,
                  subtitle: 'Created via Growth Console',
                  domain: 'bundle',
                  discountType: 'percent',
                  discountValue: Number(couponDiscount) || 15,
                  minSpendCents: 0,
                  validUntil: '2027-06-01T00:00:00Z',
                  isFlashSale: false,
                  active: true,
                  image: '/images/hero-grand-hotel.jpg',
                });
                await provider.auditLogs.create({
                  actorEmail: user.email || 'staff-session',
                  actorRole: user.role,
                  action: `Published offer ${cleanCode}`,
                  resource: 'offers',
                  branchId,
                  timestamp: new Date().toISOString(),
                });
                setCouponCode('');
                invalidateDomains('offers');
                pushToast({ title: 'Offer Published', tone: 'success' });
              }}
              className="flex gap-2"
            >
              <input
                type="text"
                value={couponCode}
                onChange={(e) => setCouponCode(e.target.value)}
                placeholder="Code (e.g. WINTER20)"
                aria-label="Coupon code"
                className="flex-1 rounded-lg border border-stone-300 dark:border-stone-700 bg-transparent px-3 py-2 font-mono"
              />
              <input
                type="number"
                value={couponDiscount}
                onChange={(e) => setCouponDiscount(e.target.value)}
                aria-label="Discount percent"
                className="w-20 rounded-lg border border-stone-300 dark:border-stone-700 bg-transparent px-3 py-2 font-mono"
              />
              <button
                type="submit"
                disabled={!isVerifiedAdmin}
                className="rounded-lg bg-[var(--mv-accent)] text-white px-4 py-2 font-medium disabled:opacity-40"
              >
                Publish
              </button>
            </form>
            <div className="space-y-2">
              {offersLoading ? (
                <p className="text-stone-500">Loading active offers...</p>
              ) : offers.length === 0 ? (
                <p className="text-stone-500">No offers published yet.</p>
              ) : (
                offers.map((o) => (
                  <div key={o.id} className="border-t border-stone-100 dark:border-stone-800 pt-2 flex justify-between">
                    <span className="font-mono font-semibold">{o.code}</span>
                    <span>{o.title}</span>
                  </div>
                ))
              )}
            </div>
          </div>

          <div className="rounded-xl bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-800 p-5 space-y-4">
            <h3 className="font-semibold text-sm">Review Moderation & Reply Composer</h3>
            {reviewsLoading ? (
              <p className="text-stone-500">Loading guest reviews...</p>
            ) : reviews.length === 0 ? (
              <p className="text-stone-500">No guest reviews awaiting reply.</p>
            ) : (
              reviews.slice(0, 3).map((r) => (
                <div key={r.id} className="border-t border-stone-100 dark:border-stone-800 pt-3 space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <p className="font-medium">{r.authorName} · {r.rating}/5 — {r.title}</p>
                    <button
                      type="button"
                      disabled={!isVerifiedAdmin || draftingReviewId === r.id}
                      onClick={async () => {
                        setDraftingReviewId(r.id);
                        try {
                          const token = await getIdToken();
                          if (!token) throw new Error('Verified staff sign-in required.');
                          const res = await fetch('/api/admin/copilot', {
                            method: 'POST',
                            headers: {
                              'Content-Type': 'application/json',
                              Authorization: `Bearer ${token}`,
                            },
                            body: JSON.stringify({
                              mode: 'review_reply',
                              branchId: r.branchId || branchId,
                              tenantId,
                              authorName: r.authorName,
                              rating: r.rating,
                              domain: r.domain,
                              title: r.title,
                              comment: r.comment,
                            }),
                          });
                          const json = (await res.json()) as {
                            draftReply?: string;
                            detectedLanguage?: string;
                            toneSummary?: string;
                            error?: string;
                          };
                          if (!res.ok || !json.draftReply) {
                            throw new Error(json.error || 'Unable to draft response.');
                          }
                          setReplyDrafts((prev) => ({ ...prev, [r.id]: json.draftReply! }));
                          pushToast({
                            title: 'AI Reply Draft Ready',
                            description: `${json.detectedLanguage || 'Localized'} · ${json.toneSummary || 'Hospitality tone'}`,
                            tone: 'success',
                          });
                        } catch (err) {
                          pushToast({
                            title: 'AI Draft Unavailable',
                            description: err instanceof Error ? err.message : 'Unable to generate draft.',
                            tone: 'warning',
                          });
                        } finally {
                          setDraftingReviewId(null);
                        }
                      }}
                      className="inline-flex items-center gap-1 rounded border border-stone-300 dark:border-stone-700 px-2 py-1 text-[11px] font-medium hover:bg-stone-100 dark:hover:bg-stone-800 disabled:opacity-40 shrink-0"
                    >
                      <Sparkles className="w-3 h-3 text-[var(--mv-accent)]" aria-hidden="true" />
                      {draftingReviewId === r.id ? 'Drafting...' : 'AI Draft Reply'}
                    </button>
                  </div>
                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={replyDrafts[r.id] ?? r.reply ?? ''}
                      onChange={(e) => setReplyDrafts((prev) => ({ ...prev, [r.id]: e.target.value }))}
                      placeholder="Write official house response..."
                      aria-label={`Reply to ${r.authorName}`}
                      className="flex-1 rounded border border-stone-300 dark:border-stone-700 bg-transparent px-2.5 py-1.5"
                    />
                    <button
                      type="button"
                      disabled={!isVerifiedAdmin}
                      onClick={async () => {
                        await provider.reviews.update(r.id, { reply: replyDrafts[r.id] || 'Thank you for dining with us.' });
                        await provider.auditLogs.create({
                          actorEmail: user.email || 'staff-session',
                          actorRole: user.role,
                          action: `Replied to review ${r.id}`,
                          resource: 'reviews',
                          branchId,
                          timestamp: new Date().toISOString(),
                        });
                        invalidateDomains('reviews');
                        pushToast({ title: 'Reply Published', tone: 'success' });
                      }}
                      className="rounded bg-[var(--mv-accent)] text-white px-3 py-1.5 font-medium disabled:opacity-40"
                    >
                      Reply
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  );
}
