'use client';
/*
 * Copyright (c) [YEAR] [OWNER_LEGAL_NAME]. All rights reserved.
 * Licensed under the Proprietary Commercial License (SEE LICENSE IN LICENSE).
 */

import React, { useEffect, useMemo, useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import {
  CheckCircle2,
  Compass,
  Expand,
  Info,
  Layers,
  Scale,
  ShieldCheck,
  Sparkles,
  X,
} from 'lucide-react';
import { useDomainQuery, usePlatformData } from '../../shared/api/dal/PlatformDataProvider';
import { useI18n } from '../../shared/i18n/I18nProvider';
import { useCart } from '../../shared/api/dal/CartProvider';
import { useAuth } from '../../shared/api/auth/AuthProvider';
import { Offer, Order, Room, RoomBooking, TenantSettings } from '../../shared/api/contracts/schemas';
import {
  STAY_EXTRAS,
  calculateNights,
  calculateStayQuoteTotals,
  collectRedeemedVoucherCodes,
  evaluateOfferDiscount,
  generateRecordId,
  hasBookingOverlap,
  validateGiftVoucherForCheckout,
  validatePromoOffer,
} from '../../shared/lib/hospitality-math';

function generateConfirmationCode(shortName: string): string {
  const prefix = shortName.slice(0, 3).toUpperCase();
  const suffix = generateRecordId('MV').slice(-5);
  return `MV-${prefix}-${suffix}`;
}

export interface RoomsBookingExperienceProps {
  initialRooms?: Room[];
  initialOffers?: Offer[];
}

export function RoomsBookingExperience({
  initialRooms,
  initialOffers,
}: RoomsBookingExperienceProps = {}) {
  const { branchId, tenantId, activeBranch, adapterId, featureFlags, provider, invalidateDomains, pushToast } =
    usePlatformData();
  const { data: rooms, loading } = useDomainQuery<Room>(
    'rooms',
    { branchId },
    { initialData: branchId === 'paris-flagship' ? initialRooms : undefined }
  );
  const { data: bookings } = useDomainQuery<RoomBooking>('bookings', { branchId });
  const { data: offers } = useDomainQuery<Offer>('offers', undefined, {
    initialData: initialOffers,
  });
  const { data: orders } = useDomainQuery<Order>('orders', { branchId });
  const { data: settingsList } = useDomainQuery<TenantSettings & { id: string }>('settings');
  const activeSettings = settingsList[0];
  const { compareRooms, toggleCompareRoom } = useCart();
  const { money, currency, t } = useI18n();
  const { user, signInWithGoogle, getIdToken } = useAuth();
  const searchParams = useSearchParams();

  const [categoryFilter, setCategoryFilter] = useState<string>('All');
  const [guestsCount, setGuestsCount] = useState(2);
  const [checkIn, setCheckIn] = useState('2026-12-12');
  const [checkOut, setCheckOut] = useState('2026-12-15');
  const [selectedRoom, setSelectedRoom] = useState<Room | null>(null);
  const [detailTab, setDetailTab] = useState<'gallery' | 'tour360' | 'floorplan'>('gallery');
  const [tourPanPct, setTourPanPct] = useState(50);
  const [selectedRatePlanId, setSelectedRatePlanId] = useState<string>('rp-flex');
  const [selectedExtras, setSelectedExtras] = useState<string[]>([]);
  const [earlyCheckIn, setEarlyCheckIn] = useState(false);
  const [lateCheckOut, setLateCheckOut] = useState(false);
  const [guestNameDraft, setGuestNameDraft] = useState<string | null>(null);
  const [guestEmailDraft, setGuestEmailDraft] = useState<string | null>(null);
  const [specialRequests, setSpecialRequests] = useState('');
  const [promoInput, setPromoInput] = useState('');
  const [appliedPromo, setAppliedPromo] = useState<Offer | undefined>(undefined);
  const [appliedVoucher, setAppliedVoucher] = useState<{
    code: string;
    amountCents: number;
    recipientName: string;
  } | null>(null);
  const [applyingCode, setApplyingCode] = useState(false);
  const [policyOpen, setPolicyOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [bookingError, setBookingError] = useState<string | null>(null);
  const [confirmedBooking, setConfirmedBooking] = useState<RoomBooking | null>(null);

  const [lookupCode, setLookupCode] = useState('');
  const [lookupResult, setLookupResult] = useState<RoomBooking | null>(null);
  const [serverUnavailableRoomIds, setServerUnavailableRoomIds] = useState<string[]>([]);
  const [checkingAvailability, setCheckingAvailability] = useState(false);
  const [availabilityWarning, setAvailabilityWarning] = useState<string | null>(null);
  const [availabilityVersion, setAvailabilityVersion] = useState(0);

  const paramCheckIn = searchParams.get('checkIn');
  const paramCheckOut = searchParams.get('checkOut');
  const paramGuests = searchParams.get('guests');
  const paramRoom = searchParams.get('room');

  useEffect(() => {
    queueMicrotask(() => {
      if (paramCheckIn && /^\d{4}-\d{2}-\d{2}$/.test(paramCheckIn)) setCheckIn(paramCheckIn);
      if (paramCheckOut && /^\d{4}-\d{2}-\d{2}$/.test(paramCheckOut)) setCheckOut(paramCheckOut);
      if (paramGuests && Number(paramGuests) >= 1 && Number(paramGuests) <= 12) {
        setGuestsCount(Number(paramGuests));
      }
    });
  }, [paramCheckIn, paramCheckOut, paramGuests]);

  useEffect(() => {
    if (paramRoom && rooms.length > 0) {
      const found = rooms.find((r) => r.id === paramRoom);
      if (found) {
        queueMicrotask(() => setSelectedRoom(found));
      }
    }
  }, [paramRoom, rooms]);

  useEffect(() => {
    const start = new Date(checkIn);
    const end = new Date(checkOut);
    if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime()) || end <= start) {
      queueMicrotask(() => {
        setServerUnavailableRoomIds([]);
        setAvailabilityWarning('Check-out date must be after check-in date.');
      });
      return;
    }
    let cancelled = false;
    queueMicrotask(() => {
      if (cancelled) return;
      setCheckingAvailability(true);
      setAvailabilityWarning(null);
    });

    fetch(
      `/api/availability?branchId=${encodeURIComponent(branchId)}&checkIn=${encodeURIComponent(checkIn)}&checkOut=${encodeURIComponent(checkOut)}`
    )
      .then(async (res) => {
        const json = (await res.json()) as {
          unavailableRoomIds?: string[];
          warning?: string;
          error?: string;
        };
        if (cancelled) return;
        if (!res.ok) {
          setAvailabilityWarning(json.error || 'Unable to verify real-time availability.');
          setServerUnavailableRoomIds([]);
          return;
        }
        setServerUnavailableRoomIds(Array.isArray(json.unavailableRoomIds) ? json.unavailableRoomIds : []);
        setAvailabilityWarning(json.warning || null);
      })
      .catch(() => {
        if (!cancelled) {
          setAvailabilityWarning('Live availability check offline; local schedule verification active.');
        }
      })
      .finally(() => {
        if (!cancelled) setCheckingAvailability(false);
      });

    return () => {
      cancelled = true;
    };
  }, [branchId, checkIn, checkOut, availabilityVersion]);

  const guestName = guestNameDraft ?? (user.id !== 'guest' ? user.fullName : '');
  const guestEmail = guestEmailDraft ?? (user.id !== 'guest' ? user.email : '');

  const nights = calculateNights(checkIn, checkOut);

  const filteredRooms = useMemo(() => {
    return rooms.filter((r) => {
      if (categoryFilter !== 'All' && r.category !== categoryFilter) return false;
      if (r.maxGuests < guestsCount) return false;
      return true;
    });
  }, [rooms, categoryFilter, guestsCount]);

  const activePlan =
    selectedRoom?.ratePlans.find((p) => p.id === selectedRatePlanId) || selectedRoom?.ratePlans[0];
  const nightlyCents = selectedRoom && activePlan ? Math.round(selectedRoom.baseRateCents * activePlan.priceMultiplier) : 0;
  const extrasCents = STAY_EXTRAS.filter((ex) => selectedExtras.includes(ex.label)).reduce(
    (s, ex) => s + ex.priceCents,
    0
  );
  const vatRatePercent = activeSettings?.taxRatePercent ?? 10;
  const rawSubtotalCents = nightlyCents * nights + extrasCents;
  const appliedCode = appliedVoucher?.code ?? appliedPromo?.code;
  const rawDiscountCents = appliedVoucher
    ? Math.min(rawSubtotalCents, appliedVoucher.amountCents)
    : evaluateOfferDiscount(appliedPromo, rawSubtotalCents);
  const stayQuote = calculateStayQuoteTotals({
    roomSubtotalCents: nightlyCents * nights,
    extrasCents,
    discountCents: rawDiscountCents,
    vatRatePercent,
  });
  const subtotalCents = stayQuote.subtotalCents;
  const discountCents = stayQuote.discountCents;
  const taxesCents = stayQuote.taxesCents;
  const totalCents = stayQuote.totalCents;

  const openRoomModal = (room: Room) => {
    setSelectedRoom(room);
    setDetailTab('gallery');
    setSelectedRatePlanId(room.ratePlans[0]?.id || 'rp-flex');
    setConfirmedBooking(null);
    setBookingError(null);
    setAppliedPromo(undefined);
    setAppliedVoucher(null);
    setPromoInput('');
  };

  const handleApplyPromo = async () => {
    const code = promoInput.trim().toUpperCase();
    if (!code) return;

    if (code.startsWith('MV-GIFT-')) {
      setApplyingCode(true);
      try {
        if (adapterId === 'mock') {
          const usedCodes = collectRedeemedVoucherCodes(orders, bookings);
          const mockCheck = validateGiftVoucherForCheckout(
            { code, amountCents: 25000, status: 'issued' },
            usedCodes,
            rawSubtotalCents
          );
          if (!mockCheck.valid) {
            pushToast({
              title: 'Gift Voucher Unavailable',
              description: `${code} has already been applied to an active order or stay.`,
              tone: 'warning',
            });
            return;
          }
          setAppliedPromo(undefined);
          setAppliedVoucher({ code, amountCents: 25000, recipientName: guestName || 'Guest' });
          pushToast({
            title: `Gift Voucher ${code} Applied`,
            description: `${money(mockCheck.creditCents)} applied to suite stay.`,
            tone: 'success',
          });
          return;
        }

        const token = await getIdToken();
        if (!token || user.id === 'guest' || !user.emailVerified) {
          pushToast({
            title: 'Verified Sign-In Required',
            description: 'Sign in with a verified account to validate and apply a digital gift voucher.',
            tone: 'warning',
          });
          return;
        }
        const res = await fetch(`/api/vouchers?code=${encodeURIComponent(code)}`, {
          headers: { Authorization: `Bearer ${token}` },
        });
        const json = (await res.json()) as {
          voucher?: {
            code: string;
            amountCents: number;
            recipientName: string;
            redeemable: boolean;
          };
          error?: string;
        };
        if (!res.ok || !json.voucher) {
          pushToast({
            title: 'Gift Voucher Not Found',
            description: json.error || `No verified voucher matched ${code}.`,
            tone: 'warning',
          });
          return;
        }
        if (!json.voucher.redeemable) {
          pushToast({
            title: 'Gift Voucher Already Redeemed',
            description: `Voucher ${code} has already been redeemed across dining or hotel stays.`,
            tone: 'warning',
          });
          return;
        }
        setAppliedPromo(undefined);
        setAppliedVoucher({
          code: json.voucher.code,
          amountCents: json.voucher.amountCents,
          recipientName: json.voucher.recipientName,
        });
        pushToast({
          title: `Voucher ${json.voucher.code} Applied`,
          description: `Credit up to ${money(json.voucher.amountCents)} applied to this suite stay.`,
          tone: 'success',
        });
      } catch {
        pushToast({
          title: 'Voucher Verification Failed',
          description: 'Unable to reach voucher verification service.',
          tone: 'error',
        });
      } finally {
        setApplyingCode(false);
      }
      return;
    }

    const match = offers.find((o) => o.code.toUpperCase() === code);
    const check = validatePromoOffer(match, rawSubtotalCents);
    if (!check.valid || !match) {
      const description =
        check.reason === 'EXPIRED'
          ? `Code ${code} has expired.`
          : check.reason === 'MIN_SPEND_NOT_MET' && match
            ? `Requires minimum stay spend of ${money(match.minSpendCents)}.`
            : check.reason === 'INACTIVE'
              ? `Code ${code} is currently inactive.`
              : 'Enter a valid seasonal privilege or MV-GIFT-XXXXXX voucher code.';
      pushToast({ title: 'Code Not Eligible', description, tone: 'warning' });
      return;
    }
    setAppliedVoucher(null);
    setAppliedPromo(match);
    pushToast({ title: `Applied ${match.code}`, description: match.title, tone: 'success' });
  };

  const handleConfirmBooking = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedRoom) return;
    setBookingError(null);
    const isSoldOutForWindow =
      serverUnavailableRoomIds.includes(selectedRoom.id) ||
      hasBookingOverlap(selectedRoom.id, checkIn, checkOut, bookings);
    if (isSoldOutForWindow) {
      const msg = 'This suite already has an overlapping confirmed stay. Please shift your dates.';
      setBookingError(msg);
      pushToast({
        title: 'Selected Dates Unavailable',
        description: msg,
        tone: 'error',
      });
      return;
    }

    setSubmitting(true);
    try {
      let authToken: string | null = null;
      if (adapterId !== 'mock') {
        authToken = await getIdToken();
        if (!authToken || user.id === 'guest' || !user.emailVerified) {
          throw new Error('Verified guest sign-in is required to authorize and persist suite reservations.');
        }

        const intentRes = await fetch('/api/payments/intent', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${authToken}`,
          },
          body: JSON.stringify({
            domain: 'hotel',
            currency,
            provider: 'stripe',
            promoCode: appliedCode,
            roomId: selectedRoom.id,
            ratePlanId: activePlan?.id || 'rp-flex',
            nights,
            extraIds: selectedExtras,
            extrasCount: selectedExtras.length,
            vatRatePercent,
            serviceChargePercent: 0,
          }),
        });
        const intentData = (await intentRes.json()) as {
          intentId?: string | null;
          skippedZeroTotal?: boolean;
          error?: string;
        };
        if (!intentRes.ok || (!intentData.intentId && !intentData.skippedZeroTotal)) {
          throw new Error(intentData.error || 'Booking pre-authorization failed');
        }
      }

      let created: RoomBooking;
      const code = generateConfirmationCode(activeBranch.shortName);
      if (adapterId === 'firebase' && authToken) {
        const res = await fetch('/api/bookings', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${authToken}`,
          },
          body: JSON.stringify({
            tenantId,
            branchId,
            roomId: selectedRoom.id,
            guestName: guestName.trim(),
            guestEmail: guestEmail.trim(),
            checkIn,
            checkOut,
            guestsCount,
            ratePlanId: activePlan?.id || 'rp-flex',
            extras: selectedExtras,
            promoCode: appliedCode,
            specialRequests: specialRequests.trim() || undefined,
            earlyCheckIn,
            lateCheckOut,
          }),
        });
        const json = (await res.json()) as { item?: RoomBooking; error?: string };
        if (!res.ok || !json.item) {
          throw new Error(json.error || 'Unable to confirm suite booking');
        }
        created = json.item;
      } else {
        const payload: Omit<RoomBooking, 'id'> = {
          tenantId,
          branchId,
          roomId: selectedRoom.id,
          roomName: selectedRoom.name,
          guestName: guestName.trim(),
          guestEmail: guestEmail.trim(),
          checkIn,
          checkOut,
          guestsCount,
          ratePlanId: activePlan?.id || 'rp-flex',
          extras: selectedExtras,
          specialRequests: specialRequests.trim() || undefined,
          earlyCheckIn,
          lateCheckOut,
          subtotalCents,
          taxesCents,
          totalCents,
          status: 'confirmed',
          confirmationCode: code,
          folio: [
            { id: 'f-room', description: `${nights} Night(s) — ${selectedRoom.name}`, amountCents: nightlyCents * nights, date: checkIn, category: 'room' },
            ...(extrasCents > 0 ? [{ id: 'f-ext', description: `Stay Extras (${selectedExtras.join(', ')})`, amountCents: extrasCents, date: checkIn, category: 'spa' as const }] : []),
            ...(discountCents > 0 && appliedCode
              ? [
                  {
                    id: `FOL-PROMO-${appliedCode.replace(/[^A-Z0-9_-]/g, '')}`,
                    description: appliedCode.startsWith('MV-GIFT-')
                      ? `Gift Voucher Redemption (${appliedCode})`
                      : `Privilege Credit (${appliedCode})`,
                    amountCents: -discountCents,
                    date: checkIn,
                    category: 'payment' as const,
                  },
                ]
              : []),
            { id: 'f-tax', description: `City & Hospitality VAT (${vatRatePercent}%)`, amountCents: taxesCents, date: checkIn, category: 'tax' },
          ],
          createdAt: new Date().toISOString(),
        };
        created = await provider.bookings.create(payload);
      }

      await provider.payments.create({
        referenceId: created.id,
        provider: 'stripe',
        type: 'pre_auth',
        amountCents: created.totalCents ?? totalCents,
        currency,
        status: 'pre_authorized',
        threeDsVerified: true,
        vatCents: created.taxesCents ?? taxesCents,
        createdAt: new Date().toISOString(),
      });
      setAvailabilityVersion((v) => v + 1);
      invalidateDomains('bookings', 'payments');
      setConfirmedBooking(created);
      pushToast({ title: `Suite Reserved (${created.confirmationCode || code})`, description: selectedRoom.name, tone: 'success' });
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Unable to confirm suite booking';
      setBookingError(msg);
      pushToast({
        title: 'Reservation Error',
        description: msg,
        tone: 'error',
      });
    } finally {
      setSubmitting(false);
    }
  };

  const handleLookup = (e: React.FormEvent) => {
    e.preventDefault();
    const match = bookings.find(
      (b) =>
        b.confirmationCode.toLowerCase() === lookupCode.trim().toLowerCase() ||
        b.id.toLowerCase() === lookupCode.trim().toLowerCase()
    );
    setLookupResult(match || null);
    if (!match) {
      pushToast({ title: 'Booking not found', description: 'Try MV-PAR-5011 or MV-PAR-5012.', tone: 'warning' });
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 space-y-10">
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 border-b border-stone-200 dark:border-stone-800 pb-6">
        <div className="space-y-2">
          <p className="text-xs text-stone-500 dark:text-stone-400">
            {activeBranch.name} · Check-in {activeBranch.hours.checkIn} · Check-out {activeBranch.hours.checkOut}
          </p>
          <h1 className="font-display text-4xl font-semibold">Rooms, Suites & Best-Rate Booking</h1>
          <p className="text-sm text-stone-600 dark:text-stone-400 max-w-2xl">
            Compare rate plans, inspect 360° panoramic tours and architectural floor plans, and unlock Loyalty Connoisseur perks.
          </p>
        </div>

        {/* Manage Booking Lookup */}
        <form onSubmit={handleLookup} className="flex items-center gap-2">
          <input
            type="text"
            value={lookupCode}
            onChange={(e) => setLookupCode(e.target.value)}
            placeholder="Manage booking (e.g. MV-PAR-5011)"
            aria-label="Booking confirmation code"
            className="w-60 rounded-lg border border-stone-300 dark:border-stone-700 bg-white dark:bg-stone-900 px-3 py-2 text-xs font-mono"
          />
          <button
            type="submit"
            className="rounded-lg border border-stone-300 dark:border-stone-700 px-3.5 py-2 text-xs font-medium hover:bg-stone-100 dark:hover:bg-stone-800"
          >
            Lookup
          </button>
        </form>
      </div>

      {lookupResult && (
        <div className="rounded-xl bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-800 p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1 text-xs">
            <p className="font-semibold text-sm">
              {lookupResult.confirmationCode} · {lookupResult.roomName}
            </p>
            <p className="text-stone-500">
              {lookupResult.guestName} · {lookupResult.checkIn} → {lookupResult.checkOut} · Status:{' '}
              <strong className="uppercase">{lookupResult.status}</strong>
            </p>
          </div>
          <div className="flex items-center gap-3">
            <span className="font-mono tabular-nums font-semibold text-sm">{money(lookupResult.totalCents)}</span>
            <button
              type="button"
              onClick={async () => {
                try {
                  if (adapterId === 'firebase') {
                    const token = await getIdToken();
                    if (!token || !user.emailVerified) {
                      throw new Error('Verified sign-in required to update priority requests.');
                    }
                    const res = await fetch(`/api/bookings/${encodeURIComponent(lookupResult.id)}`, {
                      method: 'PATCH',
                      headers: {
                        'Content-Type': 'application/json',
                        Authorization: `Bearer ${token}`,
                      },
                      body: JSON.stringify({ earlyCheckIn: true, lateCheckOut: true }),
                    });
                    if (!res.ok) {
                      const errData = (await res.json()) as { error?: string };
                      throw new Error(errData.error || 'Unable to update priority request');
                    }
                  } else {
                    await provider.bookings.update(lookupResult.id, { earlyCheckIn: true, lateCheckOut: true });
                  }
                  invalidateDomains('bookings');
                  pushToast({ title: 'Priority Request Saved', description: 'Early check-in & late check-out requested.', tone: 'success' });
                } catch (err) {
                  pushToast({
                    title: 'Request Update Failed',
                    description: err instanceof Error ? err.message : 'Unable to update booking.',
                    tone: 'error',
                  });
                }
              }}
              className="rounded-lg bg-[var(--mv-accent)] text-white px-3 py-1.5 text-xs font-medium"
            >
              Request Early/Late Access
            </button>
          </div>
        </div>
      )}

      {/* Search & Filter Strip */}
      <div className="rounded-xl bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-800 p-4 grid grid-cols-1 md:grid-cols-4 gap-4 items-end">
        <div>
          <label htmlFor="rm-checkin" className="block text-xs font-medium text-stone-500 mb-1">Check-In</label>
          <input
            id="rm-checkin"
            type="date"
            value={checkIn}
            onChange={(e) => setCheckIn(e.target.value)}
            className="w-full rounded-lg border border-stone-300 dark:border-stone-700 bg-transparent px-3 py-2 text-xs font-mono"
          />
        </div>
        <div>
          <label htmlFor="rm-checkout" className="block text-xs font-medium text-stone-500 mb-1">Check-Out</label>
          <input
            id="rm-checkout"
            type="date"
            value={checkOut}
            onChange={(e) => setCheckOut(e.target.value)}
            className="w-full rounded-lg border border-stone-300 dark:border-stone-700 bg-transparent px-3 py-2 text-xs font-mono"
          />
        </div>
        <div>
          <label htmlFor="rm-guests" className="block text-xs font-medium text-stone-500 mb-1">Guests</label>
          <select
            id="rm-guests"
            value={guestsCount}
            onChange={(e) => setGuestsCount(Number(e.target.value))}
            className="w-full rounded-lg border border-stone-300 dark:border-stone-700 bg-white dark:bg-stone-900 px-3 py-2 text-xs"
          >
            {[1, 2, 3, 4].map((n) => (
              <option key={n} value={n}>{n} Guest(s)</option>
            ))}
          </select>
        </div>
        <div>
          <label htmlFor="rm-category" className="block text-xs font-medium text-stone-500 mb-1">Suite Category</label>
          <select
            id="rm-category"
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            className="w-full rounded-lg border border-stone-300 dark:border-stone-700 bg-white dark:bg-stone-900 px-3 py-2 text-xs"
          >
            <option value="All">All Categories</option>
            <option value="Deluxe">Deluxe</option>
            <option value="Junior Suite">Junior Suite</option>
            <option value="Penthouse">Penthouse</option>
          </select>
        </div>
      </div>

      {(checkingAvailability || availabilityWarning) && (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-stone-200 dark:border-stone-800 bg-white dark:bg-stone-900 px-4 py-2.5 text-xs text-stone-600 dark:text-stone-400">
          <span>
            {checkingAvailability
              ? 'Verifying live suite availability across all guests...'
              : availabilityWarning}
          </span>
          <button
            type="button"
            onClick={() => setAvailabilityVersion((v) => v + 1)}
            className="text-[var(--mv-accent)] font-medium hover:underline"
          >
            Refresh Availability
          </button>
        </div>
      )}

      {/* Room Comparison Strip */}
      {compareRooms.length > 0 && (
        <div className="rounded-xl bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-800 p-4 space-y-3">
          <div className="flex items-center justify-between text-xs">
            <span className="font-semibold flex items-center gap-1.5">
              <Scale className="w-3.5 h-3.5" aria-hidden="true" />
              Suite Comparison ({compareRooms.length}/3)
            </span>
            <button type="button" onClick={() => compareRooms.forEach((r) => toggleCompareRoom(r))} className="text-stone-500 hover:underline">
              Clear
            </button>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
            {compareRooms.map((r) => (
              <div key={r.id} className="border border-stone-200 dark:border-stone-800 rounded-lg p-3 space-y-1">
                <p className="font-semibold">{r.name}</p>
                <p className="font-mono tabular-nums text-stone-500">{money(r.baseRateCents)}/night · {r.sizeSqm} m²</p>
                <p className="text-stone-500">{r.bedType} · {r.viewType}</p>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Room Grid */}
      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {[1, 2, 3].map((n) => (
            <div key={n} className="h-80 rounded-xl bg-stone-200/70 dark:bg-stone-800/60 animate-pulse" />
          ))}
        </div>
      ) : rooms.length === 0 ? (
        <div className="rounded-xl border border-stone-200 dark:border-stone-800 p-10 text-center space-y-3">
          <p className="text-sm font-medium text-stone-700 dark:text-stone-300">
            No suites published for {activeBranch.name} yet.
          </p>
          <p className="text-xs text-stone-500 max-w-md mx-auto">
            Preview 360° panoramic suite tours and floor plans in the Read-Only Showcase, or publish suites in the Operations Console.
          </p>
          <div className="flex flex-wrap items-center justify-center gap-3 pt-1">
            <Link
              href="/demo"
              className="rounded-lg bg-[var(--mv-accent)] text-white px-4 py-2 text-xs font-medium hover:opacity-90"
            >
              Preview Seeded Showcase
            </Link>
            <Link
              href="/admin"
              className="rounded-lg border border-stone-300 dark:border-stone-700 px-4 py-2 text-xs font-medium hover:bg-stone-100 dark:hover:bg-stone-800"
            >
              Operations Console
            </Link>
          </div>
        </div>
      ) : filteredRooms.length === 0 ? (
        <div className="rounded-xl border border-stone-200 dark:border-stone-800 p-12 text-center space-y-3">
          <p className="text-sm text-stone-500">No suites match the selected category or occupancy filter.</p>
          <button
            type="button"
            onClick={() => {
              setCategoryFilter('All');
              setGuestsCount(2);
            }}
            className="rounded-lg bg-[var(--mv-accent)] text-white px-4 py-2 text-xs font-medium"
          >
            Reset Filters
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredRooms.map((room, idx) => {
            const unavailable =
              serverUnavailableRoomIds.includes(room.id) ||
              hasBookingOverlap(room.id, checkIn, checkOut, bookings);
            const compared = compareRooms.some((c) => c.id === room.id);
            return (
              <article
                key={room.id}
                className="rounded-xl bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-800 overflow-hidden flex flex-col"
              >
                <div className="relative aspect-[16/10] bg-stone-100 dark:bg-stone-800">
                  <Image
                    src={room.image}
                    alt={room.name}
                    fill
                    priority={idx === 0}
                    referrerPolicy="no-referrer"
                    className="object-cover"
                    sizes="(max-width: 768px) 100vw, 33vw"
                  />
                  <button
                    type="button"
                    onClick={() => toggleCompareRoom(room)}
                    aria-label={`Compare ${room.name}`}
                    className={`absolute top-3 end-3 p-2 rounded-full bg-white/90 dark:bg-stone-900/90 border border-stone-200 dark:border-stone-700 ${
                      compared ? 'text-[var(--mv-accent)]' : 'text-stone-600'
                    }`}
                  >
                    <Scale className="w-3.5 h-3.5" />
                  </button>
                </div>

                <div className="p-5 flex-1 flex flex-col justify-between space-y-4">
                  <div className="space-y-2">
                    <div className="flex items-center gap-2 text-xs text-stone-500">
                      <span>{room.category}</span>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono tabular-nums">{room.sizeSqm} m²</span>
                      <span aria-hidden="true">·</span>
                      <span>{room.bestRateGuaranteed ? 'Best Direct Rate' : 'Standard'}</span>
                    </div>
                    <h2 className="font-display text-2xl font-semibold">{room.name}</h2>
                    <p className="text-xs text-stone-600 dark:text-stone-400 leading-relaxed">{room.description}</p>
                    <p className="text-[11px] text-stone-500 pt-1">
                      {room.amenities.slice(0, 4).join(' · ')}
                    </p>
                  </div>

                  <div className="flex items-center justify-between pt-3 border-t border-stone-100 dark:border-stone-800">
                    <div>
                      <span className="font-mono tabular-nums text-lg font-semibold">
                        {money(room.baseRateCents)}
                      </span>
                      <span className="text-xs text-stone-500"> / night</span>
                      {unavailable && (
                        <p className="text-[11px] text-amber-700 dark:text-amber-400">Sold out for selected dates</p>
                      )}
                    </div>
                    <button
                      type="button"
                      onClick={() => openRoomModal(room)}
                      className="rounded-lg bg-[var(--mv-accent)] text-white px-4 py-2 text-xs font-medium hover:opacity-90"
                    >
                      Inspect & Book
                    </button>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* Room Detail, 360 Tour, Floor Plan & Booking Modal */}
      {selectedRoom && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4" role="dialog" aria-modal="true" aria-label={selectedRoom.name}>
          <div className="w-full max-w-5xl max-h-[92vh] overflow-y-auto rounded-xl bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-800 shadow-2xl">
            <div className="flex items-center justify-between px-6 py-4 border-b border-stone-200 dark:border-stone-800 sticky top-0 bg-white dark:bg-stone-900 z-10">
              <div>
                <p className="text-xs text-stone-500">Room {selectedRoom.roomNumber} · {selectedRoom.viewType}</p>
                <h2 className="font-display text-2xl font-semibold">{selectedRoom.name}</h2>
              </div>
              <button type="button" onClick={() => setSelectedRoom(null)} aria-label="Close suite modal" className="p-2">
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-6 grid grid-cols-1 lg:grid-cols-12 gap-6">
              {/* Left Column: Media / 360 / Floorplan / Rate Plans */}
              <div className="lg:col-span-7 space-y-5">
                <div className="flex items-center gap-2 text-xs">
                  <button
                    type="button"
                    onClick={() => setDetailTab('gallery')}
                    className={`px-3 py-1.5 rounded-md font-medium ${detailTab === 'gallery' ? 'bg-[var(--mv-accent)] text-white' : 'bg-stone-100 dark:bg-stone-800'}`}
                  >
                    <span className="inline-flex items-center gap-1.5"><Expand className="w-3.5 h-3.5" />Gallery</span>
                  </button>
                  {featureFlags.enable360Tour && (
                    <button
                      type="button"
                      onClick={() => setDetailTab('tour360')}
                      className={`px-3 py-1.5 rounded-md font-medium ${detailTab === 'tour360' ? 'bg-[var(--mv-accent)] text-white' : 'bg-stone-100 dark:bg-stone-800'}`}
                    >
                      <span className="inline-flex items-center gap-1.5"><Compass className="w-3.5 h-3.5" />360° Virtual Tour</span>
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => setDetailTab('floorplan')}
                    className={`px-3 py-1.5 rounded-md font-medium ${detailTab === 'floorplan' ? 'bg-[var(--mv-accent)] text-white' : 'bg-stone-100 dark:bg-stone-800'}`}
                  >
                    <span className="inline-flex items-center gap-1.5"><Layers className="w-3.5 h-3.5" />Floor Plan</span>
                  </button>
                </div>

                {detailTab === 'gallery' && (
                  <div className="relative h-72 rounded-xl overflow-hidden bg-stone-100">
                    <Image
                      src={selectedRoom.image}
                      alt={selectedRoom.name}
                      fill
                      referrerPolicy="no-referrer"
                      className="object-cover"
                      sizes="600px"
                    />
                  </div>
                )}

                {detailTab === 'tour360' && (
                  <div className="space-y-3">
                    <div className="relative h-72 rounded-xl overflow-hidden border border-stone-200 dark:border-stone-800">
                      <Image
                        src={selectedRoom.image}
                        alt={`${selectedRoom.name} 360 panoramic view`}
                        fill
                        referrerPolicy="no-referrer"
                        className="object-cover transition-all duration-150"
                        style={{ objectPosition: `${tourPanPct}% 50%` }}
                        sizes="700px"
                      />
                      <div className="absolute bottom-3 start-3 rounded bg-black/65 text-white px-2.5 py-1 text-[11px] font-mono">
                        360° Horizon Pan · {Math.round(tourPanPct * 3.6)}° Azimuth
                      </div>
                    </div>
                    <input
                      type="range"
                      min={0}
                      max={100}
                      value={tourPanPct}
                      onChange={(e) => setTourPanPct(Number(e.target.value))}
                      aria-label="Pan 360 degree suite view"
                      className="w-full accent-[var(--mv-accent)]"
                    />
                  </div>
                )}

                {detailTab === 'floorplan' && (
                  <div className="h-72 rounded-xl border border-stone-200 dark:border-stone-800 bg-stone-50 dark:bg-stone-950 p-4 flex items-center justify-center">
                    <svg viewBox="0 0 220 120" className="w-full h-full" role="img" aria-label="Suite architectural floor plan">
                      <rect x="10" y="10" width="200" height="100" fill="none" stroke="currentColor" strokeWidth="1.5" />
                      <line x1="120" y1="10" x2="120" y2="110" stroke="currentColor" strokeWidth="1" strokeDasharray="3 2" />
                      <line x1="120" y1="62" x2="210" y2="62" stroke="currentColor" strokeWidth="1" />
                      <text x="65" y="58" textAnchor="middle" fontSize="8" fill="currentColor">SLEEP SANCTUARY & SALON</text>
                      <text x="65" y="70" textAnchor="middle" fontSize="6" fill="currentColor" opacity="0.6">{selectedRoom.bedType}</text>
                      <text x="165" y="38" textAnchor="middle" fontSize="7" fill="currentColor">TRAVERTINE BATH</text>
                      <text x="165" y="88" textAnchor="middle" fontSize="7" fill="currentColor">PRIVATE TERRACE</text>
                    </svg>
                  </div>
                )}

                {/* Rate Plans */}
                <div className="space-y-2">
                  <p className="text-xs font-semibold">Compare Rate Plans</p>
                  {selectedRoom.ratePlans.map((plan) => (
                    <label
                      key={plan.id}
                      className={`flex items-start justify-between gap-3 rounded-lg border p-3 text-xs cursor-pointer ${
                        selectedRatePlanId === plan.id
                          ? 'border-[var(--mv-accent)] bg-stone-50 dark:bg-stone-800/60'
                          : 'border-stone-200 dark:border-stone-800'
                      }`}
                    >
                      <span className="flex items-start gap-2">
                        <input
                          type="radio"
                          name="rate-plan"
                          checked={selectedRatePlanId === plan.id}
                          onChange={() => setSelectedRatePlanId(plan.id)}
                          className="mt-0.5"
                        />
                        <span>
                          <strong className="block">{plan.name}</strong>
                          <span className="text-stone-500">
                            {plan.breakfastIncluded ? 'Daily Breakfast Included · ' : 'Room Only · '}
                            {plan.refundable ? 'Free Cancellation' : 'Non-Refundable'}
                          </span>
                        </span>
                      </span>
                      <span className="font-mono tabular-nums font-semibold">
                        {money(Math.round(selectedRoom.baseRateCents * plan.priceMultiplier))}/nt
                      </span>
                    </label>
                  ))}
                </div>

                {/* Cancellation Policy Accordion */}
                <div className="border border-stone-200 dark:border-stone-800 rounded-lg">
                  <button
                    type="button"
                    onClick={() => setPolicyOpen((o) => !o)}
                    aria-expanded={policyOpen}
                    className="w-full flex items-center justify-between px-4 py-2.5 text-xs font-medium"
                  >
                    <span>Cancellation & Occupancy Policy</span>
                    <span>{policyOpen ? '−' : '+'}</span>
                  </button>
                  {policyOpen && (
                    <div className="px-4 pb-3 text-xs text-stone-500 space-y-1">
                      <p>{activePlan?.cancellationPolicy}</p>
                      <p>Max Occupancy: {selectedRoom.maxGuests} guests. Cribs and rollaways available on request.</p>
                    </div>
                  )}
                </div>
              </div>

              {/* Right Column: Booking Summary & Form */}
              <div className="lg:col-span-5">
                {confirmedBooking ? (
                  <div className="rounded-xl border border-emerald-300 dark:border-emerald-900 bg-emerald-50/50 dark:bg-emerald-950/30 p-5 space-y-4">
                    <div className="flex items-center gap-2 text-emerald-700 dark:text-emerald-300 font-semibold">
                      <CheckCircle2 className="w-5 h-5" aria-hidden="true" />
                      <span>Suite Stay Confirmed</span>
                    </div>
                    <p className="text-xs font-mono">Confirmation: {confirmedBooking.confirmationCode}</p>
                    <p className="text-xs text-stone-600 dark:text-stone-300">
                      {confirmedBooking.checkIn} → {confirmedBooking.checkOut} · {confirmedBooking.guestsCount} guest(s)
                    </p>
                    <div className="border-t border-emerald-200 dark:border-emerald-900 pt-3 flex justify-between text-sm font-semibold">
                      <span>Total Pre-Authorized</span>
                      <span className="font-mono tabular-nums">{money(confirmedBooking.totalCents)}</span>
                    </div>
                  </div>
                ) : (
                  <form onSubmit={handleConfirmBooking} className="rounded-xl border border-stone-200 dark:border-stone-800 p-5 space-y-4">
                    {adapterId !== 'mock' && (user.id === 'guest' || !user.emailVerified) && (
                      <div className="rounded-lg border border-amber-300 dark:border-amber-800 bg-amber-50/70 dark:bg-amber-950/30 p-3 text-xs space-y-2">
                        <p className="font-medium text-amber-900 dark:text-amber-200">
                          {user.id === 'guest'
                            ? 'Verified sign-in required for live suite pre-authorization.'
                            : 'Verify your email in My Account before confirming a live booking.'}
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
                            Account Portal
                          </Link>
                        </div>
                      </div>
                    )}
                    {bookingError && (
                      <p role="alert" className="rounded-lg bg-red-50 dark:bg-red-950/30 text-red-700 dark:text-red-300 px-3 py-2 text-xs">
                        {bookingError}
                      </p>
                    )}
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-semibold">Booking Summary ({nights} nights)</span>
                      <span className="inline-flex items-center gap-1 text-[var(--mv-accent)]">
                        <ShieldCheck className="w-3.5 h-3.5" aria-hidden="true" />
                        Loyalty {user.role === 'loyalty_member' ? 'Connoisseur' : 'Eligible'}
                      </span>
                    </div>

                    <div className="space-y-1.5 text-xs">
                      <p className="font-medium">Add Stay Extras</p>
                      {STAY_EXTRAS.map((ex) => {
                        const checked = selectedExtras.includes(ex.label);
                        return (
                          <label key={ex.id} className="flex items-center justify-between cursor-pointer">
                            <span className="flex items-center gap-2">
                              <input
                                type="checkbox"
                                checked={checked}
                                onChange={() =>
                                  setSelectedExtras((prev) =>
                                    checked ? prev.filter((x) => x !== ex.label) : [...prev, ex.label]
                                  )
                                }
                              />
                              {ex.label}
                            </span>
                            <span className="font-mono tabular-nums">+{money(ex.priceCents)}</span>
                          </label>
                        );
                      })}
                    </div>

                    <div className="flex items-center gap-4 text-xs">
                      <label className="flex items-center gap-1.5 cursor-pointer">
                        <input type="checkbox" checked={earlyCheckIn} onChange={(e) => setEarlyCheckIn(e.target.checked)} />
                        Early Check-In (11:00)
                      </label>
                      <label className="flex items-center gap-1.5 cursor-pointer">
                        <input type="checkbox" checked={lateCheckOut} onChange={(e) => setLateCheckOut(e.target.checked)} />
                        Late Check-Out (15:00)
                      </label>
                    </div>

                    <div className="space-y-2">
                      <input
                        type="text"
                        required
                        value={guestName}
                        onChange={(e) => setGuestNameDraft(e.target.value)}
                        placeholder="Primary Guest Name"
                        aria-label="Primary Guest Name"
                        className="w-full rounded-lg border border-stone-300 dark:border-stone-700 bg-transparent px-3 py-2 text-xs"
                      />
                      <input
                        type="email"
                        required
                        value={guestEmail}
                        onChange={(e) => setGuestEmailDraft(e.target.value)}
                        placeholder="Confirmation Email"
                        aria-label="Confirmation Email"
                        className="w-full rounded-lg border border-stone-300 dark:border-stone-700 bg-transparent px-3 py-2 text-xs"
                      />
                      <textarea
                        rows={2}
                        value={specialRequests}
                        onChange={(e) => setSpecialRequests(e.target.value)}
                        placeholder="Pillow preferences, dietary notes, arrival flight..."
                        aria-label="Special Requests"
                        className="w-full rounded-lg border border-stone-300 dark:border-stone-700 bg-transparent px-3 py-2 text-xs"
                      />
                    </div>

                    <div className="space-y-2">
                      <div className="flex gap-2">
                        <input
                          type="text"
                          value={promoInput}
                          onChange={(e) => setPromoInput(e.target.value)}
                          placeholder={t('rooms.promoPlaceholder', 'Promo or MV-GIFT voucher code')}
                          aria-label={t('rooms.promoPlaceholder', 'Promo or MV-GIFT voucher code')}
                          className="flex-1 rounded-lg border border-stone-300 dark:border-stone-700 bg-transparent px-3 py-1.5 text-xs"
                        />
                        <button
                          type="button"
                          disabled={applyingCode}
                          onClick={() => void handleApplyPromo()}
                          className="rounded-lg border border-stone-300 dark:border-stone-700 px-3 py-1.5 text-xs font-medium hover:bg-stone-100 dark:hover:bg-stone-800 whitespace-nowrap disabled:opacity-50"
                        >
                          {applyingCode ? 'Checking...' : t('rooms.applyCode', 'Apply')}
                        </button>
                      </div>
                      {appliedCode && (
                        <div className="flex items-center justify-between text-xs rounded-md bg-emerald-50/70 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-900 px-3 py-1.5 text-emerald-800 dark:text-emerald-300">
                          <span>
                            {appliedVoucher ? 'Gift Voucher' : 'Privilege'}: <strong className="font-mono">{appliedCode}</strong>
                          </span>
                          <button
                            type="button"
                            onClick={() => {
                              setAppliedPromo(undefined);
                              setAppliedVoucher(null);
                            }}
                            className="underline hover:opacity-80"
                          >
                            Remove
                          </button>
                        </div>
                      )}
                    </div>

                    <div className="border-t border-stone-200 dark:border-stone-800 pt-3 space-y-1 text-xs">
                      <div className="flex justify-between text-stone-500">
                        <span>Room + Extras</span>
                        <span className="font-mono tabular-nums">{money(subtotalCents)}</span>
                      </div>
                      {discountCents > 0 && (
                        <div className="flex justify-between text-emerald-700 dark:text-emerald-400">
                          <span>{appliedVoucher ? `Gift Voucher (${appliedVoucher.code})` : `Privilege (${appliedPromo?.code})`}</span>
                          <span className="font-mono tabular-nums">-{money(discountCents)}</span>
                        </div>
                      )}
                      <div className="flex justify-between text-stone-500" title="Includes municipal hospitality levy and 10% VAT">
                        <span className="inline-flex items-center gap-1">
                          Taxes & City Fees <Info className="w-3 h-3" aria-hidden="true" />
                        </span>
                        <span className="font-mono tabular-nums">{money(taxesCents)}</span>
                      </div>
                      <div className="flex justify-between font-semibold text-sm pt-1">
                        <span>Total Stay</span>
                        <span className="font-mono tabular-nums">{money(totalCents)}</span>
                      </div>
                    </div>

                    <button
                      type="submit"
                      disabled={submitting}
                      className="w-full py-2.5 px-4 rounded-lg bg-[var(--mv-accent)] text-white text-sm font-medium hover:opacity-90 flex items-center justify-center gap-2 disabled:opacity-50"
                    >
                      <Sparkles className="w-4 h-4" aria-hidden="true" />
                      {submitting ? 'Authorizing Stay...' : 'Confirm Suite Booking'}
                    </button>
                  </form>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
