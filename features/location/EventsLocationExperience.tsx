'use client';
/*
 * Copyright (c) [YEAR] [OWNER_LEGAL_NAME]. All rights reserved.
 * Licensed under the Proprietary Commercial License (SEE LICENSE IN LICENSE).
 */

import React, { useEffect, useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { Music, Navigation, Phone } from 'lucide-react';
import { useDomainQuery, usePlatformData } from '../../shared/api/dal/PlatformDataProvider';
import { useI18n } from '../../shared/i18n/I18nProvider';
import { useAuth } from '../../shared/api/auth/AuthProvider';
import {
  EventRsvpRecord,
  listOwnedCollection,
} from '../../shared/api/adapters/firebase-adapter';
import { ContentItem } from '../../shared/api/contracts/schemas';
import { isBranchOpenNow } from '../../shared/config/tenants';
import { generateRecordId } from '../../shared/lib/hospitality-math';

function createMockRsvpId(): string {
  return generateRecordId('RSVP');
}

export function EventsLocationExperience() {
  const { allBranches, branchId, setBranchId, activeBranch, adapterId, pushToast } = usePlatformData();
  const { data: content, loading: eventsLoading } = useDomainQuery<ContentItem>('content');
  const { money } = useI18n();
  const { user, signInWithGoogle, getIdToken } = useAuth();

  const events = content.filter((c) => c.type === 'event');
  const [rsvpEventId, setRsvpEventId] = useState<string | null>(null);
  const [rsvpSeats, setRsvpSeats] = useState(2);
  const [rsvpEmail, setRsvpEmail] = useState('');
  const [rsvpSubmitting, setRsvpSubmitting] = useState(false);
  const [rsvpError, setRsvpError] = useState<string | null>(null);
  const [rsvps, setRsvps] = useState<EventRsvpRecord[]>([]);
  const [seatAdjustments, setSeatAdjustments] = useState<Record<string, number>>({});

  const [contactName, setContactName] = useState('');
  const [contactEmail, setContactEmail] = useState('');
  const [contactSubject, setContactSubject] = useState('Private Dining Inquiry');
  const [contactMessage, setContactMessage] = useState('');
  const [contactSubmitting, setContactSubmitting] = useState(false);
  const [contactError, setContactError] = useState<string | null>(null);
  const [contactConfirmed, setContactConfirmed] = useState(false);

  useEffect(() => {
    let active = true;
    if (user.id === 'guest') {
      queueMicrotask(() => {
        if (active) setRsvps([]);
      });
      return () => {
        active = false;
      };
    }
    void listOwnedCollection<EventRsvpRecord>('event_rsvps').then((items) => {
      if (active) setRsvps(items);
    });
    return () => {
      active = false;
    };
  }, [user.id]);

  const handleRsvpSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!rsvpEventId) return;
    setRsvpError(null);
    const email = (rsvpEmail.trim() || user.email || '').trim();
    if (!email.includes('@')) {
      setRsvpError('Please enter a valid guest email for ticket confirmation.');
      return;
    }
    const targetEvent = events.find((x) => x.id === rsvpEventId);
    if (!targetEvent) return;

    setRsvpSubmitting(true);
    try {
      let record: EventRsvpRecord;
      if (adapterId === 'mock') {
        record = {
          id: createMockRsvpId(),
          ownerUid: user.id,
          eventId: targetEvent.id,
          eventTitle: targetEvent.title,
          branchId,
          seats: rsvpSeats,
          guestEmail: email,
          status: 'confirmed',
          createdAt: new Date().toISOString(),
        };
      } else {
        const token = await getIdToken();
        if (!token || user.id === 'guest' || !user.emailVerified) {
          throw new Error('Verified guest authentication is required to reserve event tickets.');
        }
        const res = await fetch('/api/inquiries', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({
            kind: 'event_rsvp',
            eventId: targetEvent.id,
            eventTitle: targetEvent.title,
            branchId,
            seats: rsvpSeats,
            guestEmail: email,
          }),
        });
        if (!res.ok) {
          const err = (await res.json()) as { error?: string };
          throw new Error(err.error || 'Unable to confirm tickets');
        }
        const apiRes = (await res.json()) as { id: string; createdAt: string };
        record = {
          id: apiRes.id,
          ownerUid: user.id,
          eventId: targetEvent.id,
          eventTitle: targetEvent.title,
          branchId,
          seats: rsvpSeats,
          guestEmail: email,
          status: 'confirmed',
          createdAt: apiRes.createdAt,
        };
      }
      setRsvps((prev) => [record, ...prev]);
      setSeatAdjustments((prev) => ({
        ...prev,
        [targetEvent.id]: (prev[targetEvent.id] || 0) + rsvpSeats,
      }));
      pushToast({
        title: 'Event Tickets Reserved',
        description: `${rsvpSeats} seat(s) held for ${targetEvent.title}.`,
        tone: 'success',
      });
      setRsvpEventId(null);
    } catch (err) {
      setRsvpError(err instanceof Error ? err.message : 'Unable to confirm event RSVP');
    } finally {
      setRsvpSubmitting(false);
    }
  };

  const handleContactSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setContactError(null);
    if (!contactName.trim() || !contactEmail.includes('@')) {
      setContactError('Please provide your full name and a valid email address.');
      return;
    }
    setContactSubmitting(true);
    try {
      const messageBody = contactMessage.trim() || `${contactSubject} callback request`;
      if (adapterId !== 'mock') {
        const token = await getIdToken();
        if (!token || user.id === 'guest' || !user.emailVerified) {
          throw new Error('Verified guest sign-in is required to dispatch inquiries.');
        }
        const res = await fetch('/api/inquiries', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({
            kind: 'contact_inquiry',
            branchId,
            subject: contactSubject,
            name: contactName.trim(),
            email: contactEmail.trim(),
            message: messageBody,
          }),
        });
        if (!res.ok) {
          const err = (await res.json()) as { error?: string };
          throw new Error(err.error || 'Unable to submit inquiry');
        }
      }
      setContactConfirmed(true);
      setContactMessage('');
      pushToast({
        title: 'Inquiry Dispatched',
        description: `${contactSubject} sent to ${activeBranch.shortName} team.`,
        tone: 'success',
      });
    } catch (err) {
      setContactError(err instanceof Error ? err.message : 'Unable to dispatch inquiry');
    } finally {
      setContactSubmitting(false);
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 space-y-14">
      <div className="border-b border-stone-200 dark:border-stone-800 pb-6 space-y-2">
        <p className="text-xs text-stone-500">Paris · Geneva · Milan</p>
        <h1 className="font-display text-4xl font-semibold">Events, Live Music & Branch Locator</h1>
      </div>

      {/* Upcoming Events & Live Music */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        <div className="lg:col-span-8 space-y-5">
          <h2 className="font-display text-2xl font-semibold">Seasonal Gatherings & Ticketed Dinners</h2>
          {eventsLoading ? (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="h-64 rounded-xl bg-stone-100 dark:bg-stone-900 animate-pulse" />
              <div className="h-64 rounded-xl bg-stone-100 dark:bg-stone-900 animate-pulse" />
            </div>
          ) : events.length === 0 ? (
            <div className="rounded-xl border border-stone-200 dark:border-stone-800 p-8 text-center text-xs text-stone-500">
              No seasonal gatherings scheduled right now. Subscribe for private cellar announcements.
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {events.map((ev) => {
                const priceCents = Number(ev.metadata?.priceCents || 18000);
                const baseSeats = Number(ev.metadata?.seatsRemaining || 12);
                const seats = Math.max(0, baseSeats - (seatAdjustments[ev.id] || 0));
                return (
                  <article key={ev.id} className="rounded-xl bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-800 overflow-hidden flex flex-col">
                    {ev.image && (
                      <div className="relative aspect-[16/9]">
                        <Image src={ev.image} alt={ev.title} fill referrerPolicy="no-referrer" className="object-cover" sizes="400px" />
                      </div>
                    )}
                    <div className="p-5 flex-1 flex flex-col justify-between space-y-4">
                      <div className="space-y-1.5">
                        <p className="text-xs font-mono text-stone-500">{ev.date} · {String(ev.metadata?.time || '19:30')}</p>
                        <h3 className="font-display text-xl font-semibold">{ev.title}</h3>
                        <p className="text-xs text-stone-600 dark:text-stone-400">{ev.summary}</p>
                      </div>
                      <div className="flex items-center justify-between pt-3 border-t border-stone-100 dark:border-stone-800 text-xs">
                        <span className="font-mono tabular-nums font-semibold">
                          {money(priceCents)} · {seats} seats left
                        </span>
                        <button
                          type="button"
                          disabled={seats === 0}
                          onClick={() => {
                            setRsvpEventId(ev.id);
                            setRsvpError(null);
                          }}
                          className="rounded-lg bg-[var(--mv-accent)] text-white px-3.5 py-1.5 font-medium disabled:opacity-40"
                        >
                          {seats === 0 ? 'Sold Out' : 'RSVP / Tickets'}
                        </button>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          )}

          {rsvpEventId && (
            <form
              onSubmit={handleRsvpSubmit}
              className="rounded-xl border border-[var(--mv-accent)] bg-white dark:bg-stone-900 p-5 space-y-3 text-xs"
            >
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div>
                  <p className="font-semibold">Reserve Seats: {events.find((x) => x.id === rsvpEventId)?.title}</p>
                  <p className="text-stone-500">Confirmed instantly via guest email</p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <input
                    type="email"
                    required
                    value={rsvpEmail || user.email}
                    onChange={(e) => setRsvpEmail(e.target.value)}
                    placeholder="guest@example.com"
                    aria-label="Ticket confirmation email"
                    className="rounded-lg border border-stone-300 dark:border-stone-700 bg-transparent px-3 py-2"
                  />
                  <select
                    value={rsvpSeats}
                    onChange={(e) => setRsvpSeats(Number(e.target.value))}
                    aria-label="Number of tickets"
                    className="rounded-lg border border-stone-300 dark:border-stone-700 bg-white dark:bg-stone-900 px-3 py-2"
                  >
                    {[1, 2, 4, 6].map((n) => (
                      <option key={n} value={n}>{n} Ticket(s)</option>
                    ))}
                  </select>
                  <button
                    type="submit"
                    disabled={rsvpSubmitting}
                    className="rounded-lg bg-[var(--mv-accent)] text-white px-4 py-2 font-medium disabled:opacity-50"
                  >
                    {rsvpSubmitting ? 'Confirming...' : 'Confirm Tickets'}
                  </button>
                </div>
              </div>
              {rsvpError && <p className="text-red-600">{rsvpError}</p>}
            </form>
          )}

          {rsvps.length > 0 && (
            <div className="rounded-xl bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-800 p-4 space-y-2 text-xs">
              <p className="font-semibold">Confirmed Event Tickets ({rsvps.length})</p>
              {rsvps.slice(0, 3).map((r) => (
                <div key={r.id} className="flex justify-between py-1 border-t border-stone-100 dark:border-stone-800">
                  <span>{r.eventTitle} ({r.seats} seat{r.seats > 1 ? 's' : ''})</span>
                  <span className="font-mono text-emerald-700 dark:text-emerald-400">{r.status}</span>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Live Music Schedule & Nearby Attractions */}
        <div className="lg:col-span-4 space-y-5">
          <div className="rounded-xl bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-800 p-5 space-y-3 text-xs">
            <div className="flex items-center gap-2">
              <Music className="w-4 h-4 text-[var(--mv-accent-secondary)]" aria-hidden="true" />
              <h3 className="font-display text-lg font-semibold">Live Salon Acoustics</h3>
            </div>
            <div className="divide-y divide-stone-100 dark:divide-stone-800">
              <div className="py-2 flex justify-between"><span>Thu · Solo Cello</span><span className="font-mono">20:00 – 22:30</span></div>
              <div className="py-2 flex justify-between"><span>Fri · Acoustic Jazz Trio</span><span className="font-mono">20:30 – 23:30</span></div>
              <div className="py-2 flex justify-between"><span>Sat · Steinway Nocturne</span><span className="font-mono">19:30 – 23:00</span></div>
            </div>
          </div>

          <div className="rounded-xl bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-800 p-5 space-y-2 text-xs">
            <h3 className="font-display text-lg font-semibold">Nearby Landmarks</h3>
            <p className="text-stone-600 dark:text-stone-400">· Jardin des Tuileries (4 min walk)</p>
            <p className="text-stone-600 dark:text-stone-400">· Place Vendôme (2 min walk)</p>
            <p className="text-stone-600 dark:text-stone-400">· Musée du Louvre (7 min walk)</p>
          </div>
        </div>
      </section>

      {/* Multi-Branch Map, Live Status & Contact Form */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        <div className="lg:col-span-7 rounded-xl bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-800 p-6 space-y-5">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-2xl font-semibold">Multi-Branch Locator & Hours</h2>
            <span className="text-xs font-mono text-stone-500">{activeBranch.timezone}</span>
          </div>

          {/* Interactive Coordinate Map */}
          <div className="relative h-56 rounded-lg border border-stone-200 dark:border-stone-800 bg-stone-50 dark:bg-stone-950 overflow-hidden">
            <svg viewBox="0 0 100 60" className="w-full h-full" role="img" aria-label="European branch map">
              <path d="M5,10 Q45,5 95,18 M10,45 Q55,35 92,50" fill="none" stroke="currentColor" strokeOpacity="0.1" strokeWidth="0.6" />
              {allBranches.map((b, idx) => {
                const pos = [
                  { x: 24, y: 22 },
                  { x: 54, y: 34 },
                  { x: 78, y: 40 },
                ][idx] || { x: 50, y: 30 };
                const active = b.id === branchId;
                return (
                  <g key={b.id} transform={`translate(${pos.x}, ${pos.y})`} onClick={() => setBranchId(b.id)} className="cursor-pointer">
                    <circle r={active ? 4.2 : 3} fill={active ? '#1B4D3E' : '#9A7B4F'} />
                    <text x="6" y="1.2" fontSize="3.5" fontWeight={active ? '700' : '500'} fill="currentColor">
                      {b.city}
                    </text>
                  </g>
                );
              })}
            </svg>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs">
            {allBranches.map((b) => {
              const open = isBranchOpenNow(b);
              return (
                <div
                  key={b.id}
                  className={`rounded-lg border p-3.5 space-y-1.5 ${
                    b.id === branchId
                      ? 'border-[var(--mv-accent)] bg-stone-50 dark:bg-stone-800/50'
                      : 'border-stone-200 dark:border-stone-800'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <button type="button" onClick={() => setBranchId(b.id)} className="font-semibold hover:underline text-start">
                      {b.shortName}
                    </button>
                    <span className={open ? 'text-emerald-700 dark:text-emerald-400' : 'text-stone-500'}>
                      {open ? 'Open Now' : 'Closed'}
                    </span>
                  </div>
                  <p className="text-stone-500">{b.address}</p>
                  <p className="font-mono text-[11px] text-stone-500">Dining: {b.hours.dining}</p>
                  <div className="pt-1 flex items-center gap-3">
                    <a
                      href={`https://maps.google.com/?q=${b.coordinates.lat},${b.coordinates.lng}`}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 text-[var(--mv-accent)] hover:underline"
                    >
                      <Navigation className="w-3 h-3" aria-hidden="true" />
                      Directions
                    </a>
                    <a href={`tel:${b.phone.replace(/\s+/g, '')}`} className="inline-flex items-center gap-1 text-stone-500 hover:underline">
                      <Phone className="w-3 h-3" aria-hidden="true" />
                      Call
                    </a>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Contact, Private Dining & Callback Form */}
        <form
          onSubmit={handleContactSubmit}
          className="lg:col-span-5 rounded-xl bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-800 p-6 space-y-4"
        >
          <h2 className="font-display text-2xl font-semibold">Contact, Private Dining & Callback</h2>
          {adapterId !== 'mock' && (user.id === 'guest' || !user.emailVerified) && (
            <div className="rounded-lg border border-amber-300 dark:border-amber-800 bg-amber-50/70 dark:bg-amber-950/30 p-3 text-xs flex flex-wrap items-center justify-between gap-2">
              <span className="text-amber-900 dark:text-amber-200">Verified sign-in required for direct inquiry tickets.</span>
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
          {contactError && <p role="alert" className="text-xs text-red-600">{contactError}</p>}
          {contactConfirmed && (
            <div className="rounded-lg bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-900 px-3 py-2 text-xs text-emerald-800 dark:text-emerald-300">
              Inquiry sent to {activeBranch.shortName} Guest Relations.
            </div>
          )}
          <select
            value={contactSubject}
            onChange={(e) => setContactSubject(e.target.value)}
            aria-label="Inquiry subject"
            className="w-full rounded-lg border border-stone-300 dark:border-stone-700 bg-white dark:bg-stone-900 px-3 py-2 text-xs"
          >
            <option>Private Dining Inquiry</option>
            <option>Catering & Off-Site Gala Quote</option>
            <option>Request Immediate Callback</option>
            <option>General Concierge Message</option>
          </select>
          <input
            type="text"
            required
            value={contactName}
            onChange={(e) => setContactName(e.target.value)}
            placeholder="Full Name"
            aria-label="Contact Full Name"
            className="w-full rounded-lg border border-stone-300 dark:border-stone-700 bg-transparent px-3 py-2 text-xs"
          />
          <input
            type="email"
            required
            value={contactEmail}
            onChange={(e) => setContactEmail(e.target.value)}
            placeholder="Email Address for Reply"
            aria-label="Contact Email"
            className="w-full rounded-lg border border-stone-300 dark:border-stone-700 bg-transparent px-3 py-2 text-xs"
          />
          <textarea
            rows={3}
            value={contactMessage}
            onChange={(e) => setContactMessage(e.target.value)}
            placeholder="Event date, estimated party size, or callback window..."
            aria-label="Contact Message"
            className="w-full rounded-lg border border-stone-300 dark:border-stone-700 bg-transparent px-3 py-2 text-xs"
          />
          <button
            type="submit"
            disabled={contactSubmitting}
            className="w-full py-2.5 rounded-lg bg-[var(--mv-accent)] text-white text-xs font-medium disabled:opacity-50"
          >
            {contactSubmitting ? 'Dispatching...' : 'Submit Inquiry'}
          </button>
        </form>
      </section>
    </div>
  );
}
