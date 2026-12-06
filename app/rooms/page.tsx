/*
 * Copyright (c) [YEAR] [OWNER_LEGAL_NAME]. All rights reserved.
 * Licensed under the Proprietary Commercial License (SEE LICENSE IN LICENSE).
 */
import type { Metadata } from 'next';
import { Suspense } from 'react';
import { RoomsBookingExperience } from '../../features/rooms/RoomsBookingExperience';
import { getCachedOffers, getCachedRoomsForBranch } from '../../shared/firebase/server-catalog';

export const revalidate = 120;

export const metadata: Metadata = {
  title: 'Suites & Townhouse Stays — Maison Valmont',
  description: 'Book grand boutique suites and penthouses across Paris, Kyoto, and Zurich with direct-rate perks and flexible cancellation.',
};

export default async function RoomsPage() {
  const [initialRooms, initialOffers] = await Promise.all([
    getCachedRoomsForBranch('paris-flagship'),
    getCachedOffers(),
  ]);
  return (
    <Suspense fallback={<div className="max-w-7xl mx-auto px-4 py-12 text-xs text-stone-500">Loading suite collection...</div>}>
      <RoomsBookingExperience initialRooms={initialRooms} initialOffers={initialOffers} />
    </Suspense>
  );
}
