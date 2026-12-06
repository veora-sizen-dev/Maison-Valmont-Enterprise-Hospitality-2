/*
 * Copyright (c) [YEAR] [OWNER_LEGAL_NAME]. All rights reserved.
 * Licensed under the Proprietary Commercial License (SEE LICENSE IN LICENSE).
 */

export default function Loading() {
  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-12 space-y-8 animate-pulse" aria-busy="true" aria-label="Loading page content">
      <div className="h-8 w-64 rounded-lg bg-stone-200 dark:bg-stone-800" />
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="h-44 rounded-xl bg-stone-200/80 dark:bg-stone-800/80" />
        <div className="h-44 rounded-xl bg-stone-200/80 dark:bg-stone-800/80" />
        <div className="h-44 rounded-xl bg-stone-200/80 dark:bg-stone-800/80" />
      </div>
    </div>
  );
}
