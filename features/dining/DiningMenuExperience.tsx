'use client';
/*
 * Copyright (c) [YEAR] [OWNER_LEGAL_NAME]. All rights reserved.
 * Licensed under the Proprietary Commercial License (SEE LICENSE IN LICENSE).
 */

import React, { useEffect, useMemo, useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import {
  Flame,
  Heart,
  Printer,
  QrCode,
  Scale,
  Search,
  Sparkles,
  Wine,
  X,
} from 'lucide-react';
import { useDomainQuery, usePlatformData } from '../../shared/api/dal/PlatformDataProvider';
import { useCart } from '../../shared/api/dal/CartProvider';
import { useAuth } from '../../shared/api/auth/AuthProvider';
import { useI18n } from '../../shared/i18n/I18nProvider';
import { DietaryTag, MealPeriod, MenuItem } from '../../shared/api/contracts/schemas';
import { generateDeterministicQrMatrix } from '../../shared/lib/hospitality-math';

interface CulinaryPairingResponse {
  pairingName: string;
  pairingType: string;
  tastingNotes: string;
  recommendedDishId: string | null;
  recommendedDishName: string | null;
  allergenSafetyNote: string;
  usage?: {
    callerDailyRemaining: number;
    callerDailyLimit: number;
  };
}

const MEAL_PERIODS: Array<{ id: 'all' | MealPeriod; label: string }> = [
  { id: 'all', label: 'All Periods' },
  { id: 'dinner', label: 'Dinner' },
  { id: 'tasting', label: 'Tasting Menu' },
  { id: 'happy_hour', label: 'Happy Hour' },
  { id: 'wine', label: 'Wine Cellar' },
  { id: 'desserts', label: 'Desserts' },
  { id: 'kids', label: 'Kids Menu' },
];

const DIETARY_OPTIONS: Array<{ id: DietaryTag; label: string }> = [
  { id: 'vegan', label: 'Vegan' },
  { id: 'vegetarian', label: 'Vegetarian' },
  { id: 'gluten_free', label: 'Gluten-Free' },
  { id: 'dairy_free', label: 'Dairy-Free' },
  { id: 'halal', label: 'Halal' },
  { id: 'nut_free', label: 'Nut-Free' },
];

export interface DiningMenuExperienceProps {
  initialMenu?: MenuItem[];
}

export function DiningMenuExperience({ initialMenu }: DiningMenuExperienceProps = {}) {
  const { branchId, activeBranch, featureFlags, pushToast } = usePlatformData();
  const { data: menu, loading, error, refetch } = useDomainQuery<MenuItem>(
    'menu',
    { branchId },
    { initialData: branchId === 'paris-flagship' ? initialMenu : undefined }
  );
  const {
    addItem,
    setCartOpen,
    favoriteDishIds,
    toggleFavoriteDish,
    compareDishIds,
    toggleCompareDish,
  } = useCart();
  const { money, locale, t } = useI18n();
  const { getIdToken } = useAuth();
  const searchParams = useSearchParams();

  const [period, setPeriod] = useState<'all' | MealPeriod>('all');
  const [category, setCategory] = useState<string>('All');
  const [search, setSearch] = useState('');
  const [dietaryFilters, setDietaryFilters] = useState<DietaryTag[]>([]);
  const [onlyFavorites, setOnlyFavorites] = useState(false);

  const [activeDish, setActiveDish] = useState<MenuItem | null>(null);
  const [selectedVariantIdx, setSelectedVariantIdx] = useState(0);
  const [selectedModifiers, setSelectedModifiers] = useState<string[]>([]);
  const [specialInstructions, setSpecialInstructions] = useState('');
  const [showQrModal, setShowQrModal] = useState(false);

  const [pairingOpen, setPairingOpen] = useState(false);
  const [pairingDishId, setPairingDishId] = useState<string>('');
  const [pairingAllergies, setPairingAllergies] = useState('');
  const [pairingPreference, setPairingPreference] = useState('');
  const [pairingLoading, setPairingLoading] = useState(false);
  const [pairingError, setPairingError] = useState<string | null>(null);
  const [pairingResult, setPairingResult] = useState<CulinaryPairingResponse | null>(null);

  const paramPeriod = searchParams.get('period');
  const paramQuery = searchParams.get('q');
  const paramDish = searchParams.get('dish');

  useEffect(() => {
    queueMicrotask(() => {
      if (paramPeriod && MEAL_PERIODS.some((p) => p.id === paramPeriod)) {
        setPeriod(paramPeriod as 'all' | MealPeriod);
      }
      if (paramQuery) {
        setSearch(paramQuery);
      }
    });
  }, [paramPeriod, paramQuery]);

  useEffect(() => {
    if (paramDish && menu.length > 0) {
      const found = menu.find((m) => m.id === paramDish);
      if (found) {
        queueMicrotask(() => setActiveDish(found));
      }
    }
  }, [paramDish, menu]);

  const categories = useMemo(
    () => ['All', ...Array.from(new Set(menu.map((m) => m.category)))],
    [menu]
  );

  const filtered = useMemo(() => {
    return menu.filter((item) => {
      if (period !== 'all' && item.mealPeriod !== period) return false;
      if (category !== 'All' && item.category !== category) return false;
      if (onlyFavorites && !favoriteDishIds.includes(item.id)) return false;
      if (dietaryFilters.length > 0 && !dietaryFilters.every((d) => item.dietaryTags.includes(d))) {
        return false;
      }
      if (search.trim()) {
        const q = search.toLowerCase();
        return (
          item.name.toLowerCase().includes(q) ||
          item.description.toLowerCase().includes(q) ||
          item.ingredients.some((ing) => ing.toLowerCase().includes(q))
        );
      }
      return true;
    });
  }, [menu, period, category, dietaryFilters, onlyFavorites, favoriteDishIds, search]);

  const compareItems = useMemo(
    () => menu.filter((m) => compareDishIds.includes(m.id)),
    [menu, compareDishIds]
  );

  const qrMatrix = useMemo(
    () => generateDeterministicQrMatrix(`https://maisonvalmont.example/menu?branch=${branchId}`),
    [branchId]
  );

  const openDishModal = (dish: MenuItem) => {
    setActiveDish(dish);
    setSelectedVariantIdx(0);
    setSelectedModifiers([]);
    setSpecialInstructions('');
  };

  const handleAddConfiguredDish = () => {
    if (!activeDish) return;
    const variant = activeDish.variants[selectedVariantIdx];
    const modSum = activeDish.modifiers
      .filter((m) => selectedModifiers.includes(m.name))
      .reduce((acc, m) => acc + m.priceCents, 0);
    const unitPriceCents = activeDish.priceCents + (variant?.priceDeltaCents ?? 0) + modSum;

    addItem({
      menuItem: activeDish,
      quantity: 1,
      variantLabel: variant?.label,
      unitPriceCents,
      modifiers: selectedModifiers,
      specialInstructions: specialInstructions.trim() || undefined,
    });
    pushToast({ title: 'Added to Dining Bag', description: activeDish.name, tone: 'success' });
    setActiveDish(null);
    setCartOpen(true);
  };

  const requestCulinaryPairing = async (e?: React.FormEvent, overrideDishId?: string) => {
    if (e) e.preventDefault();
    setPairingLoading(true);
    setPairingError(null);
    const chosenDishId = overrideDishId ?? (pairingDishId || undefined);
    try {
      const token = await getIdToken().catch(() => null);
      const res = await fetch('/api/concierge/pairing', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify({
          branchId,
          dishId: chosenDishId,
          dietaryNeeds: dietaryFilters,
          allergies: pairingAllergies.trim() || undefined,
          preference: pairingPreference.trim() || undefined,
          locale,
        }),
      });
      const json = (await res.json()) as CulinaryPairingResponse & { error?: string };
      if (!res.ok) {
        throw new Error(json.error || 'Culinary pairing desk temporarily unavailable.');
      }
      setPairingResult(json);
    } catch (err) {
      setPairingError(err instanceof Error ? err.message : 'Unable to reach culinary pairing AI service');
    } finally {
      setPairingLoading(false);
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 space-y-8">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-stone-200 dark:border-stone-800 pb-6">
        <div className="space-y-2">
          <p className="text-xs text-stone-500 dark:text-stone-400">
            {activeBranch.name} · Kitchen {activeBranch.hours.dining}
          </p>
          <h1 className="font-display text-4xl font-semibold">Seasonal Menu & Sommelier Cellar</h1>
          <p className="text-sm text-stone-600 dark:text-stone-400 max-w-2xl">
            Customize courses, verify allergen and nutrition profiles, compare tasting pairings, or print our dining room carte.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 no-print">
          <button
            type="button"
            onClick={() => setPairingOpen((v) => !v)}
            aria-expanded={pairingOpen}
            className={`inline-flex items-center gap-1.5 rounded-lg border px-3.5 py-2 text-xs font-medium transition-colors ${
              pairingOpen
                ? 'border-[var(--mv-accent)] bg-[var(--mv-accent)] text-white'
                : 'border-stone-300 dark:border-stone-700 hover:bg-stone-100 dark:hover:bg-stone-800'
            }`}
          >
            <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
            {t('pairing.button', 'Elixir & Allergen Match')}
          </button>
          {featureFlags.enableQrMenu && (
            <button
              type="button"
              onClick={() => setShowQrModal(true)}
              className="inline-flex items-center gap-1.5 rounded-lg border border-stone-300 dark:border-stone-700 px-3.5 py-2 text-xs font-medium hover:bg-stone-100 dark:hover:bg-stone-800"
            >
              <QrCode className="w-3.5 h-3.5" aria-hidden="true" />
              QR Table Menu
            </button>
          )}
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-1.5 rounded-lg border border-stone-300 dark:border-stone-700 px-3.5 py-2 text-xs font-medium hover:bg-stone-100 dark:hover:bg-stone-800"
          >
            <Printer className="w-3.5 h-3.5" aria-hidden="true" />
            Print Menu
          </button>
        </div>
      </div>

      {pairingOpen && (
        <section
          aria-label={t('pairing.title', 'AI Botanical & Dietary Pairing Desk')}
          className="rounded-xl bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-800 p-5 space-y-4 no-print"
        >
          <div className="flex items-start justify-between gap-3">
            <div>
              <h2 className="font-display text-2xl font-semibold flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-[var(--mv-accent-secondary)]" aria-hidden="true" />
                {t('pairing.title', 'AI Botanical & Dietary Pairing Desk')}
              </h2>
              <p className="text-xs text-stone-500 dark:text-stone-400 mt-0.5">
                {t('pairing.subtitle', 'Pair any dish with zero-proof botanicals & grand cru teas while filtering declared allergens.')}
              </p>
            </div>
            <button
              type="button"
              onClick={() => setPairingOpen(false)}
              aria-label="Close culinary pairing panel"
              className="p-1.5 rounded-lg hover:bg-stone-100 dark:hover:bg-stone-800"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <form onSubmit={(e) => void requestCulinaryPairing(e)} className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs">
            <div>
              <label htmlFor="pairing-dish" className="block font-medium mb-1">Focus Dish (Optional)</label>
              <select
                id="pairing-dish"
                value={pairingDishId}
                onChange={(e) => setPairingDishId(e.target.value)}
                className="w-full rounded-lg border border-stone-300 dark:border-stone-700 bg-white dark:bg-stone-950 px-3 py-2"
              >
                <option value="">Open Chef Discovery</option>
                {menu.map((item) => (
                  <option key={item.id} value={item.id}>{item.name}</option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="pairing-allergies" className="block font-medium mb-1">
                {t('pairing.allergiesLabel', 'Allergies or Exclusions')}
              </label>
              <input
                id="pairing-allergies"
                type="text"
                value={pairingAllergies}
                onChange={(e) => setPairingAllergies(e.target.value)}
                placeholder={t('pairing.allergiesPlaceholder', 'e.g. Shellfish, tree nuts, dairy-free...')}
                className="w-full rounded-lg border border-stone-300 dark:border-stone-700 bg-transparent px-3 py-2"
              />
            </div>
            <div className="flex flex-col justify-between gap-2">
              <div>
                <label htmlFor="pairing-pref" className="block font-medium mb-1">
                  {t('pairing.preferenceLabel', 'Palate & Occasion Preference')}
                </label>
                <div className="flex gap-2">
                  <input
                    id="pairing-pref"
                    type="text"
                    value={pairingPreference}
                    onChange={(e) => setPairingPreference(e.target.value)}
                    placeholder={t('pairing.preferencePlaceholder', 'e.g. Crisp citrus spritz, roasted oolong...')}
                    className="flex-1 rounded-lg border border-stone-300 dark:border-stone-700 bg-transparent px-3 py-2"
                  />
                  <button
                    type="submit"
                    disabled={pairingLoading}
                    className="rounded-lg bg-[var(--mv-accent)] text-white px-4 py-2 font-medium hover:opacity-90 disabled:opacity-50 whitespace-nowrap"
                  >
                    {pairingLoading ? t('pairing.loading', 'Consulting...') : t('pairing.submit', 'Get Pairing')}
                  </button>
                </div>
              </div>
            </div>
          </form>

          {pairingError && (
            <p role="alert" className="rounded-lg border border-red-200 dark:border-red-900 bg-red-50/60 dark:bg-red-950/30 px-3 py-2 text-xs text-red-700 dark:text-red-300">
              {pairingError}
            </p>
          )}

          {pairingResult && (
            <div className="rounded-xl border border-stone-200 dark:border-stone-800 bg-stone-50 dark:bg-stone-950/60 p-4 space-y-2.5 text-xs">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <span className="text-[11px] font-medium text-[var(--mv-accent-secondary)]">
                    {pairingResult.pairingType}
                  </span>
                  <h3 className="font-display text-lg font-semibold">{pairingResult.pairingName}</h3>
                </div>
                {pairingResult.usage && (
                  <span className="font-mono tabular-nums text-[11px] text-stone-500">
                    {t('pairing.quotaLabel', 'AI pairings remaining today')}: {pairingResult.usage.callerDailyRemaining}/{pairingResult.usage.callerDailyLimit}
                  </span>
                )}
              </div>
              <p className="text-stone-700 dark:text-stone-300 leading-relaxed">{pairingResult.tastingNotes}</p>
              <p className="text-[11px] text-amber-800 dark:text-amber-300">
                {pairingResult.allergenSafetyNote}
              </p>
              {pairingResult.recommendedDishId && (
                <div className="pt-2 border-t border-stone-200 dark:border-stone-800 flex flex-wrap items-center justify-between gap-2">
                  <span>
                    {t('pairing.recommendedDish', 'Recommended Pairing Dish')}:{' '}
                    <strong>{pairingResult.recommendedDishName}</strong>
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      const matched = menu.find((m) => m.id === pairingResult.recommendedDishId);
                      if (!matched) return;
                      addItem({
                        menuItem: matched,
                        unitPriceCents: matched.priceCents,
                        variantLabel: matched.variants[0]?.label,
                      });
                      pushToast({ title: 'Added Paired Dish', description: matched.name, tone: 'success' });
                      setCartOpen(true);
                    }}
                    className="rounded-lg bg-[var(--mv-accent)] text-white px-3 py-1.5 font-medium hover:opacity-90"
                  >
                    {t('pairing.addRecommended', 'Add Paired Dish')}
                  </button>
                </div>
              )}
            </div>
          )}
        </section>
      )}

      {/* Daily Specials & Happy Hour Strip */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="rounded-xl bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-800 p-4 flex items-center justify-between">
          <div>
            <p className="text-xs font-medium text-[var(--mv-accent-secondary)]">Chef’s Daily Special</p>
            <p className="font-display text-lg font-semibold mt-0.5">White Alba Truffle & Hand-Cut Tagliolini</p>
            <p className="text-xs text-stone-500">Limited evening allocation · Tableside shaved</p>
          </div>
          <span className="font-mono tabular-nums text-sm font-semibold">{money(6800)}</span>
        </div>
        <div className="rounded-xl bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-800 p-4 flex items-center justify-between">
          <div>
            <p className="text-xs font-medium text-[var(--mv-accent)] dark:text-emerald-400">Aperitivo & Happy Hour · 17:00 – 19:00</p>
            <p className="font-display text-lg font-semibold mt-0.5">Oak-Smoked Negroni & Gillardeau Oysters</p>
            <p className="text-xs text-stone-500">Complimentary artisanal gougères at the brass bar</p>
          </div>
          <button
            type="button"
            onClick={() => setPeriod('happy_hour')}
            className="rounded-lg border border-stone-300 dark:border-stone-700 px-3 py-1.5 text-xs font-medium hover:bg-stone-100 dark:hover:bg-stone-800 whitespace-nowrap"
          >
            View Board
          </button>
        </div>
      </div>

      {/* Sticky Filter & Navigation Bar */}
      <div className="sticky top-16 z-20 bg-[var(--mv-bg-light)]/95 dark:bg-[var(--mv-bg-dark)]/95 backdrop-blur-md py-3 border-y border-stone-200 dark:border-stone-800 space-y-3 no-print">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div className="flex items-center gap-1 overflow-x-auto pb-1 lg:pb-0">
            {MEAL_PERIODS.map((mp) => (
              <button
                key={mp.id}
                type="button"
                onClick={() => setPeriod(mp.id)}
                className={`px-3 py-1.5 rounded-md text-xs font-medium whitespace-nowrap transition-colors ${
                  period === mp.id
                    ? 'bg-[var(--mv-accent)] text-white'
                    : 'bg-stone-100 dark:bg-stone-800 text-stone-600 dark:text-stone-300 hover:text-stone-950'
                }`}
              >
                {mp.label}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-2">
            <div className="relative flex-1 sm:w-64">
              <Search className="w-3.5 h-3.5 text-stone-400 absolute start-3 top-1/2 -translate-y-1/2" aria-hidden="true" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search dishes, ingredients..."
                aria-label="Search menu items"
                className="w-full rounded-lg border border-stone-300 dark:border-stone-700 bg-white dark:bg-stone-900 ps-8 pe-3 py-1.5 text-xs"
              />
            </div>
            <button
              type="button"
              onClick={() => setOnlyFavorites((v) => !v)}
              className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium whitespace-nowrap ${
                onlyFavorites
                  ? 'border-red-500 text-red-600 dark:text-red-400 bg-red-50 dark:bg-red-950/30'
                  : 'border-stone-300 dark:border-stone-700'
              }`}
            >
              <Heart className="w-3.5 h-3.5" aria-hidden="true" />
              Favorites ({favoriteDishIds.length})
            </button>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
          <div className="flex items-center gap-2 overflow-x-auto">
            {categories.map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setCategory(cat)}
                className={`px-2.5 py-1 rounded text-xs whitespace-nowrap ${
                  category === cat
                    ? 'font-semibold text-[var(--mv-accent)] dark:text-emerald-400 underline underline-offset-4'
                    : 'text-stone-500 hover:text-stone-900 dark:hover:text-stone-200'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>
          <div className="flex flex-wrap items-center gap-1.5">
            {DIETARY_OPTIONS.map((opt) => {
              const active = dietaryFilters.includes(opt.id);
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() =>
                    setDietaryFilters((prev) =>
                      active ? prev.filter((x) => x !== opt.id) : [...prev, opt.id]
                    )
                  }
                  className={`px-2.5 py-1 rounded-md border text-[11px] whitespace-nowrap transition-colors ${
                    active
                      ? 'border-[var(--mv-accent)] bg-[var(--mv-accent)] text-white'
                      : 'border-stone-200 dark:border-stone-700 text-stone-600 dark:text-stone-400'
                  }`}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Dish Comparison Bar */}
      {compareItems.length > 0 && (
        <div className="rounded-xl bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-800 p-4 space-y-3">
          <div className="flex items-center justify-between">
            <p className="text-xs font-semibold flex items-center gap-1.5">
              <Scale className="w-3.5 h-3.5" aria-hidden="true" />
              Dish Nutrition & Pairing Comparison ({compareItems.length}/3)
            </p>
            <button
              type="button"
              onClick={() => compareItems.forEach((c) => toggleCompareDish(c.id))}
              className="text-xs text-stone-500 hover:underline"
            >
              Clear
            </button>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
            {compareItems.map((item) => (
              <div key={item.id} className="border border-stone-200 dark:border-stone-800 rounded-lg p-3 space-y-1">
                <p className="font-semibold">{item.name}</p>
                <p className="font-mono tabular-nums text-stone-500">
                  {money(item.priceCents)} · {item.calories} kcal · {item.proteinG}g protein
                </p>
                <p className="text-stone-500">Allergens: {item.allergens.join(', ') || 'None'}</p>
                {item.winePairing && <p className="text-[var(--mv-accent-secondary)]">Wine: {item.winePairing}</p>}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Menu Grid */}
      {error ? (
        <div className="rounded-xl border border-red-200 dark:border-red-900 p-6 text-center space-y-2">
          <p className="text-sm text-red-600">{error}</p>
          <button type="button" onClick={refetch} className="text-xs underline">Retry</button>
        </div>
      ) : loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {[1, 2, 3, 4, 5, 6].map((n) => (
            <div key={n} className="h-72 rounded-xl bg-stone-200/70 dark:bg-stone-800/60 animate-pulse" />
          ))}
        </div>
      ) : menu.length === 0 ? (
        <div className="rounded-xl border border-stone-200 dark:border-stone-800 p-10 text-center space-y-3">
          <p className="text-sm font-medium text-stone-700 dark:text-stone-300">
            No culinary items published for {activeBranch.name} yet.
          </p>
          <p className="text-xs text-stone-500 max-w-md mx-auto">
            Explore our complete seeded menu in the Read-Only Showcase, or publish live dishes in the Operations Console.
          </p>
          <div className="flex flex-wrap items-center justify-center gap-3 pt-1">
            <Link
              href="/demo"
              className="rounded-lg bg-[var(--mv-accent)] text-white px-4 py-2 text-xs font-medium hover:opacity-90"
            >
              Preview Seeded Showcase
            </Link>
            <Link
              href="/admin"
              className="rounded-lg border border-stone-300 dark:border-stone-700 px-4 py-2 text-xs font-medium hover:bg-stone-100 dark:hover:bg-stone-800"
            >
              Operations Console
            </Link>
          </div>
        </div>
      ) : filtered.length === 0 ? (
        <div className="rounded-xl border border-stone-200 dark:border-stone-800 p-12 text-center space-y-3">
          <p className="text-sm text-stone-500">No menu items match the active dietary or search filters.</p>
          <button
            type="button"
            onClick={() => {
              setPeriod('all');
              setCategory('All');
              setDietaryFilters([]);
              setSearch('');
              setOnlyFavorites(false);
            }}
            className="rounded-lg bg-[var(--mv-accent)] text-white px-4 py-2 text-xs font-medium"
          >
            Reset Filters
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filtered.map((dish, idx) => {
            const isFav = favoriteDishIds.includes(dish.id);
            const isCompared = compareDishIds.includes(dish.id);
            return (
              <article
                key={dish.id}
                className="rounded-xl bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-800 overflow-hidden flex flex-col"
              >
                <div className="relative aspect-[4/3] bg-stone-100 dark:bg-stone-800">
                  <Image
                    src={dish.image}
                    alt={dish.name}
                    fill
                    priority={idx === 0}
                    referrerPolicy="no-referrer"
                    className="object-cover"
                    sizes="(max-width: 768px) 100vw, 33vw"
                  />
                  <div className="absolute top-3 end-3 flex gap-1.5 no-print">
                    <button
                      type="button"
                      onClick={() => toggleFavoriteDish(dish.id)}
                      aria-label={`Favorite ${dish.name}`}
                      className={`p-2 rounded-full bg-white/90 dark:bg-stone-900/90 border border-stone-200 dark:border-stone-700 ${
                        isFav ? 'text-red-600' : 'text-stone-600 dark:text-stone-300'
                      }`}
                    >
                      <Heart className={`w-3.5 h-3.5 ${isFav ? 'fill-current' : ''}`} />
                    </button>
                    <button
                      type="button"
                      onClick={() => toggleCompareDish(dish.id)}
                      aria-label={`Compare ${dish.name}`}
                      className={`p-2 rounded-full bg-white/90 dark:bg-stone-900/90 border border-stone-200 dark:border-stone-700 ${
                        isCompared ? 'text-[var(--mv-accent)]' : 'text-stone-600 dark:text-stone-300'
                      }`}
                    >
                      <Scale className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                <div className="p-5 flex-1 flex flex-col justify-between space-y-4">
                  <div className="space-y-1.5">
                    <div className="flex flex-wrap items-center gap-1.5 text-xs text-stone-500 dark:text-stone-400">
                      <span>{dish.category}</span>
                      {dish.badges.map((b) => (
                        <React.Fragment key={b}>
                          <span aria-hidden="true">·</span>
                          <span className="capitalize text-[var(--mv-accent-secondary)] font-medium">
                            {b.replace('_', ' ')}
                          </span>
                        </React.Fragment>
                      ))}
                      {dish.spiceLevel > 0 && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="inline-flex items-center gap-0.5 text-amber-700 dark:text-amber-400">
                            <Flame className="w-3 h-3" aria-hidden="true" />
                            Spice {dish.spiceLevel}/3
                          </span>
                        </>
                      )}
                    </div>

                    <h2 className="font-display text-xl font-semibold">{dish.name}</h2>
                    <p className="text-xs text-stone-600 dark:text-stone-400 leading-relaxed">
                      {dish.description}
                    </p>
                    <p className="text-[11px] text-stone-500 dark:text-stone-400 pt-1">
                      {dish.dietaryTags.map((d) => d.replace('_', ' ')).join(' · ') || 'Classic preparation'}
                      {dish.allergens.length > 0 && ` · Contains: ${dish.allergens.join(', ')}`}
                    </p>
                    {dish.winePairing && (
                      <p className="text-[11px] text-[var(--mv-accent-secondary)] flex items-center gap-1">
                        <Wine className="w-3 h-3 shrink-0" aria-hidden="true" />
                        Pairing: {dish.winePairing}
                      </p>
                    )}
                  </div>

                  <div className="flex items-center justify-between pt-3 border-t border-stone-100 dark:border-stone-800">
                    <div>
                      <span className="font-mono tabular-nums text-base font-semibold">
                        {money(dish.priceCents)}
                      </span>
                      <span className="block text-[11px] font-mono tabular-nums text-stone-400">
                        {dish.calories} kcal
                      </span>
                    </div>
                    <div className="flex items-center gap-2 no-print">
                      <button
                        type="button"
                        onClick={() => openDishModal(dish)}
                        className="rounded-lg border border-stone-300 dark:border-stone-700 px-3 py-1.5 text-xs font-medium hover:bg-stone-100 dark:hover:bg-stone-800"
                      >
                        Customize
                      </button>
                      <button
                        type="button"
                        disabled={!dish.available}
                        onClick={() => {
                          addItem({
                            menuItem: dish,
                            unitPriceCents: dish.priceCents,
                            variantLabel: dish.variants[0]?.label,
                          });
                          pushToast({ title: 'Added to Bag', description: dish.name, tone: 'success' });
                        }}
                        className="rounded-lg bg-[var(--mv-accent)] text-white px-3.5 py-1.5 text-xs font-medium hover:opacity-90 disabled:opacity-40"
                      >
                        {dish.available ? 'Add' : 'Sold Out'}
                      </button>
                    </div>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* Dish Detail & Customization Modal */}
      {activeDish && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4" role="dialog" aria-modal="true" aria-label={activeDish.name}>
          <div className="w-full max-w-2xl max-h-[90vh] overflow-y-auto rounded-xl bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-800 shadow-2xl">
            <div className="relative h-56 bg-stone-200">
              <Image
                src={activeDish.image}
                alt={activeDish.name}
                fill
                referrerPolicy="no-referrer"
                className="object-cover"
                sizes="672px"
              />
              <button
                type="button"
                onClick={() => setActiveDish(null)}
                aria-label="Close dish modal"
                className="absolute top-3 end-3 p-2 rounded-full bg-white/90 text-stone-900"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-6 space-y-5">
              <div>
                <p className="text-xs text-stone-500">{activeDish.category} · {activeDish.mealPeriod.replace('_', ' ')}</p>
                <h2 className="font-display text-2xl font-semibold mt-0.5">{activeDish.name}</h2>
                <p className="text-sm text-stone-600 dark:text-stone-300 mt-2">{activeDish.description}</p>
              </div>

              {/* Nutrition & Ingredients */}
              <div className="grid grid-cols-4 gap-2 rounded-lg border border-stone-200 dark:border-stone-800 p-3 text-center text-xs">
                <div>
                  <p className="font-mono tabular-nums font-semibold">{activeDish.calories}</p>
                  <p className="text-stone-500">kcal</p>
                </div>
                <div>
                  <p className="font-mono tabular-nums font-semibold">{activeDish.proteinG}g</p>
                  <p className="text-stone-500">Protein</p>
                </div>
                <div>
                  <p className="font-mono tabular-nums font-semibold">{activeDish.carbsG}g</p>
                  <p className="text-stone-500">Carbs</p>
                </div>
                <div>
                  <p className="font-mono tabular-nums font-semibold">{activeDish.fatG}g</p>
                  <p className="text-stone-500">Fat</p>
                </div>
              </div>

              <div className="text-xs space-y-1">
                <p className="font-semibold">Key Ingredients</p>
                <p className="text-stone-600 dark:text-stone-400">{activeDish.ingredients.join(' · ')}</p>
              </div>

              {activeDish.variants.length > 0 && (
                <div className="space-y-2">
                  <p className="text-xs font-semibold">Portion / Preparation</p>
                  <div className="space-y-1.5">
                    {activeDish.variants.map((v, idx) => (
                      <label
                        key={v.id}
                        className="flex items-center justify-between rounded-lg border border-stone-200 dark:border-stone-800 px-3 py-2 text-xs cursor-pointer"
                      >
                        <span className="flex items-center gap-2">
                          <input
                            type="radio"
                            name="dish-variant"
                            checked={selectedVariantIdx === idx}
                            onChange={() => setSelectedVariantIdx(idx)}
                          />
                          {v.label}
                        </span>
                        <span className="font-mono tabular-nums">
                          {v.priceDeltaCents >= 0 ? `+${money(v.priceDeltaCents)}` : money(v.priceDeltaCents)}
                        </span>
                      </label>
                    ))}
                  </div>
                </div>
              )}

              {activeDish.modifiers.length > 0 && (
                <div className="space-y-2">
                  <p className="text-xs font-semibold">Accompaniments & Add-Ons</p>
                  <div className="space-y-1.5">
                    {activeDish.modifiers.map((mod) => {
                      const checked = selectedModifiers.includes(mod.name);
                      return (
                        <label
                          key={mod.id}
                          className="flex items-center justify-between rounded-lg border border-stone-200 dark:border-stone-800 px-3 py-2 text-xs cursor-pointer"
                        >
                          <span className="flex items-center gap-2">
                            <input
                              type="checkbox"
                              checked={checked}
                              onChange={() =>
                                setSelectedModifiers((prev) =>
                                  checked ? prev.filter((x) => x !== mod.name) : [...prev, mod.name]
                                )
                              }
                            />
                            {mod.name}
                          </span>
                          <span className="font-mono tabular-nums">+{money(mod.priceCents)}</span>
                        </label>
                      );
                    })}
                  </div>
                </div>
              )}

              <div>
                <label htmlFor="dish-notes" className="block text-xs font-semibold mb-1">
                  Special Kitchen Instructions / Allergies
                </label>
                <textarea
                  id="dish-notes"
                  rows={2}
                  value={specialInstructions}
                  onChange={(e) => setSpecialInstructions(e.target.value)}
                  placeholder="e.g., Sauce on the side, severe shellfish allergy..."
                  className="w-full rounded-lg border border-stone-300 dark:border-stone-700 bg-transparent px-3 py-2 text-xs"
                />
              </div>

              <button
                type="button"
                onClick={handleAddConfiguredDish}
                className="w-full py-3 px-4 rounded-lg bg-[var(--mv-accent)] text-white text-sm font-medium hover:opacity-90 flex items-center justify-center gap-2"
              >
                <Sparkles className="w-4 h-4" aria-hidden="true" />
                Add Customized Dish to Order
              </button>
            </div>
          </div>
        </div>
      )}

      {/* QR Table Menu Modal */}
      {showQrModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4" role="dialog" aria-modal="true" aria-label="QR Menu Generator">
          <div className="w-full max-w-sm rounded-xl bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-800 p-6 text-center space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="font-display text-xl font-semibold">Table QR Menu</h3>
              <button type="button" onClick={() => setShowQrModal(false)} aria-label="Close QR modal">
                <X className="w-4 h-4" />
              </button>
            </div>
            <p className="text-xs text-stone-500">
              Scan at any dining table or suite in {activeBranch.name} for instant live menu access.
            </p>
            <div className="mx-auto w-44 h-44 bg-white p-3 rounded-lg border border-stone-200">
              <svg viewBox="0 0 21 21" className="w-full h-full" aria-label="QR code matrix">
                {qrMatrix.map((row, y) =>
                  row.map((cell, x) =>
                    cell ? <rect key={`${x}-${y}`} x={x} y={y} width={1} height={1} fill="#161514" /> : null
                  )
                )}
              </svg>
            </div>
            <p className="text-[11px] font-mono text-stone-500 break-all">
              maisonvalmont.example/menu?branch={branchId}
            </p>
          </div>
        </div>
      )}
    </div>
  );
}
