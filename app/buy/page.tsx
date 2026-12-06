/*
 * Copyright (c) [YEAR] [OWNER_LEGAL_NAME]. All rights reserved.
 * Licensed under the Proprietary Commercial License (SEE LICENSE IN LICENSE).
 */
import type { Metadata } from 'next';
import { BuyAcquisitionExperience } from '../../features/sale/BuyAcquisitionExperience';

export const metadata: Metadata = {
  title: 'Acquire Platform — Maison Valmont Enterprise Hospitality SaaS (v2.0.0)',
  description:
    'Acquisition dossier, verified technical deliverables, live demo routes, architecture overview, replacement-cost valuation, and escrow transfer plan for Maison Valmont.',
};

export default function BuyPage() {
  return <BuyAcquisitionExperience />;
}
