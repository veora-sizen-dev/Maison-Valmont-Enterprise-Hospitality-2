'use client';
/*
 * Copyright (c) [YEAR] [OWNER_LEGAL_NAME]. All rights reserved.
 * Licensed under the Proprietary Commercial License (SEE LICENSE IN LICENSE).
 */

import React, { useEffect, useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { Accessibility, Car, Dog, Dumbbell, Sparkles, Utensils, Waves } from 'lucide-react';
import { usePlatformData } from '../../shared/api/dal/PlatformDataProvider';
import { useI18n } from '../../shared/i18n/I18nProvider';
import { useAuth } from '../../shared/api/auth/AuthProvider';
import {
  ConciergeRequestRecord,
  listOwnedCollection,
} from '../../shared/api/adapters/firebase-adapter';
import { generateRecordId } from '../../shared/lib/hospitality-math';

const SPA_RITUALS = [
  { id: 'spa-1', name: 'Travertine Thermal Hydro-Circuit', duration: '90 min', priceCents: 18500, notes: 'Mineral stone pools, eucalyptus steam, cold plunge.' },
  { id: 'spa-2', name: 'Grasse Neroli & Cedarwood Massage', duration: '75 min', priceCents: 24000, notes: 'Deep myofascial release with organic warm botanical oils.' },
  { id: 'spa-3', name: 'Cellular Limestone Radiance Facial', duration: '60 min', priceCents: 21000, notes: 'Lymphatic sculpting & mineral cryo-infusion.' },
];

const EVENT_HALLS = [
  { id: 'hall-1', name: 'Grand Salon Saint-Honoré', sqm: 240, theater: 180, banquet: 130, reception: 220, boardroom: 48 },
  { id: 'hall-2', name: 'Orangerie Glass Conservatory', sqm: 145, theater: 110, banquet: 84, reception: 140, boardroom: 32 },
  { id: 'hall-3', name: 'Library Executive Boardroom', sqm: 55, theater: 36, banquet: 24, reception: 40, boardroom: 18 },
];

export function HotelServicesExperience() {
  const { branchId, activeBranch, adapterId, pushToast } = usePlatformData();
  const { money, t } = useI18n();
  const { user, signInWithGoogle, getIdToken } = useAuth();

  const [serviceType, setServiceType] = useState('Spa Ritual');
  const [guestName, setGuestName] = useState('');
  const [guestEmail, setGuestEmail] = useState('');
  const [preferredDate, setPreferredDate] = useState('2026-12-12');
  const [details, setDetails] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [submitted, setSubmitted] = useState(false);
  const [requests, setRequests] = useState<ConciergeRequestRecord[]>([]);

  useEffect(() => {
    if (user.id === 'guest') {
      queueMicrotask(() => setRequests([]));
      return;
    }
    let cancelled = false;
    void (async () => {
      try {
        if (adapterId !== 'mock') {
          const token = await getIdToken();
          if (token) {
            const res = await fetch(`/api/concierge/requests?branchId=${encodeURIComponent(branchId)}`, {
              headers: { Authorization: `Bearer ${token}` },
            });
            if (res.ok) {
              const payload = (await res.json()) as { requests?: ConciergeRequestRecord[] };
              if (!cancelled && Array.isArray(payload.requests)) {
                setRequests(payload.requests);
                return;
              }
            }
          }
        }
        const owned = await listOwnedCollection<ConciergeRequestRecord>('concierge_requests');
        if (!cancelled) setRequests(owned);
      } catch {
        // Keep current list on transient failure
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [user.id, adapterId, branchId, getIdToken]);

  const handleConciergeSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitError(null);
    if (!guestName.trim() || !guestEmail.includes('@')) {
      setSubmitError('Please provide your full name and a valid email address.');
      return;
    }
    setSubmitting(true);
    try {
      let created: ConciergeRequestRecord;
      if (adapterId === 'mock') {
        created = {
          id: generateRecordId('CON'),
          ownerUid: user.id,
          branchId,
          serviceType,
          guestName: guestName.trim(),
          guestEmail: guestEmail.trim(),
          preferredDate,
          details: details.trim() || '',
          status: 'pending',
          createdAt: new Date().toISOString(),
        };
      } else {
        const token = await getIdToken();
        if (!token || user.id === 'guest' || !user.emailVerified) {
          throw new Error('Verified guest sign-in is required to submit concierge requests.');
        }
        const res = await fetch('/api/inquiries', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({
            kind: 'concierge_request',
            branchId,
            serviceType,
            guestName: guestName.trim(),
            guestEmail: guestEmail.trim(),
            preferredDate,
            details: details.trim() || undefined,
          }),
        });
        if (!res.ok) {
          const err = (await res.json()) as { error?: string };
          throw new Error(err.error || 'Unable to submit request');
        }
        const apiRes = (await res.json()) as { id: string; createdAt: string };
        created = {
          id: apiRes.id,
          ownerUid: user.id,
          branchId,
          serviceType,
          guestName: guestName.trim(),
          guestEmail: guestEmail.trim(),
          preferredDate,
          details: details.trim() || '',
          status: 'pending',
          createdAt: apiRes.createdAt,
        };
      }
      setRequests((prev) => [created, ...prev]);
      setSubmitted(true);
      pushToast({
        title: 'Concierge Request Logged',
        description: `${serviceType} scheduled for ${preferredDate}.`,
        tone: 'success',
      });
    } catch (err) {
      setSubmitError(err instanceof Error ? err.message : 'Unable to log concierge request');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 space-y-14">
      <div className="border-b border-stone-200 dark:border-stone-800 pb-6 space-y-2">
        <p className="text-xs text-stone-500">{activeBranch.name} · {t('services.eyebrow')}</p>
        <h1 className="font-display text-4xl font-semibold">{t('services.title')}</h1>
        <p className="text-sm text-stone-600 dark:text-stone-400 max-w-2xl">
          {t('services.subtitle')}
        </p>
      </div>

      {/* Thermal Spa & Wellness Split */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
        <div className="lg:col-span-5 relative min-h-[300px] rounded-xl overflow-hidden border border-stone-200 dark:border-stone-800">
          <Image
            src="/images/spa-thermal.jpg"
            alt="Maison Valmont Travertine Thermal Pool"
            fill
            referrerPolicy="no-referrer"
            className="object-cover"
            sizes="(max-width: 1024px) 100vw, 40vw"
          />
        </div>
        <div className="lg:col-span-7 rounded-xl bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-800 p-6 space-y-5">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-2xl font-semibold">{t('services.spaTitle')}</h2>
            <span className="text-xs font-mono text-stone-500">{activeBranch.hours.spa}</span>
          </div>
          <div className="divide-y divide-stone-100 dark:divide-stone-800">
            {SPA_RITUALS.map((ritual) => (
              <div key={ritual.id} className="py-3.5 flex items-start justify-between gap-4">
                <div>
                  <p className="font-medium text-sm">{ritual.name}</p>
                  <p className="text-xs text-stone-500 mt-0.5">{ritual.duration} · {ritual.notes}</p>
                </div>
                <div className="text-end shrink-0 space-y-1">
                  <p className="font-mono tabular-nums text-sm font-semibold">{money(ritual.priceCents)}</p>
                  <button
                    type="button"
                    onClick={() => {
                      setServiceType(`Spa: ${ritual.name}`);
                      document.getElementById('concierge-form')?.scrollIntoView({ behavior: 'smooth' });
                    }}
                    className="text-xs text-[var(--mv-accent)] dark:text-emerald-400 hover:underline"
                  >
                    {t('services.reserveSlot')}
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Facilities Opening Hours & Policies Grid */}
      <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5 text-xs">
        <div className="rounded-xl bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-800 p-5 space-y-2">
          <Waves className="w-4 h-4 text-[var(--mv-accent)]" aria-hidden="true" />
          <h3 className="font-semibold text-sm">Thermal Pool & Hammam</h3>
          <p className="text-stone-500">Heated 34°C limestone basin, Finnish cedar sauna, and herbal tea lounge. Open {activeBranch.hours.spa}.</p>
        </div>
        <div className="rounded-xl bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-800 p-5 space-y-2">
          <Dumbbell className="w-4 h-4 text-[var(--mv-accent)]" aria-hidden="true" />
          <h3 className="font-semibold text-sm">Movement Studio & Kids Club</h3>
          <p className="text-stone-500">24-hour Technogym studio, private Reformer Pilates, and supervised Creative Atelier for ages 4–12.</p>
        </div>
        <div className="rounded-xl bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-800 p-5 space-y-2">
          <Car className="w-4 h-4 text-[var(--mv-accent)]" aria-hidden="true" />
          <h3 className="font-semibold text-sm">Transfers, Fleet & Laundry</h3>
          <p className="text-stone-500">Electric Maybach airport transfers, private car rental, valet EV charging, and 2-hour express pressing.</p>
        </div>
        <div className="rounded-xl bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-800 p-5 space-y-2">
          <div className="flex items-center gap-2">
            <Dog className="w-4 h-4 text-[var(--mv-accent)]" aria-hidden="true" />
            <Accessibility className="w-4 h-4 text-[var(--mv-accent)]" aria-hidden="true" />
          </div>
          <h3 className="font-semibold text-sm">Pet Policy & Accessibility</h3>
          <p className="text-stone-500">Small dogs welcomed with plush bedding. Step-free elevators, roll-in travertine showers, and tactile signage.</p>
        </div>
      </section>

      {/* Meeting Rooms & Event Halls Capacity Chart */}
      <section id="events" className="rounded-xl bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-800 p-6 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <h2 className="font-display text-2xl font-semibold">{t('services.eventsTitle')}</h2>
            <p className="text-xs text-stone-500">{t('services.eventsSubtitle')}</p>
          </div>
          <Link href="/menu" className="inline-flex items-center gap-1.5 text-xs font-medium text-[var(--mv-accent)] hover:underline">
            <Utensils className="w-3.5 h-3.5" aria-hidden="true" />
            {t('services.browseDining')}
          </Link>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-xs text-start">
            <thead className="border-b border-stone-200 dark:border-stone-800 text-stone-500">
              <tr>
                <th className="py-2.5 pe-4 font-medium">Salon / Hall</th>
                <th className="py-2.5 px-3 text-end font-medium">Area (m²)</th>
                <th className="py-2.5 px-3 text-end font-medium">Theater</th>
                <th className="py-2.5 px-3 text-end font-medium">Banquet</th>
                <th className="py-2.5 px-3 text-end font-medium">Reception</th>
                <th className="py-2.5 ps-3 text-end font-medium">Boardroom</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-100 dark:divide-stone-800 font-mono tabular-nums">
              {EVENT_HALLS.map((h) => (
                <tr key={h.id}>
                  <td className="py-3 pe-4 font-sans font-medium">{h.name}</td>
                  <td className="py-3 px-3 text-end">{h.sqm}</td>
                  <td className="py-3 px-3 text-end">{h.theater}</td>
                  <td className="py-3 px-3 text-end">{h.banquet}</td>
                  <td className="py-3 px-3 text-end">{h.reception}</td>
                  <td className="py-3 ps-3 text-end">{h.boardroom}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* Concierge, Excursions & Catering Request Form */}
      <section id="concierge-form" className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        <div className="lg:col-span-5 space-y-3">
          <h2 className="font-display text-2xl font-semibold">{t('services.conciergeTitle')}</h2>
          <p className="text-xs text-stone-600 dark:text-stone-400 leading-relaxed">
            {t('services.conciergeSubtitle')}
          </p>
          <div className="space-y-2 pt-2 text-xs">
            <div className="rounded-lg border border-stone-200 dark:border-stone-800 p-3 flex justify-between">
              <span>Private Seine Riva Boat & Sommelier</span>
              <span className="font-mono tabular-nums">{money(65000)}</span>
            </div>
            <div className="rounded-lg border border-stone-200 dark:border-stone-800 p-3 flex justify-between">
              <span>Reims Grand Cru Vineyard Chauffeur Day</span>
              <span className="font-mono tabular-nums">{money(89000)}</span>
            </div>
          </div>
        </div>

        <form
          onSubmit={handleConciergeSubmit}
          className="lg:col-span-7 rounded-xl bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-800 p-6 space-y-4"
        >
          <h3 className="font-display text-xl font-semibold">{t('services.formTitle')}</h3>
          {adapterId !== 'mock' && (user.id === 'guest' || !user.emailVerified) && (
            <div className="rounded-lg border border-amber-300 dark:border-amber-800 bg-amber-50/70 dark:bg-amber-950/30 p-3 text-xs flex flex-wrap items-center justify-between gap-2">
              <span className="text-amber-900 dark:text-amber-200">Verified guest sign-in required for concierge ticket tracking.</span>
              <div className="flex gap-2">
                {user.id === 'guest' && (
                  <button type="button" onClick={() => void signInWithGoogle()} className="rounded border border-stone-300 dark:border-stone-700 bg-white dark:bg-stone-900 px-2.5 py-1 font-medium">
                    Google Sign-In
                  </button>
                )}
                <Link href="/account" className="rounded border border-stone-300 dark:border-stone-700 bg-white dark:bg-stone-900 px-2.5 py-1 font-medium">
                  Account
                </Link>
              </div>
            </div>
          )}
          {submitError && (
            <p role="alert" className="rounded-lg bg-red-50 dark:bg-red-950/30 text-red-700 dark:text-red-300 px-3 py-2 text-xs">
              {submitError}
            </p>
          )}
          {submitted ? (
            <div className="rounded-lg bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-900 p-4 text-xs space-y-2">
              <p className="font-semibold text-emerald-800 dark:text-emerald-300">Request Received by {activeBranch.name} Concierge</p>
              <p>Our head concierge will reply to {guestEmail} within 30 minutes.</p>
              <button type="button" onClick={() => setSubmitted(false)} className="underline">New Request</button>
            </div>
          ) : (
            <>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label htmlFor="srv-type" className="block text-xs font-medium mb-1">{t('services.categoryLabel')}</label>
                  <select
                    id="srv-type"
                    value={serviceType}
                    onChange={(e) => setServiceType(e.target.value)}
                    className="w-full rounded-lg border border-stone-300 dark:border-stone-700 bg-white dark:bg-stone-900 px-3 py-2 text-xs"
                  >
                    <option>Spa Ritual</option>
                    <option>Airport Chauffeur Transfer</option>
                    <option>Wedding & Banquet Package</option>
                    <option>Private Catering Quote</option>
                    <option>Excursion & Museum Access</option>
                    <option>Express Laundry / Valet</option>
                  </select>
                </div>
                <div>
                  <label htmlFor="srv-date" className="block text-xs font-medium mb-1">{t('services.dateLabel')}</label>
                  <input
                    id="srv-date"
                    type="date"
                    value={preferredDate}
                    onChange={(e) => setPreferredDate(e.target.value)}
                    className="w-full rounded-lg border border-stone-300 dark:border-stone-700 bg-transparent px-3 py-2 text-xs font-mono"
                  />
                </div>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <input
                  type="text"
                  required
                  value={guestName}
                  onChange={(e) => setGuestName(e.target.value)}
                  placeholder="Your Name"
                  aria-label="Your Name"
                  className="w-full rounded-lg border border-stone-300 dark:border-stone-700 bg-transparent px-3 py-2 text-xs"
                />
                <input
                  type="email"
                  required
                  value={guestEmail}
                  onChange={(e) => setGuestEmail(e.target.value)}
                  placeholder="Email Address"
                  aria-label="Email Address"
                  className="w-full rounded-lg border border-stone-300 dark:border-stone-700 bg-transparent px-3 py-2 text-xs"
                />
              </div>
              <textarea
                rows={3}
                value={details}
                onChange={(e) => setDetails(e.target.value)}
                placeholder="Flight number, guest count, preferred salon, or bespoke requirements..."
                aria-label="Request details"
                className="w-full rounded-lg border border-stone-300 dark:border-stone-700 bg-transparent px-3 py-2 text-xs"
              />
              <button
                type="submit"
                disabled={submitting}
                className="inline-flex items-center gap-2 rounded-lg bg-[var(--mv-accent)] text-white px-5 py-2.5 text-xs font-medium disabled:opacity-50"
              >
                <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
                {submitting ? t('services.submitting') : t('services.submit')}
              </button>
            </>
          )}

          {requests.length > 0 && (
            <div className="pt-4 border-t border-stone-200 dark:border-stone-800 space-y-2 text-xs">
              <p className="font-semibold">{t('services.recentTitle')}</p>
              {requests.slice(0, 5).map((req) => (
                <div key={req.id} className="flex justify-between items-center py-1.5 border-b border-stone-100 dark:border-stone-800 last:border-b-0">
                  <span>{req.serviceType} · {req.preferredDate}</span>
                  <span className="capitalize font-mono text-stone-500">{req.status}</span>
                </div>
              ))}
            </div>
          )}
        </form>
      </section>
    </div>
  );
}
