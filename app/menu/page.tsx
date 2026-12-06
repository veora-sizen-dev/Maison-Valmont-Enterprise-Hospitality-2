/*
 * Copyright (c) [YEAR] [OWNER_LEGAL_NAME]. All rights reserved.
 * Licensed under the Proprietary Commercial License (SEE LICENSE IN LICENSE).
 */
import type { Metadata } from 'next';
import { Suspense } from 'react';
import { DiningMenuExperience } from '../../features/dining/DiningMenuExperience';
import { getCachedMenuForBranch } from '../../shared/firebase/server-catalog';

export const revalidate = 120;

export const metadata: Metadata = {
  title: 'Seasonal Menus & Sommelier Cellar — Maison Valmont',
  description: 'Explore Michelin-starred tasting menus, à la carte gastronomy, cellar pairings, dietary filters, and online dining orders.',
};

export default async function MenuPage() {
  const initialMenu = await getCachedMenuForBranch('paris-flagship');
  return (
    <Suspense fallback={<div className="max-w-7xl mx-auto px-4 py-12 text-xs text-stone-500">Loading culinary menu...</div>}>
      <DiningMenuExperience initialMenu={initialMenu} />
    </Suspense>
  );
}
