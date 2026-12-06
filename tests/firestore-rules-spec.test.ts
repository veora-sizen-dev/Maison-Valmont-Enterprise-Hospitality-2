/*
 * Copyright (c) [YEAR] [OWNER_LEGAL_NAME]. All rights reserved.
 * Licensed under the Proprietary Commercial License (SEE LICENSE IN LICENSE).
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

const root = process.cwd();
const blueprint = JSON.parse(fs.readFileSync(path.join(root, 'firebase-blueprint.json'), 'utf8'));
const rules = fs.readFileSync(path.join(root, 'firestore.rules'), 'utf8');
const bootstrapRoute = fs.readFileSync(path.join(root, 'app/api/admin/bootstrap/route.ts'), 'utf8');

function walkFiles(dir: string): string[] {
  const out: string[] = [];
  if (!fs.existsSync(dir)) return out;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      out.push(...walkFiles(full));
    } else if (/\.(ts|tsx|js|mjs|json|rules|md)$/i.test(entry.name)) {
      out.push(full);
    }
  }
  return out;
}

test('firestore.rules enforces zero-trust default deny, email verification, and zero personal emails', () => {
  assert.match(rules, /match \/{document=\*\*}\s*\{\s*allow read, write: if false;/);
  assert.match(rules, /request\.auth != null && request\.auth\.token\.email_verified == true/);
  assert.match(rules, /function isValidId\(id\)/);
  assert.match(rules, /id\.matches\('\^\[a-zA-Z0-9_\\\\-\]\+\$'\)/);
  assert.equal(/newclothesstyle1/i.test(rules), false, 'firestore.rules must not contain personal emails');
  assert.match(rules, /match \/system\/bootstrap/);
  assert.match(rules, /!exists\(\/databases\/\$\(database\)\/documents\/system\/bootstrap\)/);
  assert.match(rules, /existsAfter\(\/databases\/\$\(database\)\/documents\/admins\/\$\(request\.auth\.uid\)\)/);
});

test('no personal identity remains across application source, routes, rules, or schemas', () => {
  const sourceRoots = ['app', 'shared', 'features', 'widgets'].map((d) => path.join(root, d));
  const files = [
    path.join(root, 'firestore.rules'),
    path.join(root, 'firebase-blueprint.json'),
    ...sourceRoots.flatMap((dir) => walkFiles(dir)),
  ];

  for (const file of files) {
    const content = fs.readFileSync(file, 'utf8');
    assert.equal(
      /newclothesstyle1/i.test(content),
      false,
      `Found personal email reference in ${path.relative(root, file)}`
    );
  }

  assert.match(bootstrapRoute, /ADMIN_BOOTSTRAP_SECRET/);
  assert.match(bootstrapRoute, /system\/bootstrap/);
  assert.match(bootstrapRoute, /timingSafeMatch/);
});

test('every collection in firebase-blueprint.json has explicit match rules', () => {
  const firestorePaths = Object.keys(blueprint.firestore);
  assert.equal(firestorePaths.length, 31);

  for (const collectionPath of firestorePaths) {
    if (collectionPath === '/system/bootstrap') {
      assert.ok(rules.includes('match /system/bootstrap'), 'Missing match block for /system/bootstrap');
      continue;
    }
    const cleanMatch = collectionPath.replace(/\{[^}]+\}/g, '');
    const collectionName = cleanMatch.split('/').filter(Boolean)[0];
    assert.ok(
      rules.includes(`match /${collectionName}/{`),
      `Missing match block for /${collectionName} in firestore.rules`
    );
  }
});

test('user-owned PII & operational collections enforce strict ownerUid isolation and terminal locks', () => {
  const userOwnedCollections = [
    'orders',
    'table_reservations',
    'room_bookings',
    'payments',
    'concierge_requests',
    'concierge_threads',
    'gift_vouchers',
    'bundle_quotes',
    'event_rsvps',
    'contact_inquiries',
    'job_applications',
    'erasure_requests',
  ];

  for (const col of userOwnedCollections) {
    const blockStart = rules.indexOf(`match /${col}/{`);
    assert.ok(blockStart !== -1, `Missing ${col}`);
    const block = rules.slice(blockStart, blockStart + 900);
    assert.match(block, /existing\(\)\.ownerUid == request\.auth\.uid/, `${col} list rule must filter by ownerUid`);
    assert.match(block, /incoming\(\)\.ownerUid == request\.auth\.uid/, `${col} create rule must pin ownerUid`);
  }

  assert.match(rules, /!\(existing\(\)\.status in \['completed', 'cancelled'\]\)/);
  assert.match(rules, /!\(existing\(\)\.status in \['checked_out', 'cancelled'\]\)/);
});

test('no self-escalation in /users/{userId} and atomic one-time bootstrap in /admins/{adminId}', () => {
  assert.match(rules, /incoming\(\)\.role in \['customer', 'loyalty_member'\] && incoming\(\)\.loyaltyPoints == 0/);
  assert.match(rules, /incoming\(\)\.role == existing\(\)\.role/);
  assert.match(rules, /match \/admins\/\{adminId\}[\s\S]*allow update: if isSuperAdmin\(\)/);
  assert.match(rules, /match \/admins\/\{adminId\}[\s\S]*incoming\(\)\.role == 'tenant_owner'/);
  assert.match(rules, /match \/admins\/\{adminId\}[\s\S]*existsAfter\(\/databases\/\$\(database\)\/documents\/system\/bootstrap\)/);
});

test('audit_logs and webhook_events are strictly protected and public catalog enforces resource == null safety', () => {
  assert.match(rules, /match \/audit_logs\/\{logId\}[\s\S]*allow update, delete: if false;/);
  assert.match(rules, /match \/webhook_events\/\{eventId\}[\s\S]*allow get, list: if hasFinanceRole\(\);/);
  assert.match(rules, /match \/webhook_events\/\{eventId\}[\s\S]*allow delete: if false;/);
  assert.match(rules, /match \/test\/connection[\s\S]*allow get: if isSignedIn\(\) \|\| resource == null;/);
  assert.match(rules, /match \/menu_items\/\{itemId\}[\s\S]*\(resource == null \|\| isValidBranchId\(existing\(\)\.tenantId\)\)/);
});
