'use client';
/*
 * Copyright (c) [YEAR] [OWNER_LEGAL_NAME]. All rights reserved.
 * Licensed under the Proprietary Commercial License (SEE LICENSE IN LICENSE).
 */

import React, { useEffect } from 'react';

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error('[GlobalError]', error?.digest || error?.message || 'Unexpected error');
  }, [error]);

  return (
    <html lang="en">
      <body className="min-h-screen bg-[#FAF9F7] text-[#161514] flex items-center justify-center p-6">
        <div className="max-w-md w-full rounded-2xl border border-stone-200 bg-white p-8 space-y-4 text-center shadow-sm">
          <p className="text-xs font-mono uppercase tracking-wider text-stone-500">Application Recovery</p>
          <h1 className="text-2xl font-semibold">Something went wrong</h1>
          <p className="text-sm text-stone-600">
            An unexpected runtime error occurred. You can retry loading the application safely.
          </p>
          <button
            type="button"
            onClick={() => reset()}
            className="inline-flex items-center justify-center rounded-lg bg-[#1B4D3E] text-white px-5 py-2.5 text-sm font-medium hover:opacity-90"
          >
            Reload View
          </button>
        </div>
      </body>
    </html>
  );
}
