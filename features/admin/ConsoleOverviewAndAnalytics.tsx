'use client';
/*
 * Copyright (c) [YEAR] [OWNER_LEGAL_NAME]. All rights reserved.
 * Licensed under the Proprietary Commercial License (SEE LICENSE IN LICENSE).
 */

import React, { useMemo, useState } from 'react';
import { Download, Sparkles } from 'lucide-react';
import { useDomainQuery, usePlatformData } from '../../shared/api/dal/PlatformDataProvider';
import { useAuth } from '../../shared/api/auth/AuthProvider';
import { useI18n } from '../../shared/i18n/I18nProvider';
import { calculateNights } from '../../shared/lib/hospitality-math';
import {
  AuditLogEntry,
  InventoryItem,
  MenuItem,
  Order,
  Room,
  RoomBooking,
  TableReservation,
} from '../../shared/api/contracts/schemas';

const DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'] as const;

export function ConsoleOverviewAndAnalytics() {
  const { branchId, tenantId, pushToast } = usePlatformData();
  const { getIdToken, isVerifiedAdmin } = useAuth();
  const { currency, locale, money } = useI18n();
  const { data: orders, loading: ordersLoading } = useDomainQuery<Order>('orders', { branchId });
  const { data: bookings, loading: bookingsLoading } = useDomainQuery<RoomBooking>('bookings', { branchId });
  const { data: rooms } = useDomainQuery<Room>('rooms', { branchId });
  const { data: reservations } = useDomainQuery<TableReservation>('reservations', { branchId });
  const { data: menu } = useDomainQuery<MenuItem>('menu', { branchId });
  const { data: inventory } = useDomainQuery<InventoryItem>('inventory', { branchId });
  const { data: auditLogs } = useDomainQuery<AuditLogEntry>('auditLogs');

  const [reportMetric, setReportMetric] = useState<'revenue' | 'occupancy' | 'funnel'>('revenue');
  const [briefingBusy, setBriefingBusy] = useState(false);
  const [briefingError, setBriefingError] = useState<string | null>(null);
  const [briefing, setBriefing] = useState<{
    headline: string;
    priorityActions: Array<{ priority: 'high' | 'medium' | 'normal'; area: string; action: string }>;
    handoffNote: string;
    model?: string;
  } | null>(null);

  const diningRevCents = useMemo(
    () => orders.reduce((s, o) => s + o.totalCents, 0),
    [orders]
  );
  const hotelRevCents = useMemo(
    () => bookings.reduce((s, b) => s + b.totalCents, 0),
    [bookings]
  );
  const totalRooms = Math.max(1, rooms.length);
  const activeStaysList = useMemo(
    () => bookings.filter((b) => b.status === 'checked_in' || b.status === 'confirmed'),
    [bookings]
  );
  const activeStays = activeStaysList.length;
  const occupancyPct = Math.min(100, Math.round((activeStays / totalRooms) * 100));

  const totalBookedNights = useMemo(
    () =>
      activeStaysList.reduce(
        (sum, b) => sum + calculateNights(b.checkIn, b.checkOut),
        0
      ),
    [activeStaysList]
  );
  const adrCents = totalBookedNights > 0 ? Math.round(hotelRevCents / totalBookedNights) : 0;
  const revParCents = Math.round((adrCents * occupancyPct) / 100);

  const weeklyBars = useMemo(() => {
    const revByDay = new Map<string, number>();
    const occByDay = new Map<string, number>();
    for (const d of ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']) {
      revByDay.set(d, 0);
      occByDay.set(d, 0);
    }
    for (const o of orders) {
      const idx = new Date(o.createdAt).getDay();
      const day = Number.isNaN(idx) ? 'Sat' : DAYS[idx];
      revByDay.set(day, (revByDay.get(day) || 0) + o.totalCents);
    }
    for (const b of bookings) {
      const idx = new Date(b.checkIn).getDay();
      const day = Number.isNaN(idx) ? 'Fri' : DAYS[idx];
      revByDay.set(day, (revByDay.get(day) || 0) + b.totalCents);
      occByDay.set(day, (occByDay.get(day) || 0) + 1);
    }
    const orderedDays = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
    const maxRev = Math.max(1, ...orderedDays.map((d) => revByDay.get(d) || 0));
    const maxOcc = Math.max(totalRooms, ...orderedDays.map((d) => occByDay.get(d) || 0));

    return orderedDays.map((day) => {
      const revVal = revByDay.get(day) || 0;
      const occVal = occByDay.get(day) || 0;
      const barH =
        reportMetric === 'revenue'
          ? Math.max(12, Math.round((revVal / maxRev) * 104))
          : Math.max(12, Math.round((occVal / maxOcc) * 104));
      return { day, h: barH };
    });
  }, [orders, bookings, totalRooms, reportMetric]);

  const funnelRows = useMemo(() => {
    const catalogCount = Math.max(1, menu.length + rooms.length);
    const totalRequests = orders.length + reservations.length + bookings.length;
    const confirmedCount =
      orders.filter((o) => o.status !== 'cancelled').length +
      reservations.filter((r) => r.status !== 'cancelled').length +
      bookings.filter((b) => b.status !== 'cancelled').length;
    const completedCount =
      orders.filter((o) => o.status === 'completed').length +
      reservations.filter((r) => r.status === 'seated' || r.status === 'completed').length +
      bookings.filter((b) => b.status === 'checked_in' || b.status === 'checked_out').length;
    const base = Math.max(1, catalogCount);
    return [
      { stage: 'Catalog Dishes & Suites', count: catalogCount, pct: 100 },
      { stage: 'Submitted Orders, Tables & Stays', count: totalRequests, pct: Math.min(100, Math.round((totalRequests / base) * 100)) },
      { stage: 'Confirmed / Active Allocations', count: confirmedCount, pct: Math.min(100, Math.round((confirmedCount / base) * 100)) },
      { stage: 'Seated / Checked-In / Completed', count: completedCount, pct: Math.min(100, Math.round((completedCount / base) * 100)) },
    ];
  }, [menu.length, rooms.length, orders, reservations, bookings]);

  const exportCsv = () => {
    const rows = [
      ['Type', 'ID', 'Guest', 'Status', 'TotalCents'],
      ...orders.map((o) => ['Order', o.id, o.customerName, o.status, String(o.totalCents)]),
      ...bookings.map((b) => ['Booking', b.confirmationCode, b.guestName, b.status, String(b.totalCents)]),
    ];
    const csv = rows.map((r) => r.map((c) => `"${c.replace(/"/g, '""')}"`).join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `valmont-operations-${branchId}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    pushToast({ title: 'CSV Report Exported', description: `${rows.length - 1} records downloaded.`, tone: 'success' });
  };

  const generateShiftBriefing = async () => {
    setBriefingError(null);
    if (!isVerifiedAdmin) {
      setBriefingError('Sign in with a verified staff account to generate a live AI shift briefing.');
      return;
    }
    setBriefingBusy(true);
    try {
      const token = await getIdToken();
      if (!token) {
        throw new Error('Staff session token expired. Please sign in again.');
      }
      const lowStockItems = inventory
        .filter((it) => it.quantity <= it.reorderPoint)
        .map((it) => ({
          name: it.name,
          quantity: it.quantity,
          reorderPoint: it.reorderPoint,
          unit: it.unit,
        }));
      const openOrdersCount = orders.filter(
        (o) => o.status !== 'completed' && o.status !== 'cancelled'
      ).length;
      const pendingReservationsCount = reservations.filter(
        (r) => r.status === 'confirmed' || r.status === 'waitlist'
      ).length;

      const res = await fetch('/api/admin/copilot', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          mode: 'shift_briefing',
          branchId,
          tenantId,
          locale,
          openOrdersCount,
          pendingReservationsCount,
          activeStaysCount: activeStays,
          occupancyPercent: occupancyPct,
          grossRevenueCents: diningRevCents + hotelRevCents,
          currency,
          lowStockItems,
        }),
      });
      const json = (await res.json()) as {
        headline?: string;
        priorityActions?: Array<{ priority: 'high' | 'medium' | 'normal'; area: string; action: string }>;
        handoffNote?: string;
        model?: string;
        error?: string;
      };
      if (!res.ok || !json.headline) {
        throw new Error(json.error || 'Unable to generate operations briefing right now.');
      }
      setBriefing({
        headline: json.headline,
        priorityActions: json.priorityActions || [],
        handoffNote: json.handoffNote || '',
        model: json.model,
      });
    } catch (err) {
      setBriefingError(err instanceof Error ? err.message : 'Unable to generate AI shift briefing.');
    } finally {
      setBriefingBusy(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-display text-2xl font-semibold">Executive KPIs & Revenue Analytics</h2>
          <p className="text-xs text-stone-500">Live branch metrics, ADR / RevPAR yield, conversion funnel, and audit feed</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            disabled={briefingBusy}
            onClick={() => void generateShiftBriefing()}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[var(--mv-accent)] text-white px-3.5 py-2 text-xs font-medium hover:opacity-90 disabled:opacity-50"
          >
            <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
            {briefingBusy ? 'Synthesizing Briefing...' : 'AI Shift Briefing'}
          </button>
          <button
            type="button"
            onClick={exportCsv}
            className="inline-flex items-center gap-1.5 rounded-lg border border-stone-300 dark:border-stone-700 px-3.5 py-2 text-xs font-medium hover:bg-stone-100 dark:hover:bg-stone-800"
          >
            <Download className="w-3.5 h-3.5" aria-hidden="true" />
            Export CSV Ledger
          </button>
        </div>
      </div>

      {(briefingError || briefing) && (
        <div className="rounded-xl bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-800 p-5 space-y-3 text-xs">
          <div className="flex items-center justify-between gap-2">
            <p className="font-semibold inline-flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5 text-[var(--mv-accent)]" aria-hidden="true" />
              Operations AI Shift Copilot
            </p>
            {briefing?.model && (
              <span className="font-mono text-[11px] text-stone-400">{briefing.model}</span>
            )}
          </div>
          {briefingError ? (
            <p className="text-amber-700 dark:text-amber-300">{briefingError}</p>
          ) : briefing ? (
            <div className="space-y-3">
              <p className="text-sm font-medium">{briefing.headline}</p>
              {briefing.priorityActions.length > 0 && (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                  {briefing.priorityActions.map((act, i) => (
                    <div key={`${act.area}-${i}`} className="rounded-lg border border-stone-200 dark:border-stone-800 p-3 space-y-1">
                      <div className="flex items-center justify-between font-mono text-[11px]">
                        <span className="font-semibold">{act.area}</span>
                        <span className={act.priority === 'high' ? 'text-red-600 dark:text-red-400' : 'text-stone-500'}>
                          {act.priority.toUpperCase()}
                        </span>
                      </div>
                      <p className="text-stone-600 dark:text-stone-300 leading-relaxed">{act.action}</p>
                    </div>
                  ))}
                </div>
              )}
              {briefing.handoffNote && (
                <p className="text-stone-500 border-t border-stone-100 dark:border-stone-800 pt-2">
                  <strong>Shift Handoff:</strong> {briefing.handoffNote}
                </p>
              )}
            </div>
          ) : null}
        </div>
      )}

      {/* KPI Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
        {[
          {
            label: 'Gross Revenue',
            value: ordersLoading || bookingsLoading ? '—' : money(diningRevCents + hotelRevCents),
            sub: `${orders.length} orders · ${bookings.length} stays`,
          },
          { label: 'Room Occupancy', value: `${occupancyPct}%`, sub: `${activeStays} of ${totalRooms} suites` },
          { label: 'ADR (Daily Rate)', value: adrCents > 0 ? money(adrCents) : '—', sub: `${totalBookedNights} booked nights` },
          { label: 'RevPAR', value: revParCents > 0 ? money(revParCents) : '—', sub: 'Rev per available suite' },
          { label: 'Table Covers', value: String(reservations.reduce((s, r) => s + r.partySize, 0)), sub: `${reservations.length} reservations` },
        ].map((kpi) => (
          <div key={kpi.label} className="rounded-xl bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-800 p-4">
            <p className="text-xs text-stone-500">{kpi.label}</p>
            <p className="font-mono tabular-nums text-xl font-semibold mt-1">{kpi.value}</p>
            <p className="text-[11px] text-stone-500 mt-1">{kpi.sub}</p>
          </div>
        ))}
      </div>

      {/* Analytics Charts & Report Builder */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 rounded-xl bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-800 p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="font-semibold text-sm">7-Day Performance & Conversion Funnel</h3>
            <div className="flex gap-1 text-xs">
              {(['revenue', 'occupancy', 'funnel'] as const).map((tab) => (
                <button
                  key={tab}
                  type="button"
                  onClick={() => setReportMetric(tab)}
                  className={`px-2.5 py-1 rounded capitalize ${
                    reportMetric === tab
                      ? 'bg-[var(--mv-accent)] text-white'
                      : 'bg-stone-100 dark:bg-stone-800 text-stone-600 dark:text-stone-300'
                  }`}
                >
                  {tab}
                </button>
              ))}
            </div>
          </div>

          {reportMetric === 'funnel' ? (
            <div className="space-y-3 text-xs pt-2">
              {funnelRows.map((row) => (
                <div key={row.stage} className="space-y-1">
                  <div className="flex justify-between">
                    <span>{row.stage}</span>
                    <span className="font-mono tabular-nums">{row.count.toLocaleString()}</span>
                  </div>
                  <div className="h-2 rounded-full bg-stone-100 dark:bg-stone-800 overflow-hidden">
                    <div className="h-full bg-[var(--mv-accent)]" style={{ width: `${row.pct}%` }} />
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <svg viewBox="0 0 400 130" className="w-full h-40" role="img" aria-label="Hospitality trend chart">
              {weeklyBars.map((bar, idx) => (
                <g key={bar.day} transform={`translate(${24 + idx * 54}, 0)`}>
                  <rect
                    x="0"
                    y={112 - bar.h}
                    width="30"
                    height={bar.h}
                    rx="3"
                    fill={idx >= 4 ? '#1B4D3E' : '#9A7B4F'}
                    opacity="0.88"
                  />
                  <text x="15" y="126" textAnchor="middle" fontSize="9" fill="currentColor" opacity="0.65">
                    {bar.day}
                  </text>
                </g>
              ))}
            </svg>
          )}
        </div>

        <div className="lg:col-span-5 rounded-xl bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-800 p-5 space-y-3">
          <h3 className="font-semibold text-sm">Top Dishes & Activity Audit Stream</h3>
          {menu.length === 0 ? (
            <p className="text-xs text-stone-500">No menu items available for this branch.</p>
          ) : (
            <div className="space-y-2 text-xs">
              {menu.slice(0, 3).map((m) => (
                <div key={m.id} className="flex justify-between py-1.5 border-b border-stone-100 dark:border-stone-800">
                  <span className="truncate pe-2">{m.name}</span>
                  <span className="font-mono tabular-nums font-medium">{money(m.priceCents)}</span>
                </div>
              ))}
            </div>
          )}
          <p className="text-xs font-semibold pt-2">Recent Security & Ops Audit Log</p>
          <div className="space-y-1.5 text-[11px] font-mono text-stone-500 max-h-32 overflow-y-auto">
            {auditLogs.length === 0 ? (
              <p>No audit events logged yet.</p>
            ) : (
              auditLogs.slice(0, 5).map((log) => (
                <div key={log.id} className="flex justify-between gap-2">
                  <span className="truncate">{log.action} · {log.resource}</span>
                  <span>{log.actorRole}</span>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
