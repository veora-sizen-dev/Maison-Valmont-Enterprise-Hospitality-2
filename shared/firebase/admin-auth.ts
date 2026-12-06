/*
 * Copyright (c) [YEAR] [OWNER_LEGAL_NAME]. All rights reserved.
 * Licensed under the Proprietary Commercial License (SEE LICENSE IN LICENSE).
 */
import { getApp, getApps, initializeApp } from 'firebase-admin/app';
import { getAuth } from 'firebase-admin/auth';
import type { NextRequest } from 'next/server';
import firebaseConfig from '../../firebase-applet-config.json';

const isPlaceholderProjectId = (v?: string) => {
  const trimmed = v?.trim() || '';
  return !trimmed || trimmed === 'your-firebase-project-id' || trimmed === 'remixed-project-id';
};

const projectId =
  (!isPlaceholderProjectId(process.env.FIREBASE_PROJECT_ID)
    ? process.env.FIREBASE_PROJECT_ID!.trim()
    : undefined) ||
  (!isPlaceholderProjectId(process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID)
    ? process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID!.trim()
    : undefined) ||
  firebaseConfig.projectId;

function getAdminAuth() {
  const app = getApps().length > 0 ? getApp() : initializeApp({ projectId });
  return getAuth(app);
}

export interface VerifiedTokenIdentity {
  uid: string;
  email: string;
  emailVerified: boolean;
  name?: string;
  token: string;
}

export function extractBearerToken(req: NextRequest): string | null {
  const header = req.headers.get('authorization');
  if (!header || !header.startsWith('Bearer ')) return null;
  const token = header.slice('Bearer '.length).trim();
  if (!token || token.length < 20) return null;
  return token;
}

export async function verifyBearerToken(
  req: NextRequest
): Promise<VerifiedTokenIdentity | null> {
  const token = extractBearerToken(req);
  if (!token) return null;
  try {
    const decoded = await getAdminAuth().verifyIdToken(token);
    return {
      uid: decoded.uid,
      email: decoded.email || '',
      emailVerified: Boolean(decoded.email_verified),
      name: typeof decoded.name === 'string' ? decoded.name : undefined,
      token,
    };
  } catch {
    return null;
  }
}

const serverRateBuckets = new Map<string, { count: number; resetAt: number }>();

export function getClientIp(req: NextRequest): string {
  const fwd = req.headers.get('x-forwarded-for');
  if (fwd) return fwd.split(',')[0].trim();
  return req.headers.get('x-real-ip') || '127.0.0.1';
}

const MAX_RATE_BUCKETS = 2000;

function pruneRateBuckets(now: number): void {
  for (const [bucketKey, bucket] of serverRateBuckets.entries()) {
    if (now >= bucket.resetAt) {
      serverRateBuckets.delete(bucketKey);
    }
  }
  while (serverRateBuckets.size > MAX_RATE_BUCKETS) {
    const oldestKey = serverRateBuckets.keys().next().value;
    if (!oldestKey) break;
    serverRateBuckets.delete(oldestKey);
  }
}

export function checkServerRateLimit(
  key: string,
  maxRequests = 30,
  windowMs = 60_000
): { allowed: boolean; retryAfterSec: number } {
  const now = Date.now();
  if (serverRateBuckets.size > 500) {
    pruneRateBuckets(now);
  }
  const current = serverRateBuckets.get(key);
  if (!current || now >= current.resetAt) {
    serverRateBuckets.set(key, { count: 1, resetAt: now + windowMs });
    return { allowed: true, retryAfterSec: 0 };
  }
  if (current.count >= maxRequests) {
    return { allowed: false, retryAfterSec: Math.ceil((current.resetAt - now) / 1000) };
  }
  current.count += 1;
  return { allowed: true, retryAfterSec: 0 };
}
