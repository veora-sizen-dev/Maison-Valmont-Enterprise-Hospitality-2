'use client';
/*
 * Copyright (c) [YEAR] [OWNER_LEGAL_NAME]. All rights reserved.
 * Licensed under the Proprietary Commercial License (SEE LICENSE IN LICENSE).
 */

import React, { useMemo, useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import {
  ArrowLeft,
  BedDouble,
  CalendarClock,
  CheckCircle2,
  ClipboardList,
  Eye,
  Lock,
  Search,
  Tag,
  UtensilsCrossed,
} from 'lucide-react';
import { INITIAL_MOCK_DATA } from '../../shared/api/adapters/mock-data';
import { formatMoney, type CurrencyCode } from '../../shared/i18n/dictionaries';

type DemoTab = 'menu' | 'tables' | 'rooms' | 'ops';

const TABS: Array<{ id: DemoTab; label: string; icon: React.ComponentType<{ className?: string }> }> = [
  { id: 'menu', label: 'Culinary Catalog', icon: UtensilsCrossed },
  { id: 'tables', label: 'Floor Map & Reservations', icon: CalendarClock },
  { id: 'rooms', label: 'Suites & Stays', icon: BedDouble },
  { id: 'ops', label: 'KDS Orders & Offers', icon: ClipboardList },
];

const SUPPORTED_CURRENCIES: readonly CurrencyCode[] = ['USD', 'EUR', 'GBP', 'CHF', 'AED'];

function toCurrencyCode(raw?: string): CurrencyCode {
  if (raw && (SUPPORTED_CURRENCIES as readonly string[]).includes(raw)) {
    return raw as CurrencyCode;
  }
  return 'USD';
}

export function ReadOnlyDemoExperience() {
  const [activeTab, setActiveTab] = useState<DemoTab>('menu');
  const [searchQuery, setSearchQuery] = useState('');
  const [branchFilter, setBranchFilter] = useState<'all' | 'paris-flagship' | 'geneva-lake' | 'milan-brera'>('all');

  const filteredMenu = useMemo(() => {
    return INITIAL_MOCK_DATA.menu.filter((item) => {
      if (branchFilter !== 'all' && item.branchId !== branchFilter) return false;
      if (!searchQuery.trim()) return true;
      const q = searchQuery.toLowerCase();
      return (
        item.name.toLowerCase().includes(q) ||
        item.category.toLowerCase().includes(q) ||
        item.description.toLowerCase().includes(q)
      );
    });
  }, [branchFilter, searchQuery]);

  const filteredRooms = useMemo(() => {
    return INITIAL_MOCK_DATA.rooms.filter((room) =>
      branchFilter === 'all' ? true : room.branchId === branchFilter
    );
  }, [branchFilter]);

  const filteredTables = useMemo(() => {
    return INITIAL_MOCK_DATA.tables.filter((table) =>
      branchFilter === 'all' ? true : table.branchId === branchFilter
    );
  }, [branchFilter]);

  const filteredReservations = useMemo(() => {
    return INITIAL_MOCK_DATA.reservations.filter((res) =>
      branchFilter === 'all' ? true : res.branchId === branchFilter
    );
  }, [branchFilter]);

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-10 space-y-10">
      {/* Banner */}
      <section className="rounded-2xl bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-800 p-6 sm:p-8 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="inline-flex items-center gap-2 text-xs font-mono uppercase tracking-wider text-[var(--mv-accent)] dark:text-emerald-400">
            <Eye className="w-4 h-4" aria-hidden="true" />
            <span>Read-Only Seeded Sandbox · Zero Live Credentials</span>
          </div>
          <Link
            href="/buy"
            className="inline-flex items-center gap-2 text-xs font-medium text-stone-700 dark:text-stone-300 hover:text-[var(--mv-accent)] transition-colors"
          >
            <ArrowLeft className="w-3.5 h-3.5 rtl:rotate-180" aria-hidden="true" />
            <span>Return to Acquisition Dossier (/buy)</span>
          </Link>
        </div>

        <div className="space-y-2 max-w-3xl">
          <h1 className="font-display text-3xl sm:text-4xl font-semibold tracking-tight">
            Interactive Read-Only Product Demo
          </h1>
          <p className="text-sm text-stone-600 dark:text-stone-400 leading-relaxed">
            Inspect Maison Valmont&apos;s multi-branch catalog, floor plan zones, suite inventory, seeded bookings, and KDS ticket flow directly from deterministic mock fixtures without connecting Firebase, Stripe, or private database credentials. Writes and mutations are disabled on this route.
          </p>
        </div>

        {/* Summary Counters */}
        <dl className="grid grid-cols-2 sm:grid-cols-4 gap-4 border-t border-stone-100 dark:border-stone-800 pt-5 text-xs">
          <div>
            <dt className="text-stone-500">Seeded Menu Dishes</dt>
            <dd className="font-mono font-semibold text-base mt-0.5">{INITIAL_MOCK_DATA.menu.length}</dd>
          </div>
          <div>
            <dt className="text-stone-500">Suites &amp; Categories</dt>
            <dd className="font-mono font-semibold text-base mt-0.5">{INITIAL_MOCK_DATA.rooms.length}</dd>
          </div>
          <div>
            <dt className="text-stone-500">Floor Tables Mapped</dt>
            <dd className="font-mono font-semibold text-base mt-0.5">{INITIAL_MOCK_DATA.tables.length}</dd>
          </div>
          <div>
            <dt className="text-stone-500">Persistence Mode</dt>
            <dd className="font-mono font-semibold text-emerald-700 dark:text-emerald-400 mt-0.5 flex items-center gap-1">
              <Lock className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Read-Only (Noindex)</span>
            </dd>
          </div>
        </dl>
      </section>

      {/* Controls */}
      <section className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div role="tablist" aria-label="Demo domain sections" className="flex flex-wrap gap-2">
          {TABS.map((tab) => {
            const Icon = tab.icon;
            const selected = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={selected}
                onClick={() => setActiveTab(tab.id)}
                className={`inline-flex items-center gap-2 rounded-lg px-4 py-2 text-xs font-medium border transition-colors ${
                  selected
                    ? 'bg-[var(--mv-accent)] text-white border-[var(--mv-accent)]'
                    : 'bg-white dark:bg-stone-900 border-stone-200 dark:border-stone-800 hover:bg-stone-100 dark:hover:bg-stone-800'
                }`}
              >
                <Icon className="w-3.5 h-3.5" aria-hidden="true" />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>

        <div className="flex flex-wrap items-center gap-3 text-xs">
          <label htmlFor="demo-branch" className="text-stone-500 font-medium">
            Branch:
          </label>
          <select
            id="demo-branch"
            value={branchFilter}
            onChange={(e) => setBranchFilter(e.target.value as typeof branchFilter)}
            className="rounded-lg border border-stone-300 dark:border-stone-700 bg-white dark:bg-stone-900 px-3 py-2"
          >
            <option value="all">All Branches</option>
            <option value="paris-flagship">Paris Flagship</option>
            <option value="geneva-lake">Geneva Lake</option>
            <option value="milan-brera">Milan Brera</option>
          </select>
        </div>
      </section>

      {/* Tab Content */}
      {activeTab === 'menu' && (
        <section className="space-y-5">
          <div className="relative max-w-md">
            <Search className="w-4 h-4 text-stone-400 absolute start-3 top-1/2 -translate-y-1/2" aria-hidden="true" />
            <input
              type="search"
              aria-label="Filter seeded dishes"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search dishes, ingredients, or courses..."
              className="w-full rounded-lg border border-stone-300 dark:border-stone-700 bg-white dark:bg-stone-900 ps-9 pe-3 py-2 text-xs"
            />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {filteredMenu.map((item) => (
              <article
                key={item.id}
                className="rounded-xl overflow-hidden bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-800 flex flex-col"
              >
                <div className="relative aspect-[16/10] bg-stone-100 dark:bg-stone-800">
                  <Image
                    src={item.image}
                    alt={item.name}
                    fill
                    referrerPolicy="no-referrer"
                    className="object-cover"
                    sizes="(max-width: 768px) 100vw, 33vw"
                  />
                </div>
                <div className="p-4 space-y-2 flex-1 flex flex-col justify-between">
                  <div className="space-y-1.5">
                    <div className="flex items-start justify-between gap-2">
                      <h2 className="text-sm font-semibold">{item.name}</h2>
                      <span className="font-mono text-xs font-semibold text-[var(--mv-accent)] dark:text-emerald-400 shrink-0">
                        {formatMoney(item.priceCents, toCurrencyCode(item.currency))}
                      </span>
                    </div>
                    <p className="text-xs text-stone-600 dark:text-stone-400 leading-relaxed">
                      {item.description}
                    </p>
                  </div>
                  <div className="pt-2 border-t border-stone-100 dark:border-stone-800 flex flex-wrap items-center justify-between gap-2 text-[11px] font-mono text-stone-500">
                    <span>{item.category} · {item.mealPeriod}</span>
                    <span>{item.calories ?? 0} kcal</span>
                  </div>
                </div>
              </article>
            ))}
          </div>
        </section>
      )}

      {activeTab === 'tables' && (
        <section className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="rounded-xl bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-800 p-5 space-y-4">
            <h2 className="font-display text-2xl font-semibold">Dining Floor Zones ({filteredTables.length})</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              {filteredTables.map((t) => (
                <div key={t.id} className="rounded-lg border border-stone-200 dark:border-stone-800 p-3 space-y-1">
                  <div className="flex items-center justify-between font-mono font-semibold">
                    <span>Table {t.label}</span>
                    <span className="text-[var(--mv-accent)] dark:text-emerald-400">{t.status}</span>
                  </div>
                  <p className="text-stone-500">Area: {t.area} · Seats: {t.capacity}</p>
                  <p className="text-[11px] font-mono text-stone-400">Coordinates: ({t.x}, {t.y})</p>
                </div>
              ))}
            </div>
          </div>

          <div className="rounded-xl bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-800 p-5 space-y-4">
            <h2 className="font-display text-2xl font-semibold">Seeded Table Reservations ({filteredReservations.length})</h2>
            <div className="space-y-3 text-xs">
              {filteredReservations.map((res) => (
                <div key={res.id} className="rounded-lg border border-stone-200 dark:border-stone-800 p-3 space-y-1">
                  <div className="flex items-center justify-between font-semibold">
                    <span>{res.guestName} ({res.partySize} guests)</span>
                    <span className="font-mono text-[11px] text-emerald-700 dark:text-emerald-400">{res.status}</span>
                  </div>
                  <p className="font-mono text-stone-500">{res.date} · {res.timeSlot} · {res.seatingArea}</p>
                  <p className="text-stone-500">Reference: {res.id}</p>
                </div>
              ))}
            </div>
          </div>
        </section>
      )}

      {activeTab === 'rooms' && (
        <section className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {filteredRooms.map((room) => (
            <article
              key={room.id}
              className="rounded-xl overflow-hidden bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-800"
            >
              <div className="relative aspect-[16/9] bg-stone-100 dark:bg-stone-800">
                <Image
                  src={room.image || '/images/suite-courtyard.jpg'}
                  alt={room.name}
                  fill
                  referrerPolicy="no-referrer"
                  className="object-cover"
                  sizes="(max-width: 768px) 100vw, 50vw"
                />
              </div>
              <div className="p-5 space-y-3">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="text-[11px] font-mono uppercase text-stone-500">{room.category} · {room.sizeSqm} m²</p>
                    <h2 className="font-display text-2xl font-semibold">{room.name}</h2>
                  </div>
                  <span className="font-mono text-sm font-semibold text-[var(--mv-accent)] dark:text-emerald-400">
                    {formatMoney(room.baseRateCents, 'USD')}/nt
                  </span>
                </div>
                <p className="text-xs text-stone-600 dark:text-stone-400 leading-relaxed">{room.description}</p>
                <div className="flex flex-wrap gap-2 text-[11px] font-mono text-stone-500 pt-1">
                  <span>Max {room.maxGuests} guests</span>
                  <span>·</span>
                  <span>{room.bedType}</span>
                  <span>·</span>
                  <span>Status: {room.housekeepingStatus}</span>
                </div>
              </div>
            </article>
          ))}
        </section>
      )}

      {activeTab === 'ops' && (
        <section className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="rounded-xl bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-800 p-5 space-y-4">
            <h2 className="font-display text-2xl font-semibold">Kitchen Ticket Queue ({INITIAL_MOCK_DATA.orders.length})</h2>
            <div className="space-y-3 text-xs">
              {INITIAL_MOCK_DATA.orders.map((ord) => (
                <div key={ord.id} className="rounded-lg border border-stone-200 dark:border-stone-800 p-3.5 space-y-1.5">
                  <div className="flex items-center justify-between font-mono font-semibold">
                    <span>{ord.id} · {ord.channel}</span>
                    <span className="text-[var(--mv-accent)] dark:text-emerald-400">{ord.status}</span>
                  </div>
                  <p className="text-stone-600 dark:text-stone-400">
                    {ord.items.map((it) => `${it.quantity}x ${it.name}`).join(', ')}
                  </p>
                  <div className="flex justify-between font-mono text-stone-500 pt-1">
                    <span>{ord.customerName}</span>
                    <span>Total: {formatMoney(ord.totalCents, toCurrencyCode(ord.currency))}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="rounded-xl bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-800 p-5 space-y-4">
            <h2 className="font-display text-2xl font-semibold">Promotions &amp; Rate Codes ({INITIAL_MOCK_DATA.offers.length})</h2>
            <div className="space-y-3 text-xs">
              {INITIAL_MOCK_DATA.offers.map((offer) => (
                <div key={offer.id} className="rounded-lg border border-stone-200 dark:border-stone-800 p-3.5 space-y-1">
                  <div className="flex items-center justify-between font-semibold">
                    <span className="inline-flex items-center gap-1.5">
                      <Tag className="w-3.5 h-3.5 text-[var(--mv-accent)]" aria-hidden="true" />
                      {offer.title}
                    </span>
                    <code className="font-mono bg-stone-100 dark:bg-stone-800 px-2 py-0.5 rounded">{offer.code}</code>
                  </div>
                  <p className="text-stone-600 dark:text-stone-400">{offer.subtitle}</p>
                  <p className="font-mono text-[11px] text-emerald-700 dark:text-emerald-400 flex items-center gap-1">
                    <CheckCircle2 className="w-3 h-3" aria-hidden="true" />
                    <span>
                      {offer.discountType === 'percent'
                        ? `${offer.discountValue}% Off`
                        : `${formatMoney(offer.discountValue, 'USD')} Off`}{' '}
                      · Domain: {offer.domain}
                    </span>
                  </p>
                </div>
              ))}
            </div>
          </div>
        </section>
      )}
    </div>
  );
}
