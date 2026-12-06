'use client';
/*
 * Copyright (c) [YEAR] [OWNER_LEGAL_NAME]. All rights reserved.
 * Licensed under the Proprietary Commercial License (SEE LICENSE IN LICENSE).
 */

import React from 'react';

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <section className="max-w-2xl mx-auto px-6 py-24 text-center space-y-5">
      <p className="text-xs font-mono text-red-600 dark:text-red-400">Error Boundary</p>
      <h1 className="font-display text-3xl font-semibold">We encountered an unexpected interruption.</h1>
      <p className="text-sm text-stone-600 dark:text-stone-400">
        {error.message || 'An error occurred while rendering this view.'}
      </p>
      <button
        type="button"
        onClick={reset}
        className="rounded-lg bg-[var(--mv-accent)] text-white px-5 py-2.5 text-sm font-medium"
      >
        Try Again
      </button>
    </section>
  );
}
