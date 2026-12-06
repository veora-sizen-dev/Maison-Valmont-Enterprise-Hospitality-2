/*
 * Copyright (c) [YEAR] [OWNER_LEGAL_NAME]. All rights reserved.
 * Licensed under the Proprietary Commercial License (SEE LICENSE IN LICENSE).
 */
import { NextResponse } from 'next/server';
import { FIRESTORE_DATABASE_ID, FIREBASE_PROJECT_ID } from '../../../shared/firebase/client';
import { checkFirestoreHealth } from '../../../shared/firebase/firestore-rest';
import {
  PROPRIETARY_METADATA,
  computeBuildFingerprint,
  verifyCommercialLicense,
} from '../../../shared/lib/ip-protection';

export async function GET() {
  const firestore = await checkFirestoreHealth();
  const license = verifyCommercialLicense();

  return NextResponse.json(
    {
      ok: firestore.reachable && license.valid,
      service: 'enterprise-hospitality-platform',
      version: PROPRIETARY_METADATA.version,
      fingerprint: computeBuildFingerprint(),
      projectId: FIREBASE_PROJECT_ID,
      databaseId: FIRESTORE_DATABASE_ID,
      firestoreReachable: firestore.reachable,
      firestoreLatencyMs: firestore.latencyMs,
      stripeConfigured: Boolean(process.env.STRIPE_SECRET_KEY),
      emailConfigured: Boolean(process.env.RESEND_API_KEY),
      licenseMode: license.mode,
      timestamp: new Date().toISOString(),
    },
    { status: firestore.reachable ? 200 : 503 }
  );
}
