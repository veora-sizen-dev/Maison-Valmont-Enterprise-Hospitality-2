/*
 * Copyright (c) [YEAR] [OWNER_LEGAL_NAME]. All rights reserved.
 * Licensed under the Proprietary Commercial License (SEE LICENSE IN LICENSE).
 */
import { NextRequest, NextResponse } from 'next/server';

const NO_STORE_PREFIXES = ['/api', '/admin', '/account'];

export function middleware(req: NextRequest) {
  const requestId = req.headers.get('x-request-id')?.trim() || crypto.randomUUID();
  const requestHeaders = new Headers(req.headers);
  requestHeaders.delete('x-middleware-subrequest');
  requestHeaders.set('x-request-id', requestId);

  const res = NextResponse.next({
    request: { headers: requestHeaders },
  });

  res.headers.set('x-request-id', requestId);

  const { pathname } = req.nextUrl;
  if (NO_STORE_PREFIXES.some((prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`))) {
    res.headers.set('Cache-Control', 'no-store, no-cache, must-revalidate, private');
  }

  return res;
}

export const config = {
  matcher: ['/((?!_next/static|_next/image|favicon.ico|images/|pwa-).*)'],
};
