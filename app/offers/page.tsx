/*
 * Copyright (c) [YEAR] [OWNER_LEGAL_NAME]. All rights reserved.
 * Licensed under the Proprietary Commercial License (SEE LICENSE IN LICENSE).
 */
import type { Metadata } from 'next';
import { OffersLoyaltyExperience } from '../../features/offers/OffersLoyaltyExperience';
import { getCachedOffers } from '../../shared/firebase/server-catalog';

export const revalidate = 120;

export const metadata: Metadata = {
  title: 'Privileges, Gift Vouchers & Loyalty — Maison Valmont',
  description: 'Unlock seasonal dining and suite packages, issue digital gift vouchers, and explore Connoisseur loyalty rewards.',
};

export default async function OffersPage() {
  const initialOffers = await getCachedOffers();
  return <OffersLoyaltyExperience initialOffers={initialOffers} />;
}
