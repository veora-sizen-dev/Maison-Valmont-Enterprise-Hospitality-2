/*
 * Copyright (c) [YEAR] [OWNER_LEGAL_NAME]. All rights reserved.
 * Licensed under the Proprietary Commercial License (SEE LICENSE IN LICENSE).
 */
import type { Metadata } from 'next';
import { Suspense } from 'react';
import { HotelServicesExperience } from '../../features/services/HotelServicesExperience';

export const revalidate = 120;

export const metadata: Metadata = {
  title: 'Sanctuary Services, Thermal Spa & Event Halls — Maison Valmont',
  description:
    'Reserve travertine thermal spa rituals, electric chauffeur airport transfers, bespoke excursions, and architectural banquet salons at Maison Valmont.',
  openGraph: {
    title: 'Sanctuary Services, Thermal Spa & Event Halls — Maison Valmont',
    description:
      'Thermal hydro-circuits, concierge excursions, and private event salons across Paris, Geneva, and Milan.',
    type: 'website',
  },
};

export default function ServicesPage() {
  return (
    <Suspense
      fallback={
        <div className="max-w-7xl mx-auto px-4 py-12 text-xs text-stone-500">
          Loading sanctuary services &amp; spa menu...
        </div>
      }
    >
      <HotelServicesExperience />
    </Suspense>
  );
}
