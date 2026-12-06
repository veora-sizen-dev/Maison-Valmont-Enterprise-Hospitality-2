/*
 * Copyright (c) [YEAR] [OWNER_LEGAL_NAME]. All rights reserved.
 * Licensed under the Proprietary Commercial License (SEE LICENSE IN LICENSE).
 */
import type { Metadata } from 'next';
import { AboutTrustExperience } from '../../features/content/AboutTrustExperience';

export const metadata: Metadata = {
  title: 'Heritage, Guest Reviews & Careers — Maison Valmont',
  description: 'Discover Maison Valmont’s culinary provenance, verified guest reviews, FAQ, and hospitality career opportunities.',
};

export default function AboutPage() {
  return <AboutTrustExperience />;
}
