/*
 * Copyright (c) [YEAR] [OWNER_LEGAL_NAME]. All rights reserved.
 * Licensed under the Proprietary Commercial License (SEE LICENSE IN LICENSE).
 */
import type { Metadata } from 'next';
import { Suspense } from 'react';
import { TableReservationExperience } from '../../features/reservations/TableReservationExperience';

export const metadata: Metadata = {
  title: 'Table Reservations & Private Dining — Maison Valmont',
  description: 'Reserve tables across Salon Principal, Chef’s Counter, Cellar Vault, and Terrace with live floor availability and calendar export.',
};

export default function ReservationsPage() {
  return (
    <Suspense fallback={<div className="max-w-7xl mx-auto px-4 py-12 text-xs text-stone-500">Loading dining availability...</div>}>
      <TableReservationExperience />
    </Suspense>
  );
}
