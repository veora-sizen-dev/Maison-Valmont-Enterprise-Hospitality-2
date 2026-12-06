/*
 * Copyright (c) [YEAR] [OWNER_LEGAL_NAME]. All rights reserved.
 * Licensed under the Proprietary Commercial License (SEE LICENSE IN LICENSE).
 */
import { NextRequest, NextResponse } from 'next/server';
import { checkFirestoreHealth } from '../../../shared/firebase/firestore-rest';
import {
  checkPermissibleUseGate,
  computeBuildFingerprint,
  verifyCommercialLicense,
} from '../../../shared/lib/ip-protection';

export async function GET(req: NextRequest) {
  const firestore = await checkFirestoreHealth();
  const license = verifyCommercialLicense();
  const permissibleUse = checkPermissibleUseGate();
  const telemetryMode = req.nextUrl.searchParams.get('telemetry') === '1';

  const ready = firestore.reachable && license.valid && permissibleUse.allowed;
  return NextResponse.json(
    {
      ready,
      checks: {
        firestore: firestore.reachable ? 'ok' : 'unavailable',
        license: license.valid ? license.mode : 'invalid',
        permissibleUseGate: permissibleUse.allowed ? permissibleUse.mode : 'unaccepted',
        stripe: Boolean(process.env.STRIPE_SECRET_KEY) ? 'configured' : 'unconfigured',
        resend: Boolean(process.env.RESEND_API_KEY) ? 'configured' : 'unconfigured',
      },
      fingerprint: computeBuildFingerprint(),
      timestamp: new Date().toISOString(),
    },
    { status: ready || telemetryMode ? 200 : 503 }
  );
}
