/*
 * Copyright (c) [YEAR] [OWNER_LEGAL_NAME]. All rights reserved.
 * Licensed under the Proprietary Commercial License (SEE LICENSE IN LICENSE).
 */
import crypto from 'crypto';
import { checkPermissibleUseGate } from './permissible-use';

export { checkPermissibleUseGate };

export const PROPRIETARY_METADATA = {
  owner: '[OWNER_LEGAL_NAME]',
  productName: '[PRODUCT_NAME]',
  brandTemplate: 'Maison Valmont — Enterprise Hospitality SaaS',
  copyrightYear: '[YEAR]',
  contactEmail: '[CONTACT_EMAIL]',
  jurisdiction: '[JURISDICTION]',
  scholarlyReference: '[SCHOLARLY_REFERENCE]',
  licenseType: 'PROPRIETARY_COMMERCIAL',
  licenseReference: 'SEE LICENSE IN LICENSE',
  permissibleUsePolicy: 'legal/permissible-use.json',
  version: '2.0.0',
} as const;

export function getPublicLicensingDisplay() {
  return {
    owner: process.env.NEXT_PUBLIC_OWNER_LEGAL_NAME?.trim() || 'Maison Valmont Commercial Software',
    productName: process.env.NEXT_PUBLIC_BRAND_NAME?.trim() || PROPRIETARY_METADATA.brandTemplate,
    copyrightYear: process.env.NEXT_PUBLIC_COPYRIGHT_YEAR?.trim() || '2026',
    contactEmail: process.env.NEXT_PUBLIC_LEGAL_CONTACT_EMAIL?.trim() || 'licensing@maisonvalmont.example',
    jurisdiction: process.env.NEXT_PUBLIC_GOVERNING_JURISDICTION?.trim() || 'Specified in Commercial Agreement',
    licenseReference: PROPRIETARY_METADATA.licenseReference,
    version: PROPRIETARY_METADATA.version,
  };
}

export function computeBuildFingerprint(): string {
  const seed = [
    PROPRIETARY_METADATA.productName,
    PROPRIETARY_METADATA.version,
    PROPRIETARY_METADATA.licenseType,
    process.env.FIREBASE_PROJECT_ID || process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID || 'commercial-saas',
    process.env.BUILD_SALT || 'valmont-saas-2026',
  ].join('|');

  return crypto.createHash('sha256').update(seed).digest('hex').slice(0, 16);
}

export interface LicenseValidationResult {
  valid: boolean;
  mode: 'enforced_verified' | 'enforced_invalid' | 'unrestricted_eval';
  tenant?: string;
  expiresAt?: string;
  reason?: string;
}

/**
 * Optional commercial license-key verifier.
 * Set REQUIRE_LICENSE_KEY="true", LICENSE_SIGNING_SECRET="<hmac-secret>",
 * and PRODUCT_LICENSE_KEY="LIC.<base64url-json>.<hmac-sha256-hex>" in deployment secrets.
 */
export function verifyCommercialLicense(
  licenseKeyInput = process.env.PRODUCT_LICENSE_KEY,
  signingSecret = process.env.LICENSE_SIGNING_SECRET,
  enforce = process.env.REQUIRE_LICENSE_KEY === 'true'
): LicenseValidationResult {
  if (!enforce && !licenseKeyInput) {
    return {
      valid: true,
      mode: 'unrestricted_eval',
    };
  }

  if (!licenseKeyInput || !signingSecret) {
    return {
      valid: false,
      mode: 'enforced_invalid',
      reason: 'Missing PRODUCT_LICENSE_KEY or LICENSE_SIGNING_SECRET',
    };
  }

  const parts = licenseKeyInput.trim().split('.');
  if (parts.length !== 3 || parts[0] !== 'LIC') {
    return {
      valid: false,
      mode: 'enforced_invalid',
      reason: 'Malformed commercial license key envelope',
    };
  }

  const [, payloadB64, providedHex] = parts;
  const expectedHex = crypto
    .createHmac('sha256', signingSecret)
    .update(payloadB64)
    .digest('hex');

  const providedBuf = Buffer.from(providedHex, 'hex');
  const expectedBuf = Buffer.from(expectedHex, 'hex');
  if (
    providedBuf.length === 0 ||
    providedBuf.length !== expectedBuf.length ||
    !crypto.timingSafeEqual(providedBuf, expectedBuf)
  ) {
    return {
      valid: false,
      mode: 'enforced_invalid',
      reason: 'Invalid license signature',
    };
  }

  try {
    const decoded = JSON.parse(Buffer.from(payloadB64, 'base64url').toString('utf8')) as {
      tenant?: string;
      expiresAt?: string;
    };
    if (decoded.expiresAt && new Date(decoded.expiresAt).getTime() < Date.now()) {
      return {
        valid: false,
        mode: 'enforced_invalid',
        tenant: decoded.tenant,
        expiresAt: decoded.expiresAt,
        reason: 'Commercial license has expired',
      };
    }
    return {
      valid: true,
      mode: 'enforced_verified',
      tenant: decoded.tenant,
      expiresAt: decoded.expiresAt,
    };
  } catch {
    return {
      valid: false,
      mode: 'enforced_invalid',
      reason: 'Unreadable license payload',
    };
  }
}
