/*
 * Copyright (c) [YEAR] [OWNER_LEGAL_NAME]. All rights reserved.
 * Licensed under the Proprietary Commercial License (SEE LICENSE IN LICENSE).
 */
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

const DEFAULT_PRODUCT_PATH = path.resolve(process.cwd(), 'commercial', 'product.json');

export function loadProductDescriptor(productPath = DEFAULT_PRODUCT_PATH) {
  return JSON.parse(fs.readFileSync(productPath, 'utf8'));
}

export function computeLicenseIdChecksum(prefixWithoutChecksum) {
  return crypto
    .createHash('sha256')
    .update(prefixWithoutChecksum)
    .digest('hex')
    .slice(0, 4)
    .toUpperCase();
}

export function createSignedLicenseToken(payload, signingSecret) {
  if (!signingSecret) {
    throw new Error('signingSecret is required to mint an MV1 license token');
  }
  const encodedPayload = Buffer.from(JSON.stringify(payload), 'utf8').toString('base64url');
  const signature = crypto
    .createHmac('sha256', signingSecret)
    .update(encodedPayload)
    .digest('base64url');
  return `MV1.${encodedPayload}.${signature}`;
}

export function verifyCommercialLicense(options = {}) {
  const product = options.product || loadProductDescriptor(options.productPath);
  const requireLicenseKey =
    options.requireLicenseKey ?? process.env.REQUIRE_LICENSE_KEY === 'true';

  if (!requireLicenseKey) {
    return {
      valid: true,
      enforced: false,
      mode: 'disabled_by_default',
      productId: product.productId,
      version: product.version,
      reason: 'Offline license enforcement is disabled by default (REQUIRE_LICENSE_KEY !== "true").',
    };
  }

  const token = options.token ?? process.env.MAISON_VALMONT_LICENSE_TOKEN ?? '';
  const signingSecret = options.signingSecret ?? process.env.LICENSE_SIGNING_SECRET ?? '';
  const now = options.now instanceof Date ? options.now : new Date();

  if (!token || !signingSecret) {
    return {
      valid: false,
      enforced: true,
      mode: 'offline_hmac_v1',
      productId: product.productId,
      version: product.version,
      reason: 'Missing license token or signing secret while REQUIRE_LICENSE_KEY=true.',
    };
  }

  const parts = String(token).trim().split('.');
  if (parts.length !== 3 || parts[0] !== 'MV1') {
    return {
      valid: false,
      enforced: true,
      mode: 'offline_hmac_v1',
      productId: product.productId,
      version: product.version,
      reason: 'Malformed MV1 token structure.',
    };
  }

  const [, encodedPayload, providedSig] = parts;
  const expectedSig = crypto
    .createHmac('sha256', signingSecret)
    .update(encodedPayload)
    .digest('base64url');

  const providedBuf = Buffer.from(providedSig, 'utf8');
  const expectedBuf = Buffer.from(expectedSig, 'utf8');
  if (
    providedBuf.length !== expectedBuf.length ||
    !crypto.timingSafeEqual(providedBuf, expectedBuf)
  ) {
    return {
      valid: false,
      enforced: true,
      mode: 'offline_hmac_v1',
      productId: product.productId,
      version: product.version,
      reason: 'Invalid HMAC signature.',
    };
  }

  let payload;
  try {
    payload = JSON.parse(Buffer.from(encodedPayload, 'base64url').toString('utf8'));
  } catch {
    return {
      valid: false,
      enforced: true,
      mode: 'offline_hmac_v1',
      productId: product.productId,
      version: product.version,
      reason: 'Invalid base64url JSON payload.',
    };
  }

  if (payload.productId !== product.productId) {
    return {
      valid: false,
      enforced: true,
      mode: 'offline_hmac_v1',
      productId: product.productId,
      version: product.version,
      reason: 'License token productId mismatch.',
    };
  }

  const idPattern = new RegExp(product.licenseEnforcement.idPattern);
  if (typeof payload.licenseId !== 'string' || !idPattern.test(payload.licenseId)) {
    return {
      valid: false,
      enforced: true,
      mode: 'offline_hmac_v1',
      productId: product.productId,
      version: product.version,
      reason: 'License ID does not conform to LICENSE_ID_SCHEME.',
    };
  }

  const lastDash = payload.licenseId.lastIndexOf('-');
  const expectedChecksum = computeLicenseIdChecksum(payload.licenseId.slice(0, lastDash));
  const actualChecksum = payload.licenseId.slice(lastDash + 1);
  if (expectedChecksum !== actualChecksum) {
    return {
      valid: false,
      enforced: true,
      mode: 'offline_hmac_v1',
      productId: product.productId,
      version: product.version,
      reason: 'License ID checksum verification failed.',
    };
  }

  if (payload.revocationStatus && payload.revocationStatus !== 'active') {
    return {
      valid: false,
      enforced: true,
      mode: 'offline_hmac_v1',
      productId: product.productId,
      version: product.version,
      revocationStatus: payload.revocationStatus,
      reason: `License certificate is not active (revocationStatus=${payload.revocationStatus}).`,
    };
  }

  if (
    payload.permissibleUseScope &&
    payload.permissibleUseScope !== 'lawful_halal_commercial_only'
  ) {
    return {
      valid: false,
      enforced: true,
      mode: 'offline_hmac_v1',
      productId: product.productId,
      version: product.version,
      reason: 'Unsupported permissibleUseScope in license payload.',
    };
  }

  if (payload.expiresAtUtc) {
    const expiry = new Date(payload.expiresAtUtc);
    if (Number.isNaN(expiry.getTime()) || expiry.getTime() < now.getTime()) {
      return {
        valid: false,
        enforced: true,
        mode: 'offline_hmac_v1',
        productId: product.productId,
        version: product.version,
        reason: 'License token has expired.',
      };
    }
  }

  return {
    valid: true,
    enforced: true,
    mode: 'offline_hmac_v1',
    productId: product.productId,
    version: product.version,
    licenseId: payload.licenseId,
    tier: payload.tier || 'ENT',
    licensee: payload.licensee || 'UNKNOWN',
    permissibleUseScope: payload.permissibleUseScope || 'lawful_halal_commercial_only',
    revocationStatus: payload.revocationStatus || 'active',
  };
}

const isCliEntry =
  process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href;

if (isCliEntry) {
  const result = verifyCommercialLicense();
  console.log(JSON.stringify(result, null, 2));
  if (!result.valid) {
    process.exit(1);
  }
}
