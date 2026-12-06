/*
 * Copyright (c) [YEAR] [OWNER_LEGAL_NAME]. All rights reserved.
 * Licensed under the Proprietary Commercial License (SEE LICENSE IN LICENSE).
 */
import Link from 'next/link';

export default function NotFound() {
  return (
    <section className="max-w-3xl mx-auto px-6 py-24 text-center space-y-6">
      <p className="text-xs font-mono text-stone-500">404 · Page Not Found</p>
      <h1 className="font-display text-4xl sm:text-5xl font-semibold text-balance">
        This salon or suite could not be located.
      </h1>
      <p className="text-sm text-stone-600 dark:text-stone-400 max-w-md mx-auto">
        Return to our main hospitality house to explore seasonal menus, suite availability, or table reservations.
      </p>
      <div className="flex items-center justify-center gap-4 pt-2">
        <Link
          href="/"
          className="rounded-lg bg-[var(--mv-accent)] text-white px-5 py-2.5 text-sm font-medium"
        >
          Return Home
        </Link>
        <Link
          href="/menu"
          className="rounded-lg border border-stone-300 dark:border-stone-700 px-5 py-2.5 text-sm font-medium"
        >
          Browse Menu
        </Link>
      </div>
    </section>
  );
}
