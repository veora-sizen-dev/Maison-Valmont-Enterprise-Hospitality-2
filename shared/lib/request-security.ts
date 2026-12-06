/*
 * Copyright (c) [YEAR] [OWNER_LEGAL_NAME]. All rights reserved.
 * Licensed under the Proprietary Commercial License (SEE LICENSE IN LICENSE).
 */
import { NextRequest } from 'next/server';

export function verifyTrustedOrigin(req: NextRequest): { ok: boolean; reason?: string } {
  const origin = req.headers.get('origin');
  if (!origin) {
    // Non-browser or same-origin fetch without Origin header
    return { ok: true };
  }

  const host = req.headers.get('x-forwarded-host') || req.headers.get('host');
  const allowedEnv = process.env.ALLOWED_ORIGIN?.split(',').map((s) => s.trim()).filter(Boolean) || [];

  try {
    const originUrl = new URL(origin);
    if (host && originUrl.host === host) {
      return { ok: true };
    }
    if (allowedEnv.includes(origin) || allowedEnv.includes(originUrl.origin)) {
      return { ok: true };
    }
    const appUrl = process.env.APP_URL;
    if (appUrl && new URL(appUrl).origin === originUrl.origin) {
      return { ok: true };
    }
  } catch {
    return { ok: false, reason: 'Malformed Origin header' };
  }

  return { ok: false, reason: `Untrusted origin: ${origin}` };
}
