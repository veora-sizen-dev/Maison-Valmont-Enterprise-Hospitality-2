/*
 * Copyright (c) [YEAR] [OWNER_LEGAL_NAME]. All rights reserved.
 * Licensed under the Proprietary Commercial License (SEE LICENSE IN LICENSE).
 */
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { describe, it } from 'node:test';

import {
  computeLicenseIdChecksum,
  createSignedLicenseToken,
  verifyCommercialLicense,
} from '../commercial/license-verifier.mjs';
import { scanWorkspaceSecrets } from '../scripts/scan-secrets.mjs';

const ROOT = process.cwd();
const TEMPLATE_NOTICE = 'Template — requires owner completion and legal review.';

describe('Production Edition Security & Compliance Gates', () => {
  it('detects zero leaked secrets, private keys, or personal email residues across distributable files', () => {
    const report = scanWorkspaceSecrets(ROOT);
    assert.ok(report.scannedFiles > 50, 'Expected secret scanner to inspect workspace source files');
    assert.equal(
      report.findingCount,
      0,
      `Secret scanner found forbidden content:\n${JSON.stringify(report.findings, null, 2)}`
    );
  });

  it('passes native dependency audit with zero critical vulnerabilities', () => {
    const auditPath = path.join(ROOT, 'security', 'dependency-audit.json');
    assert.ok(fs.existsSync(auditPath), 'Expected /security/dependency-audit.json to exist');

    const stored = JSON.parse(fs.readFileSync(auditPath, 'utf8'));
    assert.equal(stored.summary.critical, 0, 'Critical vulnerabilities in stored audit report must be 0');

    const live = spawnSync('bun', ['audit', '--json'], {
      cwd: ROOT,
      encoding: 'utf8',
      maxBuffer: 10 * 1024 * 1024,
    });
    assert.equal(live.error, undefined, 'bun audit --json must execute cleanly');
    const liveData = JSON.parse((live.stdout || '{}').trim());
    const advisorySource =
      liveData && typeof liveData.advisories === 'object' && !Array.isArray(liveData.advisories)
        ? liveData.advisories
        : liveData;

    let liveCritical = 0;
    for (const list of Object.values(advisorySource || {})) {
      if (!Array.isArray(list)) continue;
      for (const adv of list) {
        if (String(adv.severity || '').toLowerCase() === 'critical') {
          liveCritical += 1;
        }
      }
    }
    assert.equal(liveCritical, 0, 'Live bun audit reported critical vulnerabilities (> 0)');
  });

  it('generates valid CycloneDX 1.5 SBOM covering every runtime dependency', () => {
    const sbomPath = path.join(ROOT, 'security', 'sbom.cdx.json');
    assert.ok(fs.existsSync(sbomPath), 'Expected /security/sbom.cdx.json to exist');

    const sbom = JSON.parse(fs.readFileSync(sbomPath, 'utf8'));
    assert.equal(sbom.bomFormat, 'CycloneDX');
    assert.equal(sbom.specVersion, '1.5');
    assert.ok(Array.isArray(sbom.components) && sbom.components.length > 100);

    const pkg = JSON.parse(fs.readFileSync(path.join(ROOT, 'package.json'), 'utf8'));
    const sbomNames = new Set((sbom.components as Array<{ name: string }>).map((c) => c.name));
    for (const runtimeDep of Object.keys(pkg.dependencies || {})) {
      assert.ok(sbomNames.has(runtimeDep), `SBOM missing runtime dependency: ${runtimeDep}`);
    }
  });

  it('excludes private commercial records, keys, and local env files from git & release manifest', () => {
    const gitignore = fs.readFileSync(path.join(ROOT, '.gitignore'), 'utf8');
    for (const pattern of [
      '.env*',
      '!.env.example',
      '.ip-backup/',
      '*.pem',
      '*.key',
      '*service-account*',
      '/commercial/records/*',
      '/commercial/certificates/*',
    ]) {
      assert.ok(gitignore.includes(pattern), `.gitignore missing exclusion rule: ${pattern}`);
    }

    const manifestPath = path.join(ROOT, 'ip-evidence', 'release-manifest.json');
    assert.ok(fs.existsSync(manifestPath), 'Expected /ip-evidence/release-manifest.json to exist');
    const manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));
    for (const fileEntry of manifest.files || []) {
      assert.ok(!fileEntry.path.startsWith('.ip-backup/'), 'Release manifest must not include .ip-backup/');
      assert.ok(
        !(fileEntry.path.startsWith('commercial/records/') && !fileEntry.path.endsWith('.gitkeep')),
        'Release manifest must not include customer/purchase records'
      );
      assert.ok(
        !(fileEntry.path.startsWith('commercial/certificates/') && !fileEntry.path.endsWith('.gitkeep')),
        'Release manifest must not include issued certificates'
      );
    }
  });

  it('labels all legal, IP-evidence, security, and commercial markdown templates cleanly', () => {
    const dirs = ['legal', 'ip-evidence', 'security', 'commercial'];
    for (const dir of dirs) {
      const absDir = path.join(ROOT, dir);
      assert.ok(fs.existsSync(absDir), `Missing compliance directory: /${dir}`);
      for (const entry of fs.readdirSync(absDir)) {
        if (!entry.endsWith('.md')) continue;
        const text = fs.readFileSync(path.join(absDir, entry), 'utf8');
        assert.ok(
          text.includes(TEMPLATE_NOTICE),
          `/${dir}/${entry} must include "${TEMPLATE_NOTICE}"`
        );
      }
    }
  });

  it('ships Layer 4 commercial product metadata, schemas, and disabled-by-default offline verifier', () => {
    const product = JSON.parse(
      fs.readFileSync(path.join(ROOT, 'commercial', 'product.json'), 'utf8')
    );
    assert.equal(product.productId, 'maison-valmont-hospitality-saas');
    assert.equal(product.version, '2.0.0');
    assert.equal(product.licenseEnforcement.enabledByDefault, false);

    const customerSchema = JSON.parse(
      fs.readFileSync(
        path.join(ROOT, 'commercial', 'schemas', 'customer-record.schema.json'),
        'utf8'
      )
    );
    const purchaseSchema = JSON.parse(
      fs.readFileSync(
        path.join(ROOT, 'commercial', 'schemas', 'purchase-record.schema.json'),
        'utf8'
      )
    );
    assert.equal(customerSchema.additionalProperties, false);
    assert.equal(purchaseSchema.additionalProperties, false);

    // Disabled by default: always passes non-blocking
    const disabledRes = verifyCommercialLicense({ product });
    assert.equal(disabledRes.valid, true);
    assert.equal(disabledRes.enforced, false);
    assert.equal(disabledRes.mode, 'disabled_by_default');

    // Enabled with valid offline HMAC token
    const prefix = 'MV-PE2-ENT-2026-AABBCCDD';
    const licenseId = `${prefix}-${computeLicenseIdChecksum(prefix)}`;
    const secret = 'test-signing-secret-for-unit-spec';
    const token = createSignedLicenseToken(
      {
        licenseId,
        productId: product.productId,
        edition: product.edition,
        tier: 'ENT',
        licensee: 'Example Hospitality Corp',
        issuedAtUtc: '2026-01-01T00:00:00Z',
        expiresAtUtc: '2027-01-01T00:00:00Z',
      },
      secret
    );

    const validRes = verifyCommercialLicense({
      product,
      requireLicenseKey: true,
      token,
      signingSecret: secret,
      now: new Date('2026-06-01T00:00:00Z'),
    });
    assert.equal(validRes.valid, true);
    assert.equal(validRes.enforced, true);
    assert.equal(validRes.licenseId, licenseId);

    // Tampered secret fails cleanly when enforcement is enabled
    const tamperedRes = verifyCommercialLicense({
      product,
      requireLicenseKey: true,
      token,
      signingSecret: 'wrong-secret',
      now: new Date('2026-06-01T00:00:00Z'),
    });
    assert.equal(tamperedRes.valid, false);
  });
});
