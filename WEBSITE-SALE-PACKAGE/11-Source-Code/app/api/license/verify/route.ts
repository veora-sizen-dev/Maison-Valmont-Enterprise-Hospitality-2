/*
 * Copyright (c) [YEAR] [OWNER_LEGAL_NAME]. All rights reserved.
 * Licensed under the Proprietary Commercial License (SEE LICENSE IN LICENSE).
 */
import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { checkServerRateLimit, getClientIp } from '../../../../shared/firebase/admin-auth';
import { verifyCommercialLicense } from '../../../../shared/lib/ip-protection';
import { logInfo, logWarn } from '../../../../shared/lib/logger';
import { verifyTrustedOrigin } from '../../../../shared/lib/request-security';

const VerifyLicenseBodySchema = z.object({
  licenseKey: z.string().min(10).max(2048),
});

export async function GET(req: NextRequest) {
  const requestId = req.headers.get('x-request-id') || undefined;
  const result = verifyCommercialLicense();
  logInfo('license.status_checked', {
    requestId,
    mode: result.mode,
    valid: result.valid,
  });

  return NextResponse.json(
    {
      valid: result.valid,
      mode: result.mode,
      tenant: result.tenant ?? null,
      expiresAt: result.expiresAt ?? null,
      reason: result.reason ?? null,
    },
    { status: result.valid ? 200 : 403 }
  );
}

export async function POST(req: NextRequest) {
  const requestId = req.headers.get('x-request-id') || undefined;
  const originCheck = verifyTrustedOrigin(req);
  if (!originCheck.ok) {
    return NextResponse.json({ error: originCheck.reason || 'Untrusted origin' }, { status: 403 });
  }

  const ip = getClientIp(req);
  const rl = checkServerRateLimit(`license-verify:${ip}`, 20, 60_000);
  if (!rl.allowed) {
    return NextResponse.json(
      { error: 'Rate limit exceeded' },
      { status: 429, headers: { 'Retry-After': String(rl.retryAfterSec) } }
    );
  }

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: 'Invalid JSON payload' }, { status: 400 });
  }

  const parsed = VerifyLicenseBodySchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: 'Valid licenseKey field is required', issues: parsed.error.issues },
      { status: 400 }
    );
  }

  const result = verifyCommercialLicense(parsed.data.licenseKey, process.env.LICENSE_SIGNING_SECRET, true);
  if (!result.valid) {
    logWarn('license.verification_failed', { requestId, reason: result.reason });
  } else {
    logInfo('license.verification_succeeded', { requestId, tenant: result.tenant ?? 'unspecified' });
  }

  return NextResponse.json(
    {
      valid: result.valid,
      mode: result.mode,
      tenant: result.tenant ?? null,
      expiresAt: result.expiresAt ?? null,
      reason: result.reason ?? null,
    },
    { status: result.valid ? 200 : 403 }
  );
}
