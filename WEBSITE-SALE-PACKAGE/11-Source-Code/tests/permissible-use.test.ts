/*
 * Copyright (c) [YEAR] [OWNER_LEGAL_NAME]. All rights reserved.
 * Licensed under the Proprietary Commercial License (SEE LICENSE IN LICENSE).
 */
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { describe, it } from 'node:test';

import {
  computeLicenseIdChecksum,
  createSignedLicenseToken,
  verifyCommercialLicense,
} from '../commercial/license-verifier.mjs';
import { scanPermissibleUse } from '../scripts/scan-permissible-use.mjs';
import {
  BLOCKED_THIRD_PARTY_CATEGORIES,
  GEMINI_PERMISSIBLE_SAFETY_SETTINGS,
  STRIPE_PERMISSIBLE_CHECKOUT_CONFIG,
} from '../shared/config/third-party-controls';
import {
  PERMISSIBLE_USE_POLICY_VERSION,
  PROHIBITED_USE_CATEGORY_IDS,
  checkPermissibleUseGate,
  evaluateContentModeration,
} from '../shared/lib/permissible-use';

const ROOT = process.cwd();

describe('Permissible-Use (Halal-Only) Protection Layer', () => {
  it('validates machine-readable permissible-use.json and policySha256 integrity', () => {
    const policyMd = fs.readFileSync(path.join(ROOT, 'legal', 'PERMISSIBLE_USE_POLICY.md'));
    const actualSha = crypto.createHash('sha256').update(policyMd).digest('hex');

    const policyJson = JSON.parse(
      fs.readFileSync(path.join(ROOT, 'legal', 'permissible-use.json'), 'utf8')
    );

    assert.equal(policyJson.version, PERMISSIBLE_USE_POLICY_VERSION);
    assert.equal(policyJson.policySha256, actualSha);
    assert.equal(policyJson.purposeOnlyRestriction, true);
    assert.equal(policyJson.personIdentityNeutral, true);
    assert.equal(policyJson.certificationClaimed, false);
    assert.equal(policyJson.prohibitedCategories.length, PROHIBITED_USE_CATEGORY_IDS.length);
    for (const id of PROHIBITED_USE_CATEGORY_IDS) {
      assert.ok(
        policyJson.prohibitedCategories.some((c: { id: string }) => c.id === id),
        `Missing prohibited category in permissible-use.json: ${id}`
      );
    }
  });

  it('references permissible-use.json from package.json, metadata.json, product.json, and release-manifest.json', () => {
    const pkg = JSON.parse(fs.readFileSync(path.join(ROOT, 'package.json'), 'utf8'));
    const metadata = JSON.parse(fs.readFileSync(path.join(ROOT, 'metadata.json'), 'utf8'));
    const product = JSON.parse(fs.readFileSync(path.join(ROOT, 'commercial', 'product.json'), 'utf8'));
    const manifest = JSON.parse(
      fs.readFileSync(path.join(ROOT, 'ip-evidence', 'release-manifest.json'), 'utf8')
    );

    assert.equal(pkg.permissibleUsePolicy, 'legal/permissible-use.json');
    assert.equal(metadata.permissibleUsePolicy, 'legal/permissible-use.json');
    assert.equal(product.permissibleUse.manifest, 'legal/permissible-use.json');
    assert.equal(manifest.permissibleUsePolicy, 'legal/permissible-use.json');
  });

  it('keeps optional policy-acceptance gate & UGC moderation disabled by default and enforces when enabled', () => {
    const gateDefault = checkPermissibleUseGate();
    assert.equal(gateDefault.allowed, true);
    assert.equal(gateDefault.enforced, false);
    assert.equal(gateDefault.mode, 'disabled_by_default');

    const gateEnforcedMissing = checkPermissibleUseGate({ enforce: true, accepted: false });
    assert.equal(gateEnforcedMissing.allowed, false);
    assert.equal(gateEnforcedMissing.enforced, true);
    assert.equal(gateEnforcedMissing.mode, 'rejected_unaccepted');

    const gateEnforcedAccepted = checkPermissibleUseGate({
      enforce: true,
      accepted: true,
      acceptedPolicyVersion: PERMISSIBLE_USE_POLICY_VERSION,
    });
    assert.equal(gateEnforcedAccepted.allowed, true);
    assert.equal(gateEnforcedAccepted.mode, 'accepted');

    const ugcDefault = evaluateContentModeration('Check out online casino odds');
    assert.equal(ugcDefault.allowed, true);
    assert.equal(ugcDefault.enforced, false);

    const ugcEnforced = evaluateContentModeration('Visit my online casino & payday loan site', {
      enforce: true,
    });
    assert.equal(ugcEnforced.allowed, false);
    assert.ok(ugcEnforced.flaggedCategories.includes('gambling_chance'));
    assert.ok(ugcEnforced.flaggedCategories.includes('riba_speculative'));
  });

  it('enforces permissibleUseScope and revocationStatus in offline verifier only when enabled', () => {
    const product = JSON.parse(
      fs.readFileSync(path.join(ROOT, 'commercial', 'product.json'), 'utf8')
    );
    const prefix = 'MV-PE2-ENT-2026-11223344';
    const licenseId = `${prefix}-${computeLicenseIdChecksum(prefix)}`;
    const secret = 'permissible-use-verifier-test-secret';

    const revokedToken = createSignedLicenseToken(
      {
        licenseId,
        productId: product.productId,
        edition: product.edition,
        tier: 'ENT',
        licensee: 'Test Hospitality Group',
        permissibleUseScope: 'lawful_halal_commercial_only',
        revocationStatus: 'revoked_breach',
        issuedAtUtc: '2026-01-01T00:00:00Z',
        expiresAtUtc: '2028-01-01T00:00:00Z',
      },
      secret
    );

    // Disabled by default -> non-blocking
    const disabledCheck = verifyCommercialLicense({
      product,
      requireLicenseKey: false,
      token: revokedToken,
      signingSecret: secret,
    });
    assert.equal(disabledCheck.valid, true);
    assert.equal(disabledCheck.enforced, false);

    // Enabled -> rejects revoked certificate cleanly
    const revokedCheck = verifyCommercialLicense({
      product,
      requireLicenseKey: true,
      token: revokedToken,
      signingSecret: secret,
      now: new Date('2026-06-01T00:00:00Z'),
    });
    assert.equal(revokedCheck.valid, false);
    assert.equal(revokedCheck.revocationStatus, 'revoked_breach');
  });

  it('passes compliance scanner on workspace with reviewed allowlist and detects all 8 prohibited categories in synthetic fixtures', () => {
    const workspaceReport = scanPermissibleUse(ROOT);
    assert.equal(
      workspaceReport.findingCount,
      0,
      `Workspace permissible-use scanner reported unallowlisted matches:\n${JSON.stringify(
        workspaceReport.findings,
        null,
        2
      )}`
    );

    const tmpRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'mv-pu-scan-'));
    try {
      fs.mkdirSync(path.join(tmpRoot, 'app'), { recursive: true });
      fs.mkdirSync(path.join(tmpRoot, 'legal'), { recursive: true });
      fs.writeFileSync(
        path.join(tmpRoot, 'legal', 'permissible-use-allowlist.json'),
        JSON.stringify({ rules: [] }),
        'utf8'
      );

      // Synthetic fixture exercising each of the 8 prohibited categories cleanly
      const syntheticViolations = [
        'export const game = "online betting casino";',
        'export const item = "cannabis dispensary bottle";',
        'export const media = "nsfw adult webcam feed";',
        'export const fin = "payday loan apr financing";',
        'export const trap = "phishing kit scam template";',
        'export const tox = "hate speech generator page";',
        'export const spy = "keylogger credential harvester";',
        'export const shop = "counterfeit goods storefront";',
      ].join('\n');

      fs.writeFileSync(path.join(tmpRoot, 'app', 'synthetic.ts'), syntheticViolations, 'utf8');

      const negativeReport = scanPermissibleUse(tmpRoot, { scanDependencies: false });
      assert.equal(negativeReport.findingCount, 8);
      const detectedCats = new Set(negativeReport.findings.map((f) => f.category));
      for (const expectedCat of PROHIBITED_USE_CATEGORY_IDS) {
        assert.ok(detectedCats.has(expectedCat), `Scanner missed category: ${expectedCat}`);
      }

      // Verify allowlist works when a rule explicitly reviews a synthetic file
      fs.writeFileSync(
        path.join(tmpRoot, 'legal', 'permissible-use-allowlist.json'),
        JSON.stringify({
          rules: [
            {
              pathExact: 'app/synthetic.ts',
              categories: ['*'],
              reason: 'Unit test verified allowlist exemption',
            },
          ],
        }),
        'utf8'
      );
      const allowlistedReport = scanPermissibleUse(tmpRoot, { scanDependencies: false });
      assert.equal(allowlistedReport.findingCount, 0);
      assert.equal(allowlistedReport.allowlistedCount, 8);
    } finally {
      fs.rmSync(tmpRoot, { recursive: true, force: true });
    }
  });

  it('defines strict third-party category blocking & labels all new docs as Scholarly/Legal templates', () => {
    assert.equal(BLOCKED_THIRD_PARTY_CATEGORIES.length, 8);
    assert.equal(GEMINI_PERMISSIBLE_SAFETY_SETTINGS.length, 4);
    assert.ok(STRIPE_PERMISSIBLE_CHECKOUT_CONFIG.disallowInterestBearingCreditMethods.includes('klarna'));

    for (const file of [
      'legal/PERMISSIBLE_USE_POLICY.md',
      'legal/THIRD_PARTY_CATEGORY_CONTROLS.md',
      'legal/CONTENT_MODERATION_POLICY.md',
      'legal/PERMISSIBLE_USE_CHANGELOG.md',
    ]) {
      const text = fs.readFileSync(path.join(ROOT, file), 'utf8');
      assert.ok(
        text.includes('Template — requires scholarly and legal review.'),
        `${file} must be labeled "Template — requires scholarly and legal review."`
      );
    }
  });
});
