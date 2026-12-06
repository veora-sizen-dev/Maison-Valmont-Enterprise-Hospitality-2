'use client';
/*
 * Copyright (c) [YEAR] [OWNER_LEGAL_NAME]. All rights reserved.
 * Licensed under the Proprietary Commercial License (SEE LICENSE IN LICENSE).
 */

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { Calendar, CheckCircle2, Clock, Download, Users, XCircle } from 'lucide-react';
import { useDomainQuery, usePlatformData } from '../../shared/api/dal/PlatformDataProvider';
import { DiningTable, TableReservation } from '../../shared/api/contracts/schemas';
import { buildReservationIcs } from '../../shared/lib/hospitality-math';
import { useAuth } from '../../shared/api/auth/AuthProvider';

const TIME_SLOTS = ['12:00', '12:45', '13:30', '18:30', '19:15', '20:00', '20:45', '21:30'];

export function TableReservationExperience() {
  const { branchId, tenantId, activeBranch, adapterId, provider, invalidateDomains, pushToast } = usePlatformData();
  const { user, signInWithGoogle, getIdToken } = useAuth();
  const searchParams = useSearchParams();
  const { data: tables, loading: tablesLoading } = useDomainQuery<DiningTable>('tables', { branchId });
  const { data: reservations, loading: reservationsLoading } = useDomainQuery<TableReservation>('reservations', { branchId });

  const [date, setDate] = useState('2026-12-10');
  const [timeSlot, setTimeSlot] = useState('19:15');
  const [partySize, setPartySize] = useState(2);
  const [seatingArea, setSeatingArea] = useState<TableReservation['seatingArea']>('Main Dining');
  const [selectedTableId, setSelectedTableId] = useState<string>('T-01');
  const [guestNameDraft, setGuestNameDraft] = useState<string | null>(null);
  const [guestEmailDraft, setGuestEmailDraft] = useState<string | null>(null);
  const [guestPhone, setGuestPhone] = useState('');
  const [occasion, setOccasion] = useState('Evening Dining');
  const [reminderOptIn, setReminderOptIn] = useState(true);
  const [waitlistMode, setWaitlistMode] = useState(false);
  const [confirmed, setConfirmed] = useState<TableReservation | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [cancellingId, setCancellingId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const paramDate = searchParams.get('date');
  const paramGuests = searchParams.get('guests');
  useEffect(() => {
    queueMicrotask(() => {
      if (paramDate && /^\d{4}-\d{2}-\d{2}$/.test(paramDate)) setDate(paramDate);
      if (paramGuests && Number(paramGuests) >= 1 && Number(paramGuests) <= 20) {
        setPartySize(Number(paramGuests));
      }
    });
  }, [paramDate, paramGuests]);

  const guestName = guestNameDraft ?? (user.id !== 'guest' ? user.fullName : '');
  const guestEmail = guestEmailDraft ?? (user.id !== 'guest' ? user.email : '');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!guestName.trim() || !guestEmail.includes('@') || guestPhone.trim().length < 5) {
      setError('Please enter a valid name, email address, and phone number.');
      return;
    }

    setSubmitting(true);
    try {
      let authToken: string | null = null;
      if (adapterId !== 'mock') {
        authToken = await getIdToken();
        if (!authToken || user.id === 'guest' || !user.emailVerified) {
          throw new Error('Verified guest sign-in is required to persist live table reservations.');
        }
      }

      const reservationPayload = {
        tenantId,
        branchId,
        guestName: guestName.trim(),
        guestEmail: guestEmail.trim(),
        guestPhone: guestPhone.trim(),
        partySize,
        date,
        timeSlot,
        seatingArea,
        tableId: waitlistMode ? undefined : selectedTableId,
        occasion,
        reminderOptIn,
        status: waitlistMode ? ('waitlist' as const) : ('confirmed' as const),
      };

      let created: TableReservation;
      if (adapterId === 'firebase' && authToken) {
        const res = await fetch('/api/reservations', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${authToken}`,
          },
          body: JSON.stringify(reservationPayload),
        });
        const json = (await res.json()) as { item?: TableReservation; error?: string };
        if (!res.ok || !json.item) {
          throw new Error(json.error || 'Unable to submit reservation');
        }
        created = json.item;
      } else {
        created = await provider.reservations.create({
          ...reservationPayload,
          createdAt: new Date().toISOString(),
        });
      }
      invalidateDomains('reservations');
      setConfirmed(created);
      pushToast({
        title: waitlistMode ? 'Waitlist Request Logged' : `Table Confirmed (${created.id})`,
        description: `${date} at ${timeSlot} · ${partySize} guests`,
        tone: 'success',
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to submit reservation');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDownloadIcs = async (res: TableReservation) => {
    let ics = '';
    try {
      const response = await fetch('/api/reservations/ics', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          id: res.id,
          title: `Dining at ${activeBranch.name}`,
          location: activeBranch.address,
          date: res.date,
          timeSlot: res.timeSlot,
          description: `Table ${res.tableId || 'Waitlist'} for ${res.partySize} guests (${res.seatingArea})`,
        }),
      });
      if (response.ok) {
        ics = await response.text();
      }
    } catch {
      // Fallback to deterministic generator
    }
    if (!ics) {
      ics = buildReservationIcs({
        id: res.id,
        title: `Dining at ${activeBranch.name}`,
        location: activeBranch.address,
        date: res.date,
        timeSlot: res.timeSlot,
        description: `Table ${res.tableId || 'Waitlist'} for ${res.partySize} guests (${res.seatingArea})`,
      });
    }
    const blob = new Blob([ics], { type: 'text/calendar;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `valmont-${res.id}.ics`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleCancelReservation = async (id: string) => {
    setCancellingId(id);
    try {
      if (adapterId === 'firebase') {
        const token = await getIdToken();
        if (!token || user.id === 'guest' || !user.emailVerified) {
          throw new Error('Verified guest sign-in required to cancel live reservations.');
        }
        const res = await fetch(`/api/reservations/${encodeURIComponent(id)}`, {
          method: 'PATCH',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({ status: 'cancelled' }),
        });
        if (!res.ok) {
          const err = (await res.json()) as { error?: string };
          throw new Error(err.error || 'Unable to cancel reservation');
        }
      } else {
        await provider.reservations.update(id, { status: 'cancelled' });
      }
      invalidateDomains('reservations');
      pushToast({ title: 'Reservation Cancelled', description: `Booking ${id} updated.`, tone: 'info' });
    } catch (err) {
      pushToast({
        title: 'Cancellation Failed',
        description: err instanceof Error ? err.message : 'Unable to cancel reservation.',
        tone: 'error',
      });
    } finally {
      setCancellingId(null);
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 space-y-10">
      <div className="border-b border-stone-200 dark:border-stone-800 pb-6 space-y-2">
        <p className="text-xs text-stone-500 dark:text-stone-400">{activeBranch.name} · {activeBranch.address}</p>
        <h1 className="font-display text-4xl font-semibold">Table Reservations & Floor Map</h1>
        <p className="text-sm text-stone-600 dark:text-stone-400 max-w-2xl">
          Select your preferred dining room or courtyard table directly on our live floor plan, or join the priority evening waitlist.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* Left: Interactive Seating Map */}
        <div className="lg:col-span-7 space-y-4">
          <div className="rounded-xl bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-800 p-5 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-1">
              <h2 className="font-display text-xl font-semibold">Interactive Dining Floor Plan</h2>
              <span className="text-xs text-stone-500">Click an available table</span>
            </div>

            <div className="relative w-full aspect-[16/10] rounded-lg border border-stone-200 dark:border-stone-800 bg-stone-50 dark:bg-stone-950 overflow-hidden">
              <svg viewBox="0 0 100 100" className="w-full h-full" role="img" aria-label="Restaurant seating map">
                <rect x="4" y="4" width="92" height="40" rx="2" fill="none" stroke="currentColor" strokeOpacity="0.15" strokeDasharray="2 2" />
                <text x="7" y="11" fontSize="3.2" fill="currentColor" opacity="0.55">MAIN DINING SALON</text>
                <rect x="4" y="48" width="60" height="46" rx="2" fill="none" stroke="currentColor" strokeOpacity="0.15" strokeDasharray="2 2" />
                <text x="7" y="55" fontSize="3.2" fill="currentColor" opacity="0.55">OLIVE COURTYARD TERRACE</text>
                <rect x="68" y="48" width="28" height="46" rx="2" fill="none" stroke="currentColor" strokeOpacity="0.15" strokeDasharray="2 2" />
                <text x="70" y="55" fontSize="3.2" fill="currentColor" opacity="0.55">CHEF & SALON</text>

                {tables.map((tbl) => {
                  const isSelected = selectedTableId === tbl.id;
                  const unavailable = tbl.status === 'occupied';
                  return (
                    <g
                      key={tbl.id}
                      transform={`translate(${tbl.x}, ${tbl.y})`}
                      onClick={() => {
                        if (!unavailable) {
                          setSelectedTableId(tbl.id);
                          setSeatingArea(tbl.area);
                        }
                      }}
                      className={unavailable ? 'cursor-not-allowed opacity-45' : 'cursor-pointer'}
                    >
                      <rect
                        x="-9"
                        y="-6"
                        width="18"
                        height="12"
                        rx="2.5"
                        fill={isSelected ? '#1B4D3E' : unavailable ? '#78716C' : '#FFFFFF'}
                        stroke={isSelected ? '#C5A26D' : '#A8A29E'}
                        strokeWidth={isSelected ? '1.2' : '0.6'}
                      />
                      <text
                        x="0"
                        y="-0.3"
                        textAnchor="middle"
                        fontSize="2.8"
                        fontWeight="600"
                        fill={isSelected ? '#FFFFFF' : '#1C1917'}
                      >
                        {tbl.label}
                      </text>
                      <text
                        x="0"
                        y="3.5"
                        textAnchor="middle"
                        fontSize="2.2"
                        fill={isSelected ? '#E7E5E4' : '#78716C'}
                      >
                        {tbl.capacity}p · {tbl.status}
                      </text>
                    </g>
                  );
                })}
              </svg>
              {!tablesLoading && tables.length === 0 && (
                <div className="absolute inset-0 flex flex-col items-center justify-center bg-stone-50/85 dark:bg-stone-950/85 backdrop-blur-[1px] p-4 text-center space-y-2">
                  <p className="text-xs font-medium text-stone-700 dark:text-stone-300">
                    No floor plan tables published for {activeBranch.name} yet.
                  </p>
                  <Link href="/demo" className="text-xs text-[var(--mv-accent)] underline">
                    Preview seeded floor map in /demo
                  </Link>
                </div>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-4 text-xs text-stone-500">
              <span>Selected Table: <strong className="text-stone-900 dark:text-stone-100">{selectedTableId}</strong></span>
              <span aria-hidden="true">·</span>
              <span>Area: <strong>{seatingArea}</strong></span>
            </div>
          </div>

          {/* Modify / Cancel Existing Reservations */}
          <div className="rounded-xl bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-800 p-5 space-y-3">
            <h3 className="font-display text-lg font-semibold">Manage Existing Reservations</h3>
            {reservationsLoading ? (
              <div className="h-16 rounded-lg bg-stone-100 dark:bg-stone-800 animate-pulse" />
            ) : reservations.length === 0 ? (
              <p className="text-xs text-stone-500">
                {user.id === 'guest'
                  ? 'Sign in under My Account to view and manage your saved table reservations.'
                  : 'No active table reservations yet for this branch.'}
              </p>
            ) : (
              <div className="divide-y divide-stone-100 dark:divide-stone-800 text-xs">
                {reservations.slice(0, 5).map((r) => (
                  <div key={r.id} className="py-3 flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <p className="font-medium">{r.id} · {r.guestName} ({r.partySize} guests)</p>
                      <p className="text-stone-500">
                        {r.date} at {r.timeSlot} · {r.seatingArea} · Status: <strong className="capitalize">{r.status}</strong>
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => handleDownloadIcs(r)}
                        className="inline-flex items-center gap-1 rounded border border-stone-300 dark:border-stone-700 px-2.5 py-1 hover:bg-stone-100 dark:hover:bg-stone-800"
                      >
                        <Download className="w-3 h-3" aria-hidden="true" />
                        .ICS
                      </button>
                      {r.status !== 'cancelled' && r.status !== 'completed' && (
                        <button
                          type="button"
                          disabled={cancellingId === r.id}
                          onClick={() => void handleCancelReservation(r.id)}
                          className="inline-flex items-center gap-1 rounded border border-red-300 dark:border-red-900 text-red-700 dark:text-red-400 px-2.5 py-1 hover:bg-red-50 dark:hover:bg-red-950/30 disabled:opacity-40"
                        >
                          <XCircle className="w-3 h-3" aria-hidden="true" />
                          {cancellingId === r.id ? 'Cancelling...' : 'Cancel'}
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Right: Reservation Form / Confirmation */}
        <div className="lg:col-span-5">
          {confirmed ? (
            <div className="rounded-xl bg-white dark:bg-stone-900 border border-emerald-300 dark:border-emerald-900 p-6 space-y-4">
              <div className="flex items-center gap-2 text-emerald-700 dark:text-emerald-400">
                <CheckCircle2 className="w-5 h-5" aria-hidden="true" />
                <h2 className="font-display text-2xl font-semibold">
                  {confirmed.status === 'waitlist' ? 'Added to Priority Waitlist' : 'Table Reserved'}
                </h2>
              </div>
              <p className="text-sm text-stone-600 dark:text-stone-300">
                Confirmation <strong className="font-mono">{confirmed.id}</strong> for {confirmed.guestName}.
              </p>
              <div className="rounded-lg bg-stone-50 dark:bg-stone-950 p-4 text-xs space-y-1.5 font-mono">
                <p>Date: {confirmed.date} · {confirmed.timeSlot}</p>
                <p>Party: {confirmed.partySize} Guests · {confirmed.seatingArea}</p>
                <p>Table: {confirmed.tableId || 'Waitlist Priority'}</p>
              </div>
              <div className="flex flex-wrap gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => handleDownloadIcs(confirmed)}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-[var(--mv-accent)] text-white px-4 py-2 text-xs font-medium"
                >
                  <Download className="w-3.5 h-3.5" aria-hidden="true" />
                  Add to Calendar (.ics)
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmed(null)}
                  className="rounded-lg border border-stone-300 dark:border-stone-700 px-4 py-2 text-xs font-medium"
                >
                  Book Another Table
                </button>
              </div>
            </div>
          ) : (
            <form
              onSubmit={handleSubmit}
              className="rounded-xl bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-800 p-6 space-y-4"
            >
              <div className="flex items-center justify-between">
                <h2 className="font-display text-2xl font-semibold">Reserve Your Table</h2>
                <label className="flex items-center gap-1.5 text-xs cursor-pointer">
                  <input
                    type="checkbox"
                    checked={waitlistMode}
                    onChange={(e) => setWaitlistMode(e.target.checked)}
                  />
                  Waitlist mode
                </label>
              </div>

              {adapterId !== 'mock' && (user.id === 'guest' || !user.emailVerified) && (
                <div className="rounded-lg border border-amber-300 dark:border-amber-800 bg-amber-50/70 dark:bg-amber-950/30 p-3 text-xs space-y-2">
                  <p className="font-medium text-amber-900 dark:text-amber-200">
                    {user.id === 'guest'
                      ? 'Verified guest sign-in is required to persist live reservations.'
                      : 'Verify your email address in My Account to confirm live reservations.'}
                  </p>
                  <div className="flex flex-wrap gap-2">
                    {user.id === 'guest' && (
                      <button
                        type="button"
                        onClick={() => void signInWithGoogle()}
                        className="rounded border border-stone-300 dark:border-stone-700 bg-white dark:bg-stone-900 px-2.5 py-1 font-medium"
                      >
                        Sign in with Google
                      </button>
                    )}
                    <Link
                      href="/account"
                      className="rounded border border-stone-300 dark:border-stone-700 bg-white dark:bg-stone-900 px-2.5 py-1 font-medium"
                    >
                      Open Account Portal
                    </Link>
                  </div>
                </div>
              )}

              {error && (
                <p role="alert" className="rounded-lg bg-red-50 dark:bg-red-950/30 text-red-700 dark:text-red-300 px-3 py-2 text-xs">
                  {error}
                </p>
              )}

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label htmlFor="res-date" className="block text-xs font-medium mb-1">Date</label>
                  <div className="relative flex items-center">
                    <Calendar className="w-3.5 h-3.5 text-stone-400 absolute start-3 pointer-events-none" aria-hidden="true" />
                    <input
                      id="res-date"
                      type="date"
                      value={date}
                      onChange={(e) => setDate(e.target.value)}
                      className="w-full rounded-lg border border-stone-300 dark:border-stone-700 bg-transparent ps-8 pe-3 py-2 text-xs font-mono"
                    />
                  </div>
                </div>
                <div>
                  <label htmlFor="res-party" className="block text-xs font-medium mb-1">Party Size</label>
                  <div className="relative flex items-center">
                    <Users className="w-3.5 h-3.5 text-stone-400 absolute start-3 pointer-events-none" aria-hidden="true" />
                    <select
                      id="res-party"
                      value={partySize}
                      onChange={(e) => setPartySize(Number(e.target.value))}
                      className="w-full rounded-lg border border-stone-300 dark:border-stone-700 bg-white dark:bg-stone-900 ps-8 pe-3 py-2 text-xs"
                    >
                      {[1, 2, 3, 4, 5, 6, 8, 10].map((n) => (
                        <option key={n} value={n}>{n} Guests</option>
                      ))}
                    </select>
                  </div>
                </div>
              </div>

              <div>
                <p className="text-xs font-medium mb-1.5 flex items-center gap-1">
                  <Clock className="w-3.5 h-3.5 text-stone-400" aria-hidden="true" />
                  Select Time Slot
                </p>
                <div className="grid grid-cols-4 gap-1.5">
                  {TIME_SLOTS.map((slot) => (
                    <button
                      key={slot}
                      type="button"
                      onClick={() => setTimeSlot(slot)}
                      className={`py-1.5 rounded-md font-mono tabular-nums text-xs border transition-colors ${
                        timeSlot === slot
                          ? 'bg-[var(--mv-accent)] text-white border-[var(--mv-accent)]'
                          : 'border-stone-300 dark:border-stone-700 hover:bg-stone-100 dark:hover:bg-stone-800'
                      }`}
                    >
                      {slot}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label htmlFor="res-area" className="block text-xs font-medium mb-1">Seating Area Preference</label>
                <select
                  id="res-area"
                  value={seatingArea}
                  onChange={(e) => setSeatingArea(e.target.value as TableReservation['seatingArea'])}
                  className="w-full rounded-lg border border-stone-300 dark:border-stone-700 bg-white dark:bg-stone-900 px-3 py-2 text-xs"
                >
                  <option value="Main Dining">Main Dining</option>
                  <option value="Courtyard Terrace">Courtyard Terrace</option>
                  <option value="Chef Counter">Chef Counter</option>
                  <option value="Private Salon">Private Salon</option>
                </select>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label htmlFor="res-name" className="block text-xs font-medium mb-1">Guest Name</label>
                  <input
                    id="res-name"
                    type="text"
                    required
                    value={guestName}
                    onChange={(e) => setGuestNameDraft(e.target.value)}
                    className="w-full rounded-lg border border-stone-300 dark:border-stone-700 bg-transparent px-3 py-2 text-xs"
                  />
                </div>
                <div>
                  <label htmlFor="res-phone" className="block text-xs font-medium mb-1">Phone</label>
                  <input
                    id="res-phone"
                    type="tel"
                    required
                    value={guestPhone}
                    onChange={(e) => setGuestPhone(e.target.value)}
                    className="w-full rounded-lg border border-stone-300 dark:border-stone-700 bg-transparent px-3 py-2 text-xs"
                  />
                </div>
              </div>

              <div>
                <label htmlFor="res-email" className="block text-xs font-medium mb-1">Email</label>
                <input
                  id="res-email"
                  type="email"
                  required
                  value={guestEmail}
                  onChange={(e) => setGuestEmailDraft(e.target.value)}
                  className="w-full rounded-lg border border-stone-300 dark:border-stone-700 bg-transparent px-3 py-2 text-xs"
                />
              </div>

              <div>
                <label htmlFor="res-occasion" className="block text-xs font-medium mb-1">Special Occasion</label>
                <input
                  id="res-occasion"
                  type="text"
                  value={occasion}
                  onChange={(e) => setOccasion(e.target.value)}
                  placeholder="Anniversary, Business Dinner..."
                  className="w-full rounded-lg border border-stone-300 dark:border-stone-700 bg-transparent px-3 py-2 text-xs"
                />
              </div>

              <label className="flex items-center gap-2 text-xs text-stone-600 dark:text-stone-400 cursor-pointer">
                <input
                  type="checkbox"
                  checked={reminderOptIn}
                  onChange={(e) => setReminderOptIn(e.target.checked)}
                />
                Receive SMS & Calendar reminder 2 hours before seating
              </label>

              <button
                type="submit"
                disabled={submitting}
                className="w-full py-3 px-4 rounded-lg bg-[var(--mv-accent)] text-white text-sm font-medium hover:opacity-90 transition-opacity disabled:opacity-50"
              >
                {submitting ? 'Confirming...' : waitlistMode ? 'Join Priority Waitlist' : 'Confirm Table Reservation'}
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
