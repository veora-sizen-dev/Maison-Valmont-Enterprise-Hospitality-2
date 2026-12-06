/*
 * Copyright (c) [YEAR] [OWNER_LEGAL_NAME]. All rights reserved.
 * Licensed under the Proprietary Commercial License (SEE LICENSE IN LICENSE).
 */
export const PERMISSIBLE_USE_POLICY_VERSION = '1.0.0';
export const PERMISSIBLE_USE_POLICY_ID = 'maison-valmont-permissible-use';

export type ProhibitedUseCategoryId =
  | 'gambling_chance'
  | 'intoxicants_drugs'
  | 'pornographic_obscene'
  | 'riba_speculative'
  | 'fraud_scams'
  | 'hate_violence'
  | 'privacy_rights_violation'
  | 'prohibited_goods_trade';

export const PROHIBITED_USE_CATEGORY_IDS: readonly ProhibitedUseCategoryId[] = [
  'gambling_chance',
  'intoxicants_drugs',
  'pornographic_obscene',
  'riba_speculative',
  'fraud_scams',
  'hate_violence',
  'privacy_rights_violation',
  'prohibited_goods_trade',
] as const;

export interface PermissibleUseGateOptions {
  enforce?: boolean;
  accepted?: boolean;
  acceptedPolicyVersion?: string;
}

export interface PermissibleUseGateResult {
  allowed: boolean;
  enforced: boolean;
  mode: 'disabled_by_default' | 'accepted' | 'rejected_unaccepted';
  policyId: string;
  policyVersion: string;
  reason?: string;
}

/**
 * Optional Permissible-Use policy-acceptance guard.
 * Disabled by default (`REQUIRE_PERMISSIBLE_USE_ACCEPTANCE !== "true"`),
 * ensuring zero disruption to default builds, guests, or API routes.
 */
export function checkPermissibleUseGate(
  options: PermissibleUseGateOptions = {}
): PermissibleUseGateResult {
  const enforce =
    options.enforce ?? process.env.REQUIRE_PERMISSIBLE_USE_ACCEPTANCE === 'true';

  if (!enforce) {
    return {
      allowed: true,
      enforced: false,
      mode: 'disabled_by_default',
      policyId: PERMISSIBLE_USE_POLICY_ID,
      policyVersion: PERMISSIBLE_USE_POLICY_VERSION,
      reason:
        'Permissible-use acceptance gate is disabled by default (REQUIRE_PERMISSIBLE_USE_ACCEPTANCE !== "true").',
    };
  }

  const accepted =
    options.accepted ?? process.env.PERMISSIBLE_USE_ACCEPTED === 'true';
  const acceptedVersion =
    options.acceptedPolicyVersion ??
    process.env.PERMISSIBLE_USE_ACCEPTED_VERSION ??
    PERMISSIBLE_USE_POLICY_VERSION;

  if (accepted && acceptedVersion === PERMISSIBLE_USE_POLICY_VERSION) {
    return {
      allowed: true,
      enforced: true,
      mode: 'accepted',
      policyId: PERMISSIBLE_USE_POLICY_ID,
      policyVersion: PERMISSIBLE_USE_POLICY_VERSION,
    };
  }

  return {
    allowed: false,
    enforced: true,
    mode: 'rejected_unaccepted',
    policyId: PERMISSIBLE_USE_POLICY_ID,
    policyVersion: PERMISSIBLE_USE_POLICY_VERSION,
    reason:
      'Deployment opted into REQUIRE_PERMISSIBLE_USE_ACCEPTANCE=true without explicit PERMISSIBLE_USE_ACCEPTED=true confirmation.',
  };
}

export interface ContentModerationResult {
  allowed: boolean;
  enforced: boolean;
  flaggedCategories: ProhibitedUseCategoryId[];
  matchedTerms: string[];
}

const UGC_CATEGORY_RULES: Array<{
  category: ProhibitedUseCategoryId;
  pattern: RegExp;
}> = [
  { category: 'gambling_chance', pattern: /\b(online\s+casino|sportsbook|slot\s+machine|place\s+bet|roulette\s+table)\b/i },
  { category: 'intoxicants_drugs', pattern: /\b(cocaine|heroin|methamphetamine|ecstasy|recreational\s+cannabis)\b/i },
  { category: 'pornographic_obscene', pattern: /\b(pornograph\w*|explicit\s+xxx|escort\s+service|adult\s+webcam)\b/i },
  { category: 'riba_speculative', pattern: /\b(payday\s+loan|ponzi\s+scheme|guaranteed\s+crypto\s+roi)\b/i },
  { category: 'fraud_scams', pattern: /\b(stolen\s+credit\s+card|carding\s+dump|phishing\s+kit)\b/i },
  { category: 'hate_violence', pattern: /\b(kill\s+all|terrorist\s+attack\s+guide|bomb\s+making)\b/i },
  { category: 'privacy_rights_violation', pattern: /\b(doxx\s+target|stalkerware|sell\s+passport\s+scan)\b/i },
  { category: 'prohibited_goods_trade', pattern: /\b(unlicensed\s+firearms\s+for\s+sale|counterfeit\s+currency)\b/i },
];

/**
 * Optional UGC pre-submission moderation helper aligned with /legal/CONTENT_MODERATION_POLICY.md.
 * Disabled by default (`ENABLE_PERMISSIBLE_USE_UGC_MODERATION !== "true"`).
 */
export function evaluateContentModeration(
  text: string,
  options: { enforce?: boolean } = {}
): ContentModerationResult {
  const enforce =
    options.enforce ?? process.env.ENABLE_PERMISSIBLE_USE_UGC_MODERATION === 'true';

  if (!enforce) {
    return {
      allowed: true,
      enforced: false,
      flaggedCategories: [],
      matchedTerms: [],
    };
  }

  const flaggedCategories: ProhibitedUseCategoryId[] = [];
  const matchedTerms: string[] = [];

  for (const rule of UGC_CATEGORY_RULES) {
    const m = text.match(rule.pattern);
    if (m) {
      flaggedCategories.push(rule.category);
      matchedTerms.push(m[0]);
    }
  }

  return {
    allowed: flaggedCategories.length === 0,
    enforced: true,
    flaggedCategories,
    matchedTerms,
  };
}
