'use client';
/*
 * Copyright (c) [YEAR] [OWNER_LEGAL_NAME]. All rights reserved.
 * Licensed under the Proprietary Commercial License (SEE LICENSE IN LICENSE).
 */

import React, { useEffect, useState } from 'react';
import dynamic from 'next/dynamic';
import Link from 'next/link';
import {
  Activity,
  BarChart3,
  BedDouble,
  KeyRound,
  Palette,
  Settings,
  ShieldAlert,
  ShieldCheck,
  UtensilsCrossed,
} from 'lucide-react';
import { usePlatformData } from '../../shared/api/dal/PlatformDataProvider';
import { useAuth } from '../../shared/api/auth/AuthProvider';

function ConsolePanelLoading() {
  return (
    <div className="space-y-4 animate-pulse" aria-busy="true" aria-label="Loading console module">
      <div className="h-24 rounded-xl bg-stone-200/70 dark:bg-stone-800/70" />
      <div className="h-48 rounded-xl bg-stone-200/50 dark:bg-stone-800/50" />
    </div>
  );
}

const ConsoleOverviewAndAnalytics = dynamic(
  () =>
    import('../../features/admin/ConsoleOverviewAndAnalytics').then(
      (m) => m.ConsoleOverviewAndAnalytics
    ),
  { ssr: false, loading: () => <ConsolePanelLoading /> }
);

const RestaurantOperationsPanel = dynamic(
  () =>
    import('../../features/admin/RestaurantOperationsPanel').then(
      (m) => m.RestaurantOperationsPanel
    ),
  { ssr: false, loading: () => <ConsolePanelLoading /> }
);

const HotelOperationsPanel = dynamic(
  () =>
    import('../../features/admin/HotelOperationsPanel').then(
      (m) => m.HotelOperationsPanel
    ),
  { ssr: false, loading: () => <ConsolePanelLoading /> }
);

const GrowthAndPlatformPanel = dynamic(
  () =>
    import('../../features/admin/GrowthAndPlatformPanel').then(
      (m) => m.GrowthAndPlatformPanel
    ),
  { ssr: false, loading: () => <ConsolePanelLoading /> }
);

const ComplianceAndTelemetryPanel = dynamic(
  () =>
    import('../../features/admin/ComplianceAndTelemetryPanel').then(
      (m) => m.ComplianceAndTelemetryPanel
    ),
  { ssr: false, loading: () => <ConsolePanelLoading /> }
);

type ConsoleSection = 'overview' | 'restaurant' | 'hotel' | 'theme' | 'rbac' | 'integrations' | 'compliance';

export function AdminConsoleWorkspace() {
  const { branchId, setBranchId, allBranches, activeBranch, platformMode, adapterId, tenantId, pushToast } = usePlatformData();
  const {
    user,
    isVerifiedAdmin,
    bootstrapStatus,
    refreshBootstrapStatus,
    claimInitialTenantOwner,
    hasPermission,
    signInWithGoogle,
  } = useAuth();
  const [section, setSection] = useState<ConsoleSection>('overview');
  const [bootstrapTenant, setBootstrapTenant] = useState(tenantId);
  const [setupSecret, setSetupSecret] = useState('');
  const [claiming, setClaiming] = useState(false);
  const [claimError, setClaimError] = useState<string | null>(null);

  useEffect(() => {
    void refreshBootstrapStatus();
  }, [refreshBootstrapStatus]);

  const allNavItems: Array<{
    id: ConsoleSection;
    label: string;
    icon: React.ReactNode;
    visible: boolean;
  }> = [
    { id: 'overview', label: 'Analytics & KPIs', icon: <BarChart3 className="w-4 h-4" />, visible: true },
    { id: 'restaurant', label: 'Restaurant & KDS', icon: <UtensilsCrossed className="w-4 h-4" />, visible: platformMode !== 'hotel' },
    { id: 'hotel', label: 'Hotel & Room Rack', icon: <BedDouble className="w-4 h-4" />, visible: platformMode !== 'restaurant' },
    { id: 'theme', label: 'White-Label & Growth', icon: <Palette className="w-4 h-4" />, visible: true },
    { id: 'rbac', label: 'RBAC Matrix', icon: <ShieldCheck className="w-4 h-4" />, visible: true },
    { id: 'compliance', label: 'Compliance & SLOs', icon: <Activity className="w-4 h-4" />, visible: true },
    { id: 'integrations', label: 'DAL & Integrations', icon: <Settings className="w-4 h-4" />, visible: true },
  ];
  const navItems = allNavItems.filter((item) => item.visible);

  const isStaffAuthorized =
    isVerifiedAdmin ||
    (user.role !== 'guest' && user.role !== 'customer' && user.role !== 'loyalty_member');

  const handleClaimOwnership = async (e: React.FormEvent) => {
    e.preventDefault();
    setClaimError(null);
    setClaiming(true);
    try {
      await claimInitialTenantOwner({
        tenantId: bootstrapTenant.trim() || 'valmont-group',
        setupSecret: setupSecret.trim() || undefined,
      });
      pushToast({
        title: 'Workspace Initialized',
        description: 'You are now registered as the Tenant Owner.',
        tone: 'success',
      });
    } catch (err) {
      setClaimError(err instanceof Error ? err.message : 'Unable to claim workspace ownership');
    } finally {
      setClaiming(false);
    }
  };

  return (
    <div className="min-h-[calc(100vh-4rem)] flex flex-col lg:flex-row">
      <aside className="w-full lg:w-64 shrink-0 border-b lg:border-b-0 lg:border-e border-stone-200 dark:border-stone-800 bg-white dark:bg-stone-950 p-4 space-y-6">
        <div className="space-y-1">
          <h1 className="text-xs font-semibold">Operations Console</h1>
          <p className="text-[11px] font-mono text-stone-500">
            Adapter: {adapterId} · Role: {user.role}
          </p>
        </div>

        <div>
          <label htmlFor="admin-branch-select" className="block text-[11px] font-medium text-stone-500 mb-1">
            Active Branch Scope
          </label>
          <select
            id="admin-branch-select"
            value={branchId}
            onChange={(e) => setBranchId(e.target.value)}
            className="w-full rounded-lg border border-stone-300 dark:border-stone-700 bg-white dark:bg-stone-900 px-2.5 py-1.5 text-xs"
          >
            {allBranches.map((b) => (
              <option key={b.id} value={b.id}>{b.name}</option>
            ))}
          </select>
        </div>

        <nav aria-label="Console modules" className="flex lg:flex-col gap-1 overflow-x-auto pb-1 lg:pb-0">
          {navItems.map((item) => (
            <button
              key={item.id}
              type="button"
              disabled={!isStaffAuthorized}
              onClick={() => setSection(item.id)}
              className={`flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs font-medium whitespace-nowrap transition-colors disabled:opacity-45 ${
                section === item.id
                  ? 'bg-[var(--mv-accent)] text-white'
                  : 'text-stone-600 dark:text-stone-300 hover:bg-stone-100 dark:hover:bg-stone-900'
              }`}
            >
              {item.icon}
              <span>{item.label}</span>
            </button>
          ))}
        </nav>

        <div className="hidden lg:block pt-4 border-t border-stone-200 dark:border-stone-800 text-xs space-y-1.5">
          <Link href="/" className="block text-stone-500 hover:underline">← Back to Public Site</Link>
          <Link href="/account" className="block text-stone-500 hover:underline">Guest Account Portal</Link>
          <Link href="/legal" className="block text-stone-500 hover:underline">Commercial License & Legal</Link>
        </div>
      </aside>

      <div className="flex-1 p-5 sm:p-8 space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-2 pb-4 border-b border-stone-200 dark:border-stone-800 text-xs">
          <p className="text-stone-500">
            Operations <span aria-hidden="true">/</span> {activeBranch.shortName}{' '}
            <span aria-hidden="true">/</span>{' '}
            <span className="text-stone-900 dark:text-stone-100 font-medium capitalize">{section}</span>
          </p>
          <p className="font-mono text-stone-500">
            Access: {isStaffAuthorized && hasPermission('orders', 'read', branchId) ? 'Authorized' : 'Restricted'}
          </p>
        </div>

        {!bootstrapStatus.loading && !bootstrapStatus.initialized && !isStaffAuthorized && (
          <div className="rounded-xl border border-emerald-300 dark:border-emerald-900 bg-emerald-50/40 dark:bg-emerald-950/20 p-6 max-w-xl mx-auto space-y-4">
            <div className="flex items-center gap-2 text-emerald-800 dark:text-emerald-300">
              <KeyRound className="w-5 h-5" aria-hidden="true" />
              <h2 className="font-display text-2xl font-semibold">First-Run Tenant Owner Setup</h2>
            </div>
            <p className="text-xs text-stone-600 dark:text-stone-300 leading-relaxed">
              This commercial deployment has no assigned Tenant Owner yet. Sign in with your verified Firebase account and complete the atomic one-time bootstrap below to claim Workspace Ownership.
            </p>
            {user.id === 'guest' || !user.emailVerified ? (
              <div className="flex flex-wrap gap-3">
                <button
                  type="button"
                  onClick={() => void signInWithGoogle()}
                  className="rounded-lg bg-[var(--mv-accent)] text-white px-4 py-2 text-xs font-medium hover:opacity-90"
                >
                  Sign In with Google
                </button>
                <Link
                  href="/account"
                  className="rounded-lg border border-stone-300 dark:border-stone-700 px-4 py-2 text-xs font-medium"
                >
                  Use Email & Password Sign-In
                </Link>
              </div>
            ) : (
              <form onSubmit={handleClaimOwnership} className="space-y-3 text-xs">
                {claimError && (
                  <p role="alert" className="rounded-lg bg-red-50 dark:bg-red-950/30 text-red-700 dark:text-red-300 px-3 py-2">
                    {claimError}
                  </p>
                )}
                <div>
                  <label htmlFor="boot-tenant" className="block font-medium mb-1">Tenant Identifier</label>
                  <input
                    id="boot-tenant"
                    type="text"
                    required
                    value={bootstrapTenant}
                    onChange={(e) => setBootstrapTenant(e.target.value)}
                    className="w-full rounded-lg border border-stone-300 dark:border-stone-700 bg-transparent px-3 py-2 font-mono"
                  />
                </div>
                {bootstrapStatus.setupSecretRequired && (
                  <div>
                    <label htmlFor="boot-secret" className="block font-medium mb-1">ADMIN_BOOTSTRAP_SECRET</label>
                    <input
                      id="boot-secret"
                      type="password"
                      required
                      value={setupSecret}
                      onChange={(e) => setSetupSecret(e.target.value)}
                      placeholder="Server setup secret"
                      className="w-full rounded-lg border border-stone-300 dark:border-stone-700 bg-transparent px-3 py-2 font-mono"
                    />
                  </div>
                )}
                <button
                  type="submit"
                  disabled={claiming}
                  className="w-full py-2.5 px-4 rounded-lg bg-[var(--mv-accent)] text-white font-medium disabled:opacity-50"
                >
                  {claiming ? 'Claiming Workspace...' : `Claim Tenant Owner (${user.email})`}
                </button>
              </form>
            )}
          </div>
        )}

        {!isStaffAuthorized ? (
          (bootstrapStatus.initialized || bootstrapStatus.loading) && (
            <div className="rounded-xl border border-amber-300 dark:border-amber-900 bg-amber-50/50 dark:bg-amber-950/30 p-8 text-center space-y-4">
              <ShieldAlert className="w-8 h-8 mx-auto text-amber-600" aria-hidden="true" />
              <h2 className="font-display text-2xl font-semibold">Staff Role Required</h2>
              <p className="text-xs text-stone-600 dark:text-stone-300 max-w-md mx-auto">
                Guest and standard member sessions cannot access internal PMS, KDS, or financial operations. Sign in with an authorized staff account to continue.
              </p>
              <div className="flex flex-wrap items-center justify-center gap-3">
                <button
                  type="button"
                  onClick={() => void signInWithGoogle()}
                  className="rounded-lg bg-[var(--mv-accent)] text-white px-4 py-2 text-xs font-medium hover:opacity-90"
                >
                  Sign In with Google
                </button>
                <Link href="/account" className="rounded-lg border border-stone-300 dark:border-stone-700 px-4 py-2 text-xs font-medium">
                  Email Sign-In & Security
                </Link>
              </div>
            </div>
          )
        ) : (
          <>
            {section === 'overview' && <ConsoleOverviewAndAnalytics />}
            {section === 'restaurant' && <RestaurantOperationsPanel />}
            {section === 'hotel' && <HotelOperationsPanel />}
            {section === 'theme' && <GrowthAndPlatformPanel key="theme" initialView="theme" />}
            {section === 'rbac' && <GrowthAndPlatformPanel key="rbac" initialView="rbac" />}
            {section === 'compliance' && <ComplianceAndTelemetryPanel />}
            {section === 'integrations' && <GrowthAndPlatformPanel key="integrations" initialView="integrations" />}
          </>
        )}
      </div>
    </div>
  );
}
