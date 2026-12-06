/*
 * Copyright (c) [YEAR] [OWNER_LEGAL_NAME]. All rights reserved.
 * Licensed under the Proprietary Commercial License (SEE LICENSE IN LICENSE).
 */
import type { Offer, RoomBooking } from '../api/contracts/schemas';

export const STAY_EXTRAS = [
  { id: 'ex-chauffeur', label: 'Private Airport Chauffeur Transfer', priceCents: 14000 },
  { id: 'ex-spa', label: 'Couples Travertine Thermal Ritual', priceCents: 22000 },
  { id: 'ex-welcome', label: 'Vintage Blanc de Blancs Welcome', priceCents: 11000 },
] as const;

export function calculateStayExtrasCents(extras: string[]): number {
  const seen = new Set<string>();
  let total = 0;
  for (const raw of extras) {
    const key = raw.trim().toLowerCase();
    const match = STAY_EXTRAS.find(
      (ex) => ex.id.toLowerCase() === key || ex.label.toLowerCase() === key
    );
    if (match && !seen.has(match.id)) {
      seen.add(match.id);
      total += match.priceCents;
    }
  }
  return total;
}

export const BUNDLE_EXPERIENCES = [
  { id: 'bundle-suite-stay', name: 'Suite Stay', priceCents: 68000 },
  { id: 'bundle-tasting-menu', name: 'Tasting Menu', priceCents: 16500 },
  { id: 'bundle-thermal-spa', name: 'Thermal Spa Circuit', priceCents: 18500 },
  { id: 'bundle-airport-chauffeur', name: 'Airport Chauffeur', priceCents: 14000 },
] as const;

export interface BundleQuoteBreakdown {
  items: string[];
  subtotalCents: number;
  discountPercent: number;
  totalCents: number;
}

export function calculateBundleQuoteTotals(selectedNames: string[]): BundleQuoteBreakdown {
  const seen = new Set<string>();
  const canonicalItems: string[] = [];
  let subtotalCents = 0;

  for (const raw of selectedNames) {
    const key = raw.trim().toLowerCase();
    const match = BUNDLE_EXPERIENCES.find(
      (exp) => exp.id.toLowerCase() === key || exp.name.toLowerCase() === key
    );
    if (match && !seen.has(match.id)) {
      seen.add(match.id);
      canonicalItems.push(match.name);
      subtotalCents += match.priceCents;
    }
  }

  const discountPercent = canonicalItems.length >= 2 ? 15 : 0;
  const totalCents = Math.round(subtotalCents * (1 - discountPercent / 100));
  return {
    items: canonicalItems,
    subtotalCents,
    discountPercent,
    totalCents,
  };
}

export function enumerateStayNights(checkIn: string, checkOut: string, maxNights = 60): string[] {
  const start = new Date(`${checkIn}T00:00:00Z`);
  const end = new Date(`${checkOut}T00:00:00Z`);
  if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime()) || end <= start) {
    return [];
  }
  const nights: string[] = [];
  const cursor = new Date(start);
  while (cursor < end && nights.length < maxNights) {
    nights.push(cursor.toISOString().slice(0, 10));
    cursor.setUTCDate(cursor.getUTCDate() + 1);
  }
  return nights;
}

export function generateRecordId(prefix: string): string {
  const cleanPrefix = prefix.replace(/[^a-zA-Z0-9_-]/g, '').toUpperCase() || 'REC';
  if (typeof globalThis.crypto !== 'undefined' && typeof globalThis.crypto.randomUUID === 'function') {
    return `${cleanPrefix}-${Date.now().toString(36).toUpperCase()}-${globalThis.crypto.randomUUID().slice(0, 6).toUpperCase()}`;
  }
  return `${cleanPrefix}-${Date.now().toString(36).toUpperCase()}-${Math.random().toString(36).slice(2, 8).toUpperCase()}`;
}

export function calculateNights(checkIn: string, checkOut: string): number {
  const start = new Date(checkIn);
  const end = new Date(checkOut);
  if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime())) return 1;
  const diffDays = Math.round((end.getTime() - start.getTime()) / (1000 * 60 * 60 * 24));
  return Math.max(1, diffDays);
}

export function hasBookingOverlap(
  roomId: string,
  checkIn: string,
  checkOut: string,
  existingBookings: RoomBooking[],
  excludeBookingId?: string
): boolean {
  const reqStart = new Date(checkIn).getTime();
  const reqEnd = new Date(checkOut).getTime();
  if (Number.isNaN(reqStart) || Number.isNaN(reqEnd) || reqEnd <= reqStart) return true;

  return existingBookings.some((b) => {
    if (b.id === excludeBookingId) return false;
    if (b.roomId !== roomId || b.status === 'cancelled' || b.status === 'checked_out') return false;
    const bStart = new Date(b.checkIn).getTime();
    const bEnd = new Date(b.checkOut).getTime();
    return reqStart < bEnd && reqEnd > bStart;
  });
}

const VALID_STAFF_ORDER_TRANSITIONS: Record<string, readonly string[]> = {
  received: ['preparing', 'ready', 'dispatched', 'completed', 'cancelled'],
  preparing: ['ready', 'dispatched', 'completed', 'cancelled'],
  ready: ['dispatched', 'completed', 'cancelled'],
  dispatched: ['completed', 'cancelled'],
  completed: [],
  cancelled: [],
};

export function canGuestCancelOrder(status: string): boolean {
  return status === 'received' || status === 'preparing' || status === 'ready';
}

export function isValidOrderStatusTransition(
  currentStatus: string,
  nextStatus: string,
  isStaff: boolean
): boolean {
  if (currentStatus === nextStatus) return true;
  if (!isStaff) {
    return nextStatus === 'cancelled' && canGuestCancelOrder(currentStatus);
  }
  const allowed = VALID_STAFF_ORDER_TRANSITIONS[currentStatus];
  return Array.isArray(allowed) ? allowed.includes(nextStatus) : false;
}

const VALID_STAFF_BOOKING_TRANSITIONS: Record<string, readonly string[]> = {
  confirmed: ['checked_in', 'checked_out', 'cancelled'],
  checked_in: ['checked_out', 'cancelled'],
  checked_out: [],
  cancelled: [],
};

export function isValidBookingStatusTransition(
  currentStatus: string,
  nextStatus: string,
  isStaff: boolean
): boolean {
  if (currentStatus === nextStatus) {
    return currentStatus !== 'cancelled' && currentStatus !== 'checked_out';
  }
  if (!isStaff) {
    return currentStatus === 'confirmed' && nextStatus === 'cancelled';
  }
  const allowed = VALID_STAFF_BOOKING_TRANSITIONS[currentStatus];
  return Array.isArray(allowed) ? allowed.includes(nextStatus) : false;
}

const VALID_STAFF_RESERVATION_TRANSITIONS: Record<string, readonly string[]> = {
  waitlist: ['confirmed', 'seated', 'cancelled'],
  confirmed: ['seated', 'completed', 'cancelled'],
  seated: ['completed', 'cancelled'],
  completed: [],
  cancelled: [],
};

export function isValidReservationStatusTransition(
  currentStatus: string,
  nextStatus: string,
  isStaff: boolean
): boolean {
  if (currentStatus === nextStatus) {
    return currentStatus !== 'cancelled' && currentStatus !== 'completed';
  }
  if (!isStaff) {
    return (currentStatus === 'confirmed' || currentStatus === 'waitlist') && nextStatus === 'cancelled';
  }
  const allowed = VALID_STAFF_RESERVATION_TRANSITIONS[currentStatus];
  return Array.isArray(allowed) ? allowed.includes(nextStatus) : false;
}

export interface AvailabilitySlotLite {
  branchId?: string;
  resourceId: string;
  startDate: string;
  status: string;
}

export function findUnavailableRoomIdsForRange(
  slots: AvailabilitySlotLite[],
  branchId: string,
  checkIn: string,
  checkOut: string
): string[] {
  const nights = enumerateStayNights(checkIn, checkOut);
  if (nights.length === 0) return [];
  const nightSet = new Set(nights);
  const unavailable = new Set<string>();
  for (const slot of slots) {
    if (slot.status !== 'held') continue;
    if (branchId && branchId !== 'all' && slot.branchId && slot.branchId !== branchId) continue;
    if (nightSet.has(slot.startDate) && slot.resourceId) {
      unavailable.add(slot.resourceId);
    }
  }
  return Array.from(unavailable);
}

export function evaluateOfferDiscount(
  offer: Offer | undefined,
  subtotalCents: number,
  now = new Date()
): number {
  if (!offer || !offer.active) return 0;
  if (new Date(offer.validUntil) < now) return 0;
  if (subtotalCents < offer.minSpendCents) return 0;
  if (offer.discountType === 'percent') {
    return Math.round((subtotalCents * offer.discountValue) / 100);
  }
  return Math.min(subtotalCents, offer.discountValue);
}

export function validatePromoOffer(
  offer: Offer | undefined,
  subtotalCents: number,
  now = new Date()
): { valid: boolean; reason?: 'NOT_FOUND' | 'INACTIVE' | 'EXPIRED' | 'MIN_SPEND_NOT_MET'; discountCents: number } {
  if (!offer) return { valid: false, reason: 'NOT_FOUND', discountCents: 0 };
  if (!offer.active) return { valid: false, reason: 'INACTIVE', discountCents: 0 };
  if (new Date(offer.validUntil) < now) return { valid: false, reason: 'EXPIRED', discountCents: 0 };
  if (subtotalCents < offer.minSpendCents) {
    return { valid: false, reason: 'MIN_SPEND_NOT_MET', discountCents: 0 };
  }
  return {
    valid: true,
    discountCents: evaluateOfferDiscount(offer, subtotalCents, now),
  };
}

export function escapeIcsText(value: string): string {
  return value
    .replace(/\\/g, '\\\\')
    .replace(/\r\n|\r|\n/g, '\\n')
    .replace(/;/g, '\\;')
    .replace(/,/g, '\\,');
}

export function buildReservationIcs(params: {
  id: string;
  title: string;
  location: string;
  date: string;
  timeSlot: string;
  description: string;
}): string {
  const safeId = params.id.replace(/[^a-zA-Z0-9_-]/g, '') || 'MV-EVENT';
  const cleanDate = params.date.replace(/-/g, '').slice(0, 8);
  const cleanTime = params.timeSlot.replace(/[^0-9]/g, '').padEnd(4, '0').slice(0, 4);
  const start = `${cleanDate}T${cleanTime}00`;
  const endHour = String((Number(cleanTime.slice(0, 2)) + 2) % 24).padStart(2, '0');
  const end = `${cleanDate}T${endHour}${cleanTime.slice(2, 4)}00`;

  return [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Maison Valmont//Hospitality Platform//EN',
    'BEGIN:VEVENT',
    `UID:${safeId}@maisonvalmont.example`,
    `DTSTART:${start}`,
    `DTEND:${end}`,
    `SUMMARY:${escapeIcsText(params.title)}`,
    `LOCATION:${escapeIcsText(params.location)}`,
    `DESCRIPTION:${escapeIcsText(params.description)}`,
    'END:VEVENT',
    'END:VCALENDAR',
  ].join('\r\n');
}

export interface GiftVoucherValidationResult {
  valid: boolean;
  reason?: 'NOT_FOUND' | 'ALREADY_REDEEMED' | 'EMPTY_BALANCE';
  creditCents: number;
  voucherCode?: string;
}

export function validateGiftVoucherForCheckout(
  voucher: { code: string; amountCents: number; status: 'issued' | 'redeemed' } | undefined,
  redeemedCodesInOrders: ReadonlySet<string>,
  subtotalCents: number
): GiftVoucherValidationResult {
  if (!voucher) {
    return { valid: false, reason: 'NOT_FOUND', creditCents: 0 };
  }
  const normalizedCode = voucher.code.trim().toUpperCase();
  if (voucher.status === 'redeemed' || redeemedCodesInOrders.has(normalizedCode)) {
    return { valid: false, reason: 'ALREADY_REDEEMED', creditCents: 0, voucherCode: normalizedCode };
  }
  if (voucher.amountCents <= 0) {
    return { valid: false, reason: 'EMPTY_BALANCE', creditCents: 0, voucherCode: normalizedCode };
  }
  return {
    valid: true,
    creditCents: Math.min(Math.max(0, subtotalCents), voucher.amountCents),
    voucherCode: normalizedCode,
  };
}

export function buildStayIcs(params: {
  id: string;
  confirmationCode: string;
  roomName: string;
  branchName: string;
  location: string;
  checkIn: string;
  checkOut: string;
  guestsCount: number;
}): string {
  const safeId = params.id.replace(/[^a-zA-Z0-9_-]/g, '') || 'MV-STAY';
  const cleanIn = params.checkIn.replace(/-/g, '').slice(0, 8);
  const cleanOut = params.checkOut.replace(/-/g, '').slice(0, 8);
  return [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Maison Valmont//Hospitality Platform//EN',
    'BEGIN:VEVENT',
    `UID:${safeId}@maisonvalmont.example`,
    `DTSTART:${cleanIn}T150000`,
    `DTEND:${cleanOut}T120000`,
    `SUMMARY:${escapeIcsText(`Maison Valmont ${params.branchName} — ${params.roomName}`)}`,
    `LOCATION:${escapeIcsText(params.location)}`,
    `DESCRIPTION:${escapeIcsText(`Suite Stay Confirmation ${params.confirmationCode} for ${params.guestsCount} guest(s). Check-in 15:00, check-out 12:00.`)}`,
    'END:VEVENT',
    'END:VCALENDAR',
  ].join('\r\n');
}

export function buildInvoiceNumber(recordId: string, dateIso?: string): string {
  const cleanDate = (dateIso || '').slice(0, 10).replace(/-/g, '');
  const yearMonth = /^\d{8}$/.test(cleanDate) ? cleanDate.slice(0, 6) : '202612';
  const suffix = recordId.replace(/[^a-zA-Z0-9]/g, '').slice(-6).toUpperCase() || '000001';
  return `MV-INV-${yearMonth}-${suffix}`;
}

// Deterministic 21x21 QR-style matrix for menu sharing without external dependencies
export function generateDeterministicQrMatrix(payload: string): boolean[][] {
  const size = 21;
  const grid: boolean[][] = Array.from({ length: size }, () => Array(size).fill(false));

  const drawFinder = (ox: number, oy: number) => {
    for (let y = 0; y < 7; y++) {
      for (let x = 0; x < 7; x++) {
        const border = x === 0 || x === 6 || y === 0 || y === 6;
        const center = x >= 2 && x <= 4 && y >= 2 && y <= 4;
        grid[oy + y][ox + x] = border || center;
      }
    }
  };

  drawFinder(0, 0);
  drawFinder(size - 7, 0);
  drawFinder(0, size - 7);

  let hash = 2166136261;
  for (let i = 0; i < payload.length; i++) {
    hash ^= payload.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }

  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const inFinder =
        (x < 8 && y < 8) || (x >= size - 8 && y < 8) || (x < 8 && y >= size - 8);
      if (inFinder) continue;
      hash ^= (x * 31 + y * 17) & 0xff;
      hash = Math.imul(hash, 16777619);
      grid[y][x] = (hash >>> 0) % 2 === 0;
    }
  }
  return grid;
}

export interface StayQuoteBreakdown {
  roomSubtotalCents: number;
  extrasCents: number;
  subtotalCents: number;
  discountCents: number;
  taxableCents: number;
  taxesCents: number;
  totalCents: number;
}

export function calculateStayQuoteTotals(params: {
  roomSubtotalCents: number;
  extrasCents: number;
  discountCents: number;
  vatRatePercent: number;
}): StayQuoteBreakdown {
  const roomSubtotalCents = Math.max(0, Math.round(params.roomSubtotalCents));
  const extrasCents = Math.max(0, Math.round(params.extrasCents));
  const subtotalCents = roomSubtotalCents + extrasCents;
  const discountCents = Math.min(subtotalCents, Math.max(0, Math.round(params.discountCents)));
  const taxableCents = Math.max(0, subtotalCents - discountCents);
  const taxesCents = Math.round((taxableCents * Math.max(0, params.vatRatePercent)) / 100);
  return {
    roomSubtotalCents,
    extrasCents,
    subtotalCents,
    discountCents,
    taxableCents,
    taxesCents,
    totalCents: taxableCents + taxesCents,
  };
}

export type FolioEntryCategory = 'room' | 'dining' | 'spa' | 'tax' | 'payment';

export interface FolioEntryInput {
  description: string;
  amountCents: number;
  category: FolioEntryCategory;
  date?: string;
}

export const MAX_FOLIO_ITEMS = 100;

export function applyFolioCharge(
  existingFolio: RoomBooking['folio'] | undefined,
  existingTotalCents: number,
  charge: FolioEntryInput
): {
  nextFolio: RoomBooking['folio'];
  nextTotalCents: number;
  addedEntry: RoomBooking['folio'][number];
} {
  const current = Array.isArray(existingFolio) ? existingFolio : [];
  if (current.length >= MAX_FOLIO_ITEMS) {
    throw new Error(`Folio line limit (${MAX_FOLIO_ITEMS}) reached for this booking.`);
  }
  const amountCents = Math.trunc(charge.amountCents);
  if (amountCents === 0) {
    throw new Error('Folio charge amount cannot be zero.');
  }
  const description = charge.description.trim().slice(0, 160);
  if (!description) {
    throw new Error('Folio charge description is required.');
  }
  const date =
    charge.date && /^\d{4}-\d{2}-\d{2}$/.test(charge.date)
      ? charge.date
      : new Date().toISOString().slice(0, 10);

  const addedEntry: RoomBooking['folio'][number] = {
    id: generateRecordId('FOL'),
    description,
    amountCents,
    date,
    category: charge.category,
  };
  return {
    nextFolio: [...current, addedEntry],
    nextTotalCents: Math.max(0, existingTotalCents + amountCents),
    addedEntry,
  };
}

const VOUCHER_CODE_PATTERN = /\b(MV-GIFT-[A-Z0-9-]+)\b/i;

export function extractRedeemedVoucherCodesFromBookings(
  bookings: ReadonlyArray<Pick<RoomBooking, 'status' | 'folio' | 'specialRequests'>>
): string[] {
  const codes = new Set<string>();
  for (const booking of bookings) {
    if (booking.status === 'cancelled') continue;
    for (const line of booking.folio ?? []) {
      if (line.id?.toUpperCase().startsWith('FOL-PROMO-')) {
        const suffix = line.id.slice('FOL-PROMO-'.length).trim().toUpperCase();
        if (suffix.startsWith('MV-GIFT-')) {
          codes.add(suffix);
        }
      }
      const descMatch = VOUCHER_CODE_PATTERN.exec(line.description || '');
      if (descMatch?.[1]) {
        codes.add(descMatch[1].toUpperCase());
      }
    }
    const reqMatch = VOUCHER_CODE_PATTERN.exec(booking.specialRequests || '');
    if (reqMatch?.[1]) {
      codes.add(reqMatch[1].toUpperCase());
    }
  }
  return Array.from(codes);
}

export function collectRedeemedVoucherCodes(
  orders: ReadonlyArray<{ status?: string; promoCode?: string | null }>,
  bookings: ReadonlyArray<Pick<RoomBooking, 'status' | 'folio' | 'specialRequests'>>
): Set<string> {
  const used = new Set<string>();
  for (const order of orders) {
    if (order.status !== 'cancelled' && order.promoCode) {
      used.add(order.promoCode.trim().toUpperCase());
    }
  }
  for (const code of extractRedeemedVoucherCodesFromBookings(bookings)) {
    used.add(code);
  }
  return used;
}

export type HospitalityLoyaltyTier = 'Explorer' | 'Connoisseur' | 'Ambassador';

export const LOYALTY_TIER_THRESHOLDS: ReadonlyArray<{
  tier: HospitalityLoyaltyTier;
  minPoints: number;
  perks: readonly string[];
}> = [
  {
    tier: 'Explorer',
    minPoints: 0,
    perks: [
      'Best direct suite rate access',
      'Digital stay folios & calendar sync',
      'Priority dining reservation window',
    ],
  },
  {
    tier: 'Connoisseur',
    minPoints: 2500,
    perks: [
      'Early check-in (11:00) priority',
      'Complimentary botanical welcome elixir',
      'Grand cru tea conservatory & chef counter invitations',
    ],
  },
  {
    tier: 'Ambassador',
    minPoints: 10000,
    perks: [
      'Guaranteed late check-out (15:00)',
      'Suite category upgrade subject to arrival',
      'Private airport chauffeur & concierge line',
    ],
  },
] as const;

export interface GuestLoyaltySummary {
  tier: HospitalityLoyaltyTier;
  nextTier: HospitalityLoyaltyTier | null;
  totalPoints: number;
  basePoints: number;
  diningPoints: number;
  stayPoints: number;
  pointsToNextTier: number;
  progressPercent: number;
  perks: readonly string[];
}

export function computeGuestLoyaltySummary(params: {
  orders: ReadonlyArray<{ status?: string; totalCents: number }>;
  bookings: ReadonlyArray<{ status?: string; totalCents: number }>;
  basePoints?: number;
  fallbackTier?: HospitalityLoyaltyTier;
}): GuestLoyaltySummary {
  const diningSpendCents = params.orders
    .filter((o) => o.status !== 'cancelled')
    .reduce((sum, o) => sum + Math.max(0, o.totalCents), 0);
  const staySpendCents = params.bookings
    .filter((b) => b.status !== 'cancelled')
    .reduce((sum, b) => sum + Math.max(0, b.totalCents), 0);

  const diningPoints = Math.round(diningSpendCents / 100);
  const stayPoints = Math.round(staySpendCents / 100);
  const basePoints = Math.max(0, Math.round(params.basePoints ?? 0));
  const totalPoints = basePoints + diningPoints + stayPoints;

  let resolvedIndex = 0;
  for (let i = 0; i < LOYALTY_TIER_THRESHOLDS.length; i++) {
    if (totalPoints >= LOYALTY_TIER_THRESHOLDS[i].minPoints) {
      resolvedIndex = i;
    }
  }
  if (params.fallbackTier) {
    const fallbackIndex = LOYALTY_TIER_THRESHOLDS.findIndex((entry) => entry.tier === params.fallbackTier);
    if (fallbackIndex > resolvedIndex) {
      resolvedIndex = fallbackIndex;
    }
  }

  const currentBand = LOYALTY_TIER_THRESHOLDS[resolvedIndex];
  const nextBand = LOYALTY_TIER_THRESHOLDS[resolvedIndex + 1] ?? null;

  const pointsToNextTier = nextBand ? Math.max(0, nextBand.minPoints - totalPoints) : 0;
  const bandSpan = nextBand ? Math.max(1, nextBand.minPoints - currentBand.minPoints) : 1;
  const progressPercent = nextBand
    ? Math.min(100, Math.max(0, Math.round(((totalPoints - currentBand.minPoints) / bandSpan) * 100)))
    : 100;

  return {
    tier: currentBand.tier,
    nextTier: nextBand ? nextBand.tier : null,
    totalPoints,
    basePoints,
    diningPoints,
    stayPoints,
    pointsToNextTier,
    progressPercent,
    perks: currentBand.perks,
  };
}

