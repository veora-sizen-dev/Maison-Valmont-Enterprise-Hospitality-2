/*
 * Copyright (c) [YEAR] [OWNER_LEGAL_NAME]. All rights reserved.
 * Licensed under the Proprietary Commercial License (SEE LICENSE IN LICENSE).
 */
import { NextRequest, NextResponse } from 'next/server';
import { verifyBearerToken } from '../../../../shared/firebase/admin-auth';
import { getAdminRoleFromFirestore } from '../../../../shared/firebase/firestore-rest';

export async function POST(req: NextRequest) {
  const identity = await verifyBearerToken(req);
  if (!identity) {
    return NextResponse.json(
      { verified: false, error: 'Invalid or missing Bearer token' },
      { status: 401 }
    );
  }

  let role: string | null = null;
  if (identity.emailVerified) {
    try {
      role = await getAdminRoleFromFirestore(identity.uid, identity.token);
    } catch {
      role = null;
    }
  }

  return NextResponse.json({
    verified: true,
    uid: identity.uid,
    email: identity.email,
    emailVerified: identity.emailVerified,
    role: role || 'loyalty_member',
    isAdmin: Boolean(role),
  });
}
