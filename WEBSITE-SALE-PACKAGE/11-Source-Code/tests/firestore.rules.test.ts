/*
 * Copyright (c) [YEAR] [OWNER_LEGAL_NAME]. All rights reserved.
 * Licensed under the Proprietary Commercial License (SEE LICENSE IN LICENSE).
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {
  initializeTestEnvironment,
  assertFails,
  assertSucceeds,
  type RulesTestEnvironment,
} from '@firebase/rules-unit-testing';
import { doc, getDoc, setDoc, updateDoc, writeBatch, serverTimestamp } from 'firebase/firestore';

const root = process.cwd();
const rules = fs.readFileSync(path.join(root, 'firestore.rules'), 'utf8');

let testEnv: RulesTestEnvironment;

test.before(async () => {
  if (!process.env.FIRESTORE_EMULATOR_HOST && !process.env.FIREBASE_EMULATOR_HUB) {
    throw new Error(
      'Firestore Emulator is required. Execute via: npx firebase emulators:exec --only firestore "npx tsx --test tests/firestore.rules.test.ts"'
    );
  }
  testEnv = await initializeTestEnvironment({
    projectId: 'valmont-rules-test',
    firestore: {
      rules,
    },
  });
});

test.after(async () => {
  if (testEnv) {
    await testEnv.cleanup();
  }
});

test.beforeEach(async () => {
  await testEnv.clearFirestore();
});

test('unauthenticated and unverified users cannot read or write PII collections', async () => {
  const unauthed = testEnv.unauthenticatedContext().firestore();
  const unverified = testEnv
    .authenticatedContext('user-unverified', { email: 'unverified@example.com', email_verified: false })
    .firestore();

  await assertFails(getDoc(doc(unauthed, 'users/user-unverified')));
  await assertFails(getDoc(doc(unauthed, 'orders/ord-1')));
  await assertFails(
    setDoc(doc(unverified, 'users/user-unverified'), {
      id: 'user-unverified',
      tenantId: 'valmont-group',
      fullName: 'Unverified Guest',
      role: 'customer',
      loyaltyTier: 'Explorer',
      loyaltyPoints: 0,
      preferredLocale: 'en',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    })
  );
});

test('verified users cannot self-escalate role or inflate loyaltyPoints in /users/{uid}', async () => {
  const verified = testEnv
    .authenticatedContext('guest-1', { email: 'guest1@example.com', email_verified: true })
    .firestore();

  await assertFails(
    setDoc(doc(verified, 'users/guest-1'), {
      id: 'guest-1',
      tenantId: 'valmont-group',
      fullName: 'Escalation Attempt',
      role: 'tenant_owner',
      loyaltyTier: 'Explorer',
      loyaltyPoints: 0,
      preferredLocale: 'en',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    })
  );

  await assertSucceeds(
    setDoc(doc(verified, 'users/guest-1'), {
      id: 'guest-1',
      tenantId: 'valmont-group',
      fullName: 'Verified Guest',
      role: 'customer',
      loyaltyTier: 'Explorer',
      loyaltyPoints: 0,
      preferredLocale: 'en',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    })
  );

  await assertFails(
    updateDoc(doc(verified, 'users/guest-1'), {
      loyaltyPoints: 5000,
      updatedAt: serverTimestamp(),
    })
  );
});

test('atomic one-time bootstrap lock grants tenant_owner once and blocks second caller', async () => {
  const firstOwnerCtx = testEnv.authenticatedContext('owner-1', {
    email: 'owner1@example.com',
    email_verified: true,
  });
  const secondCallerCtx = testEnv.authenticatedContext('owner-2', {
    email: 'owner2@example.com',
    email_verified: true,
  });

  // Writing admins without system/bootstrap lock must fail
  await assertFails(
    setDoc(doc(firstOwnerCtx.firestore(), 'admins/owner-1'), {
      uid: 'owner-1',
      email: 'owner1@example.com',
      role: 'tenant_owner',
      tenantId: 'valmont-group',
      active: true,
      grantedAt: serverTimestamp(),
    })
  );

  // Atomic commit of admins/owner-1 + system/bootstrap succeeds once
  const batch1 = writeBatch(firstOwnerCtx.firestore());
  batch1.set(doc(firstOwnerCtx.firestore(), 'admins/owner-1'), {
    uid: 'owner-1',
    email: 'owner1@example.com',
    role: 'tenant_owner',
    tenantId: 'valmont-group',
    active: true,
    grantedAt: serverTimestamp(),
  });
  batch1.set(doc(firstOwnerCtx.firestore(), 'system/bootstrap'), {
    id: 'bootstrap',
    tenantId: 'valmont-group',
    initialized: true,
    createdAt: serverTimestamp(),
  });
  await assertSucceeds(batch1.commit());

  // Second user attempting bootstrap after lock exists must fail
  const batch2 = writeBatch(secondCallerCtx.firestore());
  batch2.set(doc(secondCallerCtx.firestore(), 'admins/owner-2'), {
    uid: 'owner-2',
    email: 'owner2@example.com',
    role: 'tenant_owner',
    tenantId: 'valmont-group',
    active: true,
    grantedAt: serverTimestamp(),
  });
  batch2.set(doc(secondCallerCtx.firestore(), 'system/bootstrap'), {
    id: 'bootstrap',
    tenantId: 'valmont-group',
    initialized: true,
    createdAt: serverTimestamp(),
  });
  await assertFails(batch2.commit());
});

test('orders enforce ownerUid isolation and non-admin updates can only cancel open orders', async () => {
  await testEnv.withSecurityRulesDisabled(async (ctx) => {
    await setDoc(doc(ctx.firestore(), 'orders/ord-100'), {
      id: 'ord-100',
      ownerUid: 'guest-a',
      tenantId: 'valmont-group',
      branchId: 'paris-flagship',
      customerName: 'Guest A',
      channel: 'pickup',
      status: 'received',
      items: [{ menuItemId: 'm1', name: 'Dish', quantity: 1, unitPriceCents: 2400 }],
      subtotalCents: 2400,
      taxCents: 240,
      totalCents: 2640,
      currency: 'USD',
      createdAt: serverTimestamp(),
    });
  });

  const guestB = testEnv
    .authenticatedContext('guest-b', { email: 'b@example.com', email_verified: true })
    .firestore();
  const guestA = testEnv
    .authenticatedContext('guest-a', { email: 'a@example.com', email_verified: true })
    .firestore();

  await assertFails(getDoc(doc(guestB, 'orders/ord-100')));
  await assertSucceeds(getDoc(doc(guestA, 'orders/ord-100')));

  // Guest A cannot mark own order completed, but can cancel it
  await assertFails(
    updateDoc(doc(guestA, 'orders/ord-100'), {
      status: 'completed',
      updatedAt: serverTimestamp(),
    })
  );
  await assertSucceeds(
    updateDoc(doc(guestA, 'orders/ord-100'), {
      status: 'cancelled',
      updatedAt: serverTimestamp(),
    })
  );
  // Once cancelled (terminal state), guest A cannot change it again
  await assertFails(
    updateDoc(doc(guestA, 'orders/ord-100'), {
      status: 'cancelled',
      updatedAt: serverTimestamp(),
    })
  );

  assert.ok(true);
});
