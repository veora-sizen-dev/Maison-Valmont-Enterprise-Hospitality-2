'use client';
/*
 * Copyright (c) [YEAR] [OWNER_LEGAL_NAME]. All rights reserved.
 * Licensed under the Proprietary Commercial License (SEE LICENSE IN LICENSE).
 */

import React, { useEffect, useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import { ArrowRight, Search, X } from 'lucide-react';
import { useDomainQuery, usePlatformData } from '../../shared/api/dal/PlatformDataProvider';
import { MenuItem, Room } from '../../shared/api/contracts/schemas';

interface CommandPaletteProps {
  open: boolean;
  onClose: () => void;
}

const STATIC_ROUTES = [
  { label: 'Culinary Menu & Ordering', href: '/menu', section: 'Dining' },
  { label: 'Table Reservations & Floor Map', href: '/reservations', section: 'Dining' },
  { label: 'Suites, Rooms & 360° Tours', href: '/rooms', section: 'Hotel' },
  { label: 'Spa, Events & Concierge Services', href: '/services', section: 'Hotel' },
  { label: 'Seasonal Offers & Gift Cards', href: '/offers', section: 'Offers' },
  { label: 'About, Chef Team & Journal', href: '/about', section: 'Editorial' },
  { label: 'Events & Branch Locator', href: '/events', section: 'Location' },
  { label: 'Guest Account & Loyalty Portal', href: '/account', section: 'Account' },
  { label: 'Operations & Admin Console', href: '/admin', section: 'Operations' },
];

export function CommandPalette({ open, onClose }: CommandPaletteProps) {
  const router = useRouter();
  const [query, setQuery] = useState('');
  const { branchId } = usePlatformData();
  const { data: menu } = useDomainQuery<MenuItem>('menu', { branchId });
  const { data: rooms } = useDomainQuery<Room>('rooms', { branchId });

  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        if (open) onClose();
      } else if (e.key === 'Escape' && open) {
        onClose();
      }
    };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, [open, onClose]);

  const results = useMemo(() => {
    const q = query.trim().toLowerCase();
    const routeMatches = STATIC_ROUTES.filter(
      (r) => !q || r.label.toLowerCase().includes(q) || r.section.toLowerCase().includes(q)
    ).map((r) => ({ id: r.href, title: r.label, subtitle: r.section, href: r.href }));

    const dishMatches = menu
      .filter((m) => !q || m.name.toLowerCase().includes(q) || m.category.toLowerCase().includes(q))
      .slice(0, 4)
      .map((m) => ({ id: m.id, title: m.name, subtitle: `Dish · ${m.category}`, href: `/menu?dish=${m.id}` }));

    const roomMatches = rooms
      .filter((r) => !q || r.name.toLowerCase().includes(q) || r.category.toLowerCase().includes(q))
      .slice(0, 4)
      .map((r) => ({ id: r.id, title: r.name, subtitle: `Suite · ${r.category}`, href: `/rooms?room=${r.id}` }));

    return [...routeMatches, ...dishMatches, ...roomMatches].slice(0, 10);
  }, [query, menu, rooms]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center bg-black/50 pt-20 px-4"
      role="dialog"
      aria-modal="true"
      aria-label="Global Search and Command Palette"
    >
      <div className="w-full max-w-xl rounded-xl bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-800 shadow-2xl overflow-hidden">
        <div className="flex items-center gap-3 px-4 py-3 border-b border-stone-200 dark:border-stone-800">
          <Search className="w-4 h-4 text-stone-400" aria-hidden="true" />
          <input
            type="text"
            autoFocus
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search dishes, suites, branches, or console tools..."
            aria-label="Search platform"
            className="flex-1 bg-transparent text-sm outline-none"
          />
          <button type="button" onClick={onClose} aria-label="Close search palette" className="p-1 text-stone-400 hover:text-stone-700">
            <X className="w-4 h-4" />
          </button>
        </div>
        <div className="max-h-80 overflow-y-auto divide-y divide-stone-100 dark:divide-stone-800">
          {results.length === 0 ? (
            <p className="p-6 text-center text-sm text-stone-500">No matching results found.</p>
          ) : (
            results.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  router.push(item.href);
                  onClose();
                }}
                className="w-full flex items-center justify-between px-4 py-3 text-start hover:bg-stone-50 dark:hover:bg-stone-800/70 transition-colors"
              >
                <div>
                  <p className="text-sm font-medium">{item.title}</p>
                  <p className="text-xs text-stone-500 dark:text-stone-400">{item.subtitle}</p>
                </div>
                <ArrowRight className="w-3.5 h-3.5 text-stone-400 rtl:rotate-180" aria-hidden="true" />
              </button>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
