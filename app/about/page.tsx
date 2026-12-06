/*
 * Copyright (c) [YEAR] [OWNER_LEGAL_NAME]. All rights reserved.
 * Licensed under the Proprietary Commercial License (SEE LICENSE IN LICENSE).
 */
import type { Metadata } from 'next';
import { AboutTrustExperience } from '../../features/content/AboutTrustExperience';
import { getCachedContent, getCachedReviewsForBranch } from '../../shared/firebase/server-catalog';

export const revalidate = 120;

export const metadata: Metadata = {
  title: 'Heritage, Guest Reviews & Careers — Maison Valmont',
  description: 'Discover Maison Valmont’s culinary provenance, verified guest reviews, FAQ, and hospitality career opportunities.',
};

export default async function AboutPage() {
  const [initialReviews, initialContent] = await Promise.all([
    getCachedReviewsForBranch('paris-flagship'),
    getCachedContent(),
  ]);
  return <AboutTrustExperience initialReviews={initialReviews} initialContent={initialContent} />;
}
