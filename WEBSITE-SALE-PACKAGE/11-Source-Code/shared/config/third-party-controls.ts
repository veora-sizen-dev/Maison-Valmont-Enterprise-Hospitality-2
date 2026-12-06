/*
 * Copyright (c) [YEAR] [OWNER_LEGAL_NAME]. All rights reserved.
 * Licensed under the Proprietary Commercial License (SEE LICENSE IN LICENSE).
 */
import type { ProhibitedUseCategoryId } from '../lib/permissible-use';

export interface BlockedCategoryRule {
  category: ProhibitedUseCategoryId;
  iabContentCategories: readonly string[];
  adSenseAdMobSensitiveCategories: readonly string[];
  stripePolicyRule: string;
}

/**
 * Category blocking definitions for ad networks, AI safety filters, and payment services.
 * Note: This codebase does NOT currently integrate AdMob/AdSense/DoubleClick; these definitions
 * serve as explicit configuration if an operator adds ad monetization in future releases.
 */
export const BLOCKED_THIRD_PARTY_CATEGORIES: readonly BlockedCategoryRule[] = [
  {
    category: 'gambling_chance',
    iabContentCategories: ['IAB9-7', 'IAB7-39'],
    adSenseAdMobSensitiveCategories: ['Gambling & Betting (including social casino)'],
    stripePolicyRule: 'Restricted / Prohibited: gambling, wagering, and lotteries disallowed.',
  },
  {
    category: 'intoxicants_drugs',
    iabContentCategories: ['IAB8-5', 'IAB8-18'],
    adSenseAdMobSensitiveCategories: ['Alcohol', 'Drugs & Supplements (intoxicants)'],
    stripePolicyRule: 'Prohibited: alcoholic beverages, cannabis, and controlled intoxicants disallowed.',
  },
  {
    category: 'pornographic_obscene',
    iabContentCategories: ['IAB25-3', 'IAB26'],
    adSenseAdMobSensitiveCategories: ['Sensationalism', 'Sexually Suggestive & Adult Content'],
    stripePolicyRule: 'Prohibited: adult content, pornography, and escort services disallowed.',
  },
  {
    category: 'riba_speculative',
    iabContentCategories: ['IAB13-4', 'IAB13-7'],
    adSenseAdMobSensitiveCategories: ['Get Rich Quick', 'High-Risk Speculative & Payday Lending'],
    stripePolicyRule: 'Exclude interest-bearing BNPL/credit installments; standard settlement only.',
  },
  {
    category: 'fraud_scams',
    iabContentCategories: ['IAB25-4', 'IAB25-5'],
    adSenseAdMobSensitiveCategories: ['Misleading Claims & Scams'],
    stripePolicyRule: 'Blocked by Stripe Radar & authoritative server-side price validation.',
  },
  {
    category: 'hate_violence',
    iabContentCategories: ['IAB25-2', 'IAB25-7'],
    adSenseAdMobSensitiveCategories: ['Hate Speech', 'Violence & Extremism'],
    stripePolicyRule: 'Prohibited: hate groups and violent organizations disallowed.',
  },
  {
    category: 'privacy_rights_violation',
    iabContentCategories: ['IAB25-6'],
    adSenseAdMobSensitiveCategories: ['Spyware & Unauthorized Data Harvesting'],
    stripePolicyRule: 'Enforce strict PII isolation and GDPR erasure API (/api/gdpr).',
  },
  {
    category: 'prohibited_goods_trade',
    iabContentCategories: ['IAB25-1'],
    adSenseAdMobSensitiveCategories: ['Weapons & Contraband', 'Prohibited Consumables'],
    stripePolicyRule: 'Checkout domains strictly constrained to approved dining and hotel records.',
  },
] as const;

export const GEMINI_PERMISSIBLE_SAFETY_SETTINGS = [
  { category: 'HARM_CATEGORY_HATE_SPEECH', threshold: 'BLOCK_LOW_AND_ABOVE' },
  { category: 'HARM_CATEGORY_HARASSMENT', threshold: 'BLOCK_LOW_AND_ABOVE' },
  { category: 'HARM_CATEGORY_SEXUALLY_EXPLICIT', threshold: 'BLOCK_LOW_AND_ABOVE' },
  { category: 'HARM_CATEGORY_DANGEROUS_CONTENT', threshold: 'BLOCK_LOW_AND_ABOVE' },
] as const;

export const STRIPE_PERMISSIBLE_CHECKOUT_CONFIG = {
  allowedDomains: ['dining', 'hotel'] as const,
  disallowInterestBearingCreditMethods: ['affirm', 'klarna', 'afterpay_clearpay'] as const,
  authoritativeCatalogPricingRequired: true,
} as const;

export const ALLOWED_EXTERNAL_HOSTS = {
  fonts: ['https://fonts.googleapis.com', 'https://fonts.gstatic.com'],
  images: ['https://picsum.photos'],
  payments: ['https://api.stripe.com', 'https://js.stripe.com'],
  authAndDb: ['https://*.googleapis.com', 'https://*.firebaseapp.com', 'https://accounts.google.com'],
  adNetworksEnabled: false,
} as const;
