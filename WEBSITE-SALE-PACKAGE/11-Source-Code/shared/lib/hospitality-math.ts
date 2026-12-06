/*
 * Copyright (c) [YEAR] [OWNER_LEGAL_NAME]. All rights reserved.
 * Licensed under the Proprietary Commercial License (SEE LICENSE IN LICENSE).
 */
import type { Offer, RoomBooking } from '../api/contracts/schemas';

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

export function buildReservationIcs(params: {
  id: string;
  title: string;
  location: string;
  date: string;
  timeSlot: string;
  description: string;
}): string {
  const cleanDate = params.date.replace(/-/g, '');
  const cleanTime = params.timeSlot.replace(':', '') + '00';
  return [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Maison Valmont//Hospitality Platform//EN',
    'BEGIN:VEVENT',
    `UID:${params.id}@maisonvalmont.example`,
    `DTSTART:${cleanDate}T${cleanTime}`,
    `SUMMARY:${params.title}`,
    `LOCATION:${params.location}`,
    `DESCRIPTION:${params.description}`,
    'END:VEVENT',
    'END:VCALENDAR',
  ].join('\r\n');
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
