/*
 * Copyright (c) [YEAR] [OWNER_LEGAL_NAME]. All rights reserved.
 * Licensed under the Proprietary Commercial License (SEE LICENSE IN LICENSE).
 */
import test from 'node:test';
import assert from 'node:assert/strict';

import { getValidatedEnv } from '../shared/config/env';
import { MenuItemSchema, OrderSchema } from '../shared/api/contracts/schemas';
import { mapFromExternalSchema, mapToExternalSchema } from '../shared/api/dal/field-mapper';
import { CircuitBreaker, AppError } from '../shared/api/resilience/resilience';
import { canAccess } from '../shared/api/rbac/rbac';
import { calculateOrderTotals } from '../shared/api/payments/payments';
import { maskEmail, maskPhone, sanitizePlainText, checkClientRateLimit } from '../shared/api/security/security';
import {
  buildReservationIcs,
  calculateNights,
  evaluateOfferDiscount,
  generateDeterministicQrMatrix,
  hasBookingOverlap,
} from '../shared/lib/hospitality-math';
import { MockDataProvider } from '../shared/api/adapters/mock-adapter';
import { runAdapterContractTests } from '../shared/api/adapters/external-adapters';

test('env validation parses defaults cleanly', () => {
  const env = getValidatedEnv();
  assert.equal(env.PLATFORM_MODE, 'combined');
  assert.equal(env.DATA_ADAPTER, 'firebase');
});

test('schema field mapper translates snake_case DB rows to domain models and back', () => {
  const mapped = mapFromExternalSchema<{ id: string; priceCents: number; mealPeriod: string }>('menu', {
    id: 'm1',
    price_cents: 4200,
    meal_period: 'dinner',
  });
  assert.equal(mapped.priceCents, 4200);
  assert.equal(mapped.mealPeriod, 'dinner');

  const outbound = mapToExternalSchema('menu', { id: 'm1', priceCents: 4200 });
  assert.equal(outbound.price_cents, 4200);
});

test('circuit breaker opens after threshold failures and rejects while OPEN', async () => {
  const breaker = new CircuitBreaker(2, 60_000);
  assert.equal(breaker.getState(), 'CLOSED');

  await assert.rejects(
    breaker.execute(async () => {
      throw new Error('upstream 502');
    })
  );
  await assert.rejects(
    breaker.execute(async () => {
      throw new Error('upstream 502');
    })
  );
  assert.equal(breaker.getState(), 'OPEN');

  await assert.rejects(
    breaker.execute(async () => 'should not run'),
    (err: unknown) => err instanceof AppError && err.category === 'CIRCUIT_OPEN'
  );
});

test('RBAC permission engine enforces role scope and time-bound grants', () => {
  assert.equal(canAccess({ role: 'guest', resource: 'menu', action: 'read' }), true);
  assert.equal(canAccess({ role: 'guest', resource: 'orders', action: 'write' }), false);
  assert.equal(canAccess({ role: 'kitchen', resource: 'kds', action: 'write' }), true);
  assert.equal(canAccess({ role: 'waiter_host', resource: 'finance', action: 'approve' }), false);

  const granted = canAccess({
    role: 'waiter_host',
    resource: 'finance',
    action: 'read',
    userEmail: 'host@maisonvalmont.example',
    branchId: 'paris-flagship',
    grants: [
      {
        id: 'g1',
        userEmail: 'host@maisonvalmont.example',
        resource: 'finance',
        action: 'read',
        branchId: 'paris-flagship',
        expiresAt: '2099-01-01T00:00:00Z',
      },
    ],
  });
  assert.equal(granted, true);
});

test('hospitality booking overlap, nights, promo discount, ICS, and QR math', () => {
  assert.equal(calculateNights('2026-12-10', '2026-12-13'), 3);

  const existing = [
    {
      id: 'b1',
      tenantId: 'valmont-group',
      branchId: 'paris-flagship',
      roomId: 'room-penthouse-401',
      roomName: 'Penthouse',
      guestName: 'Test',
      guestEmail: 't@example.com',
      checkIn: '2026-12-01',
      checkOut: '2026-12-04',
      guestsCount: 2,
      ratePlanId: 'rp-flex',
      extras: [],
      earlyCheckIn: false,
      lateCheckOut: false,
      subtotalCents: 100000,
      taxesCents: 10000,
      totalCents: 110000,
      status: 'confirmed' as const,
      confirmationCode: 'MV-1',
      folio: [],
      createdAt: '2026-11-01T00:00:00Z',
    },
  ];
  assert.equal(hasBookingOverlap('room-penthouse-401', '2026-12-02', '2026-12-05', existing), true);
  assert.equal(hasBookingOverlap('room-penthouse-401', '2026-12-04', '2026-12-07', existing), false);

  const discount = evaluateOfferDiscount(
    {
      id: 'o1',
      tenantId: 'valmont-group',
      code: 'AUTUMN10',
      title: '10% Off',
      subtitle: 'Test',
      domain: 'dining',
      discountType: 'percent',
      discountValue: 10,
      minSpendCents: 5000,
      validUntil: '2099-01-01T00:00:00Z',
      isFlashSale: false,
      active: true,
      image: '/images/dining-signature.jpg',
    },
    10000
  );
  assert.equal(discount, 1000);

  const totals = calculateOrderTotals({
    subtotalCents: 10000,
    discountCents: 1000,
    vatRatePercent: 10,
    serviceChargePercent: 5,
    tipCents: 1000,
    splitWays: 2,
  });
  assert.equal(totals.totalCents, 11350);
  assert.equal(totals.perGuestCents, 5675);

  const ics = buildReservationIcs({
    id: 'RES-1',
    title: 'Dinner',
    location: 'Paris',
    date: '2026-12-10',
    timeSlot: '19:30',
    description: 'Table T-01',
  });
  assert.match(ics, /BEGIN:VCALENDAR/);
  assert.match(ics, /DTSTART:20261210T193000/);

  const qr = generateDeterministicQrMatrix('https://maisonvalmont.example/menu');
  assert.equal(qr.length, 21);
  assert.equal(qr[0].length, 21);
});

test('security helpers sanitize HTML, mask PII, and enforce client rate limit', () => {
  assert.equal(sanitizePlainText('<script>alert(1)</script>'), '&lt;script&gt;alert(1)&lt;/script&gt;');
  assert.equal(maskEmail('camille@example.com'), 'ca*****@example.com');
  assert.equal(maskPhone('+33612345678'), '+33 •••• 678');

  const key = 'test_rate_' + Date.now();
  assert.equal(checkClientRateLimit(key, 2, 10_000).allowed, true);
  assert.equal(checkClientRateLimit(key, 2, 10_000).allowed, true);
  assert.equal(checkClientRateLimit(key, 2, 10_000).allowed, false);
});

test('MockDataProvider passes schema validation and adapter contract tests', async () => {
  const provider = new MockDataProvider();
  const menuRes = await provider.menu.list({ branchId: 'paris-flagship' });
  assert.ok(menuRes.items.length >= 5);
  MenuItemSchema.parse(menuRes.items[0]);

  const orderRes = await provider.orders.list();
  OrderSchema.parse(orderRes.items[0]);

  const contractResults = await runAdapterContractTests(provider);
  assert.equal(contractResults.every((r) => r.passed), true);
});

import crypto from 'node:crypto';
import {
  PROPRIETARY_METADATA,
  computeBuildFingerprint,
  verifyCommercialLicense,
} from '../shared/lib/ip-protection';

test('IP protection metadata uses legal placeholders and deterministic build fingerprinting', () => {
  assert.equal(PROPRIETARY_METADATA.owner, '[OWNER_LEGAL_NAME]');
  assert.equal(PROPRIETARY_METADATA.productName, '[PRODUCT_NAME]');
  assert.equal(PROPRIETARY_METADATA.copyrightYear, '[YEAR]');
  assert.equal(PROPRIETARY_METADATA.contactEmail, '[CONTACT_EMAIL]');
  assert.equal(PROPRIETARY_METADATA.jurisdiction, '[JURISDICTION]');
  assert.equal(PROPRIETARY_METADATA.licenseReference, 'SEE LICENSE IN LICENSE');

  const fpA = computeBuildFingerprint();
  const fpB = computeBuildFingerprint();
  assert.match(fpA, /^[a-f0-9]{16}$/);
  assert.equal(fpA, fpB);
});

test('commercial license verifier handles evaluation, valid HMAC token, tampering, and expiry', () => {
  const evalMode = verifyCommercialLicense(undefined, undefined, false);
  assert.equal(evalMode.valid, true);
  assert.equal(evalMode.mode, 'unrestricted_eval');

  const missingSecret = verifyCommercialLicense(undefined, 'signing-secret', true);
  assert.equal(missingSecret.valid, false);
  assert.equal(missingSecret.mode, 'enforced_invalid');

  const secret = 'unit-test-hmac-secret-2026';
  const payloadValid = Buffer.from(
    JSON.stringify({ tenant: 'valmont-test', expiresAt: '2099-01-01T00:00:00Z' }),
    'utf8'
  ).toString('base64url');
  const sigValid = crypto.createHmac('sha256', secret).update(payloadValid).digest('hex');
  const validResult = verifyCommercialLicense(`LIC.${payloadValid}.${sigValid}`, secret, true);
  assert.equal(validResult.valid, true);
  assert.equal(validResult.mode, 'enforced_verified');
  assert.equal(validResult.tenant, 'valmont-test');

  const tampered = verifyCommercialLicense(`LIC.${payloadValid}.${'0'.repeat(64)}`, secret, true);
  assert.equal(tampered.valid, false);
  assert.equal(tampered.mode, 'enforced_invalid');

  const payloadExpired = Buffer.from(
    JSON.stringify({ tenant: 'valmont-test', expiresAt: '2020-01-01T00:00:00Z' }),
    'utf8'
  ).toString('base64url');
  const sigExpired = crypto.createHmac('sha256', secret).update(payloadExpired).digest('hex');
  const expiredResult = verifyCommercialLicense(`LIC.${payloadExpired}.${sigExpired}`, secret, true);
  assert.equal(expiredResult.valid, false);
  assert.equal(expiredResult.mode, 'enforced_invalid');
});

