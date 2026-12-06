'use client';
/*
 * Copyright (c) [YEAR] [OWNER_LEGAL_NAME]. All rights reserved.
 * Licensed under the Proprietary Commercial License (SEE LICENSE IN LICENSE).
 */

import React, { useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { useRouter } from 'next/navigation';
import {
  ArrowRight,
  Award,
  Calendar,
  MapPin,
  Search,
  Star,
  Users,
  UtensilsCrossed,
  BedDouble,
} from 'lucide-react';
import { useDomainQuery, usePlatformData } from '../../shared/api/dal/PlatformDataProvider';
import { useI18n } from '../../shared/i18n/I18nProvider';
import { useCart } from '../../shared/api/dal/CartProvider';
import { MenuItem, Offer, Review, Room } from '../../shared/api/contracts/schemas';
import { isBranchOpenNow } from '../../shared/config/tenants';

export interface PublicHomeExperienceProps {
  initialMenu?: MenuItem[];
  initialRooms?: Room[];
  initialOffers?: Offer[];
  initialReviews?: Review[];
}

export function PublicHomeExperience({
  initialMenu,
  initialRooms,
  initialOffers,
  initialReviews,
}: PublicHomeExperienceProps = {}) {
  const router = useRouter();
  const { platformMode, branchId, activeBranch } = usePlatformData();
  const { t, money } = useI18n();
  const { addItem, setCartOpen } = useCart();

  const isDefaultBranch = branchId === 'paris-flagship';
  const { data: menu, loading: loadingMenu } = useDomainQuery<MenuItem>(
    'menu',
    { branchId },
    { initialData: isDefaultBranch ? initialMenu : undefined }
  );
  const { data: rooms, loading: loadingRooms } = useDomainQuery<Room>(
    'rooms',
    { branchId },
    { initialData: isDefaultBranch ? initialRooms : undefined }
  );
  const { data: offers } = useDomainQuery<Offer>('offers', undefined, {
    initialData: initialOffers,
  });
  const { data: reviews } = useDomainQuery<Review>(
    'reviews',
    { branchId },
    { initialData: isDefaultBranch ? initialReviews : undefined }
  );

  const [quickMode, setQuickMode] = useState<'stay' | 'table'>(
    platformMode === 'restaurant' ? 'table' : 'stay'
  );
  const [quickDate, setQuickDate] = useState('2026-12-10');
  const [quickGuests, setQuickGuests] = useState(2);
  const [quickQuery, setQuickQuery] = useState('');

  const openNow = isBranchOpenNow(activeBranch);

  const handleQuickSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (quickMode === 'table' || platformMode === 'restaurant') {
      router.push(`/reservations?date=${quickDate}&guests=${quickGuests}`);
    } else {
      router.push(`/rooms?checkIn=${quickDate}&guests=${quickGuests}&q=${encodeURIComponent(quickQuery)}`);
    }
  };

  return (
    <div className="space-y-20 pb-12">
      {/* 1. Split Architectural Hero Section */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 pt-8 sm:pt-12">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
          <div className="lg:col-span-6 flex flex-col justify-between py-4 space-y-8">
            <div className="space-y-5">
              <div className="flex items-center gap-2 text-xs text-stone-500 dark:text-stone-400">
                <span>{activeBranch.name}</span>
                <span aria-hidden="true">·</span>
                <span>{openNow ? t('common.openNow', 'Open Now') : t('common.closedNow', 'Closed')}</span>
                <span aria-hidden="true">·</span>
                <span>{activeBranch.hours.dining}</span>
              </div>

              <h1 className="font-display text-4xl sm:text-5xl xl:text-6xl font-semibold tracking-tight text-balance leading-[1.06]">
                {platformMode === 'restaurant'
                  ? 'Seasonal Gastronomy & Living Cellar Craft.'
                  : platformMode === 'hotel'
                  ? 'Sunlit Limestone Suites & Quiet Urban Sanctuary.'
                  : t('hero.title', 'Quiet Architecture, Living Gastronomy.')}
              </h1>

              <p className="text-base sm:text-lg text-stone-600 dark:text-stone-300 max-w-xl leading-relaxed">
                {t(
                  'hero.subtitle',
                  'Michelin-honored seasonal dining and sunlit boutique suites under one unified hospitality house.'
                )}
              </p>

              <div className="flex flex-wrap items-center gap-3 pt-2">
                <Link
                  href={platformMode === 'hotel' ? '/rooms' : '/menu'}
                  className="inline-flex items-center gap-2 rounded-lg bg-[var(--mv-accent)] text-white px-6 py-3 text-sm font-medium hover:opacity-90 transition-opacity whitespace-nowrap"
                >
                  <span>
                    {platformMode === 'hotel'
                      ? 'Explore Suites & Rates'
                      : t('hero.ctaPrimary', 'Explore Menu')}
                  </span>
                  <ArrowRight className="w-4 h-4 rtl:rotate-180" aria-hidden="true" />
                </Link>
                {platformMode !== 'restaurant' && (
                  <Link
                    href="/rooms"
                    className="inline-flex items-center gap-2 rounded-lg border border-stone-300 dark:border-stone-700 px-5 py-3 text-sm font-medium hover:bg-stone-100 dark:hover:bg-stone-800 transition-colors whitespace-nowrap"
                  >
                    {t('hero.ctaSecondary', 'Reserve a Suite')}
                  </Link>
                )}
              </div>
            </div>

            {/* Highlights Strip */}
            <div className="grid grid-cols-3 gap-6 pt-6 border-t border-stone-200 dark:border-stone-800">
              <div>
                <p className="font-mono tabular-nums text-xl sm:text-2xl font-semibold">2 Stars</p>
                <p className="text-xs text-stone-500 dark:text-stone-400 mt-1">Michelin Culinary Guide</p>
              </div>
              <div>
                <p className="font-mono tabular-nums text-xl sm:text-2xl font-semibold">4.9 / 5</p>
                <p className="text-xs text-stone-500 dark:text-stone-400 mt-1">1,420 Verified Stays</p>
              </div>
              <div>
                <p className="font-mono tabular-nums text-xl sm:text-2xl font-semibold">24/7</p>
                <p className="text-xs text-stone-500 dark:text-stone-400 mt-1">Private Concierge Desk</p>
              </div>
            </div>
          </div>

          <div className="lg:col-span-6 relative min-h-[340px] sm:min-h-[460px] rounded-xl overflow-hidden border border-stone-200 dark:border-stone-800 bg-stone-200 dark:bg-stone-800">
            <Image
              src="/images/hero-grand-hotel.jpg"
              alt={`${activeBranch.name} illuminated limestone facade and courtyard terrace`}
              fill
              priority
              referrerPolicy="no-referrer"
              className="object-cover"
              sizes="(max-width: 1024px) 100vw, 50vw"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/20 to-transparent" />
            <div className="absolute bottom-5 inset-x-5 flex items-end justify-between text-white">
              <div>
                <p className="text-xs opacity-80">{activeBranch.address}</p>
                <p className="font-display text-2xl font-semibold">{activeBranch.name}</p>
              </div>
              <Link
                href="/location"
                className="inline-flex items-center gap-1.5 rounded-lg bg-white/15 backdrop-blur-md px-3 py-1.5 text-xs font-medium hover:bg-white/25 transition-colors whitespace-nowrap"
              >
                <MapPin className="w-3.5 h-3.5" aria-hidden="true" />
                Directions
              </Link>
            </div>
          </div>
        </div>

        {/* Full-Width 4-Column Quick Booking & Search Bar below Hero Split */}
        <form
          onSubmit={handleQuickSubmit}
          className="mt-8 rounded-xl bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-800 p-4 sm:p-5 grid grid-cols-1 md:grid-cols-4 gap-4 items-end"
        >
          <div>
            <label htmlFor="qb-intent" className="block text-xs font-medium text-stone-500 dark:text-stone-400 mb-1.5">
              Experience
            </label>
            <div className="grid grid-cols-2 gap-1 p-1 rounded-lg bg-stone-100 dark:bg-stone-800 text-xs">
              {platformMode !== 'restaurant' && (
                <button
                  type="button"
                  onClick={() => setQuickMode('stay')}
                  className={`py-1.5 rounded-md font-medium transition-colors ${
                    quickMode === 'stay' ? 'bg-white dark:bg-stone-900 shadow-xs' : 'text-stone-500'
                  }`}
                >
                  Suite Stay
                </button>
              )}
              {platformMode !== 'hotel' && (
                <button
                  type="button"
                  onClick={() => setQuickMode('table')}
                  className={`py-1.5 rounded-md font-medium transition-colors ${
                    quickMode === 'table' ? 'bg-white dark:bg-stone-900 shadow-xs' : 'text-stone-500'
                  }`}
                >
                  Dining Table
                </button>
              )}
            </div>
          </div>

          <div>
            <label htmlFor="qb-date" className="block text-xs font-medium text-stone-500 dark:text-stone-400 mb-1.5">
              {quickMode === 'stay' ? 'Check-In Date' : 'Reservation Date'}
            </label>
            <div className="relative flex items-center">
              <Calendar className="w-4 h-4 text-stone-400 absolute start-3 pointer-events-none" aria-hidden="true" />
              <input
                id="qb-date"
                type="date"
                value={quickDate}
                onChange={(e) => setQuickDate(e.target.value)}
                className="w-full rounded-lg border border-stone-300 dark:border-stone-700 bg-transparent ps-9 pe-3 py-2 text-sm font-mono tabular-nums"
              />
            </div>
          </div>

          <div>
            <label htmlFor="qb-guests" className="block text-xs font-medium text-stone-500 dark:text-stone-400 mb-1.5">
              Guests / Party Size
            </label>
            <div className="relative flex items-center gap-2">
              <div className="relative flex-1 flex items-center">
                <Users className="w-4 h-4 text-stone-400 absolute start-3 pointer-events-none" aria-hidden="true" />
                <select
                  id="qb-guests"
                  value={quickGuests}
                  onChange={(e) => setQuickGuests(Number(e.target.value))}
                  className="w-full rounded-lg border border-stone-300 dark:border-stone-700 bg-white dark:bg-stone-900 ps-9 pe-3 py-2 text-sm"
                >
                  {[1, 2, 3, 4, 5, 6, 8].map((n) => (
                    <option key={n} value={n}>{n} Guests</option>
                  ))}
                </select>
              </div>
              <input
                type="text"
                value={quickQuery}
                onChange={(e) => setQuickQuery(e.target.value)}
                placeholder="Suite or dish..."
                aria-label="Quick keyword filter"
                className="hidden xl:block w-36 rounded-lg border border-stone-300 dark:border-stone-700 bg-transparent px-3 py-2 text-sm"
              />
            </div>
          </div>

          <button
            type="submit"
            className="w-full py-2.5 px-5 rounded-lg bg-[var(--mv-accent)] text-white text-sm font-medium hover:opacity-90 transition-opacity flex items-center justify-center gap-2"
          >
            <Search className="w-4 h-4" aria-hidden="true" />
            <span>Check Availability</span>
          </button>
        </form>
      </section>

      {/* 2. Featured Suites (Shown in combined or hotel mode) */}
      {platformMode !== 'restaurant' && (
        <section className="max-w-7xl mx-auto px-4 sm:px-6 space-y-8">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-stone-200 dark:border-stone-800 pb-4">
            <div>
              <p className="text-xs text-stone-500 dark:text-stone-400">01. Architectural Lodging</p>
              <h2 className="font-display text-3xl sm:text-4xl font-semibold mt-1">
                Suites & Private Sanctuaries
              </h2>
            </div>
            <Link href="/rooms" className="inline-flex items-center gap-1.5 text-sm font-medium text-[var(--mv-accent)] dark:text-emerald-400 hover:underline">
              <BedDouble className="w-4 h-4" aria-hidden="true" />
              View All Suites & 360° Tours
            </Link>
          </div>

          {loadingRooms ? (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {[1, 2, 3].map((i) => (
                <div key={i} className="h-80 rounded-xl bg-stone-200/70 dark:bg-stone-800/60 animate-pulse" />
              ))}
            </div>
          ) : rooms.length === 0 ? (
            <div className="rounded-xl border border-dashed border-stone-300 dark:border-stone-700 bg-white/60 dark:bg-stone-900/60 p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4 text-xs">
              <p className="text-stone-600 dark:text-stone-400">
                No suites published for <strong>{activeBranch.name}</strong> yet. Tenant owners can publish or seed rooms in the Operations Console.
              </p>
              <Link href="/admin" className="rounded-lg border border-stone-300 dark:border-stone-700 px-3.5 py-2 font-medium whitespace-nowrap">
                Open Operations Console
              </Link>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {rooms.slice(0, 3).map((room) => (
                <article
                  key={room.id}
                  className="group rounded-xl bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-800 overflow-hidden flex flex-col"
                >
                  <div className="relative aspect-[4/3] bg-stone-100 dark:bg-stone-800 overflow-hidden">
                    <Image
                      src={room.image}
                      alt={room.name}
                      fill
                      referrerPolicy="no-referrer"
                      className="object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                      sizes="(max-width: 768px) 100vw, 33vw"
                    />
                  </div>
                  <div className="p-5 flex-1 flex flex-col justify-between space-y-4">
                    <div className="space-y-1.5">
                      <div className="flex items-center gap-2 text-xs text-stone-500 dark:text-stone-400">
                        <span>{room.category}</span>
                        <span aria-hidden="true">·</span>
                        <span className="font-mono tabular-nums">{room.sizeSqm} m²</span>
                        <span aria-hidden="true">·</span>
                        <span>Up to {room.maxGuests} guests</span>
                      </div>
                      <h3 className="font-display text-xl font-semibold">{room.name}</h3>
                      <p className="text-xs text-stone-600 dark:text-stone-400 line-clamp-2 leading-relaxed">
                        {room.description}
                      </p>
                    </div>
                    <div className="flex items-center justify-between pt-3 border-t border-stone-100 dark:border-stone-800">
                      <div>
                        <span className="font-mono tabular-nums text-base font-semibold">
                          {money(room.baseRateCents)}
                        </span>
                        <span className="text-xs text-stone-500"> / night</span>
                      </div>
                      <Link
                        href={`/rooms?room=${room.id}`}
                        className="rounded-lg border border-stone-300 dark:border-stone-700 px-3.5 py-1.5 text-xs font-medium hover:bg-stone-100 dark:hover:bg-stone-800 transition-colors"
                      >
                        {t('common.bookRoom', 'Select Suite')}
                      </Link>
                    </div>
                  </div>
                </article>
              ))}
            </div>
          )}
        </section>
      )}

      {/* 3. Signature Culinary Showcase (Shown in combined or restaurant mode) */}
      {platformMode !== 'hotel' && (
        <section className="max-w-7xl mx-auto px-4 sm:px-6 space-y-8">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-stone-200 dark:border-stone-800 pb-4">
            <div>
              <p className="text-xs text-stone-500 dark:text-stone-400">02. Seasonal Kitchen & Cellar</p>
              <h2 className="font-display text-3xl sm:text-4xl font-semibold mt-1">
                From the Autumn Tasting Table
              </h2>
            </div>
            <Link href="/menu" className="inline-flex items-center gap-1.5 text-sm font-medium text-[var(--mv-accent)] dark:text-emerald-400 hover:underline">
              <UtensilsCrossed className="w-4 h-4" aria-hidden="true" />
              Full Menu, Wine List & Ordering
            </Link>
          </div>

          {loadingMenu ? (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {[1, 2, 3].map((i) => (
                <div key={i} className="h-72 rounded-xl bg-stone-200/70 dark:bg-stone-800/60 animate-pulse" />
              ))}
            </div>
          ) : menu.length === 0 ? (
            <div className="rounded-xl border border-dashed border-stone-300 dark:border-stone-700 bg-white/60 dark:bg-stone-900/60 p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4 text-xs">
              <p className="text-stone-600 dark:text-stone-400">
                Seasonal dishes for <strong>{activeBranch.name}</strong> are awaiting publication from Kitchen &amp; Cellar operations.
              </p>
              <Link href="/menu" className="rounded-lg border border-stone-300 dark:border-stone-700 px-3.5 py-2 font-medium whitespace-nowrap">
                Browse Menu Filters
              </Link>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {menu.slice(0, 3).map((dish) => (
                <article
                  key={dish.id}
                  className="rounded-xl bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-800 overflow-hidden flex flex-col"
                >
                  <div className="relative aspect-[4/3] bg-stone-100 dark:bg-stone-800">
                    <Image
                      src={dish.image}
                      alt={dish.name}
                      fill
                      referrerPolicy="no-referrer"
                      className="object-cover"
                      sizes="(max-width: 768px) 100vw, 33vw"
                    />
                  </div>
                  <div className="p-5 flex-1 flex flex-col justify-between space-y-4">
                    <div className="space-y-1.5">
                      <div className="flex items-center gap-2 text-xs text-stone-500 dark:text-stone-400">
                        <span>{dish.category}</span>
                        <span aria-hidden="true">·</span>
                        <span className="font-mono tabular-nums">{dish.calories} kcal</span>
                        {dish.badges[0] && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span className="capitalize">{dish.badges[0].replace('_', ' ')}</span>
                          </>
                        )}
                      </div>
                      <h3 className="font-display text-xl font-semibold">{dish.name}</h3>
                      <p className="text-xs text-stone-600 dark:text-stone-400 line-clamp-2 leading-relaxed">
                        {dish.description}
                      </p>
                    </div>
                    <div className="flex items-center justify-between pt-3 border-t border-stone-100 dark:border-stone-800">
                      <span className="font-mono tabular-nums text-base font-semibold">
                        {money(dish.priceCents)}
                      </span>
                      <button
                        type="button"
                        onClick={() => {
                          addItem({
                            menuItem: dish,
                            unitPriceCents: dish.priceCents,
                            variantLabel: dish.variants[0]?.label,
                          });
                          setCartOpen(true);
                        }}
                        className="rounded-lg bg-[var(--mv-accent)] text-white px-3.5 py-1.5 text-xs font-medium hover:opacity-90 transition-opacity"
                      >
                        {t('common.addToBag', 'Add to Order')}
                      </button>
                    </div>
                  </div>
                </article>
              ))}
            </div>
          )}
        </section>
      )}

      {/* 4. Story, Chef Portrait & Thermal Sanctuary Bento */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
        <div className="lg:col-span-5 rounded-xl bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-800 p-6 sm:p-8 flex flex-col justify-between space-y-6">
          <div className="space-y-4">
            <div className="flex items-center gap-2 text-xs text-stone-500 dark:text-stone-400">
              <Award className="w-3.5 h-3.5 text-[var(--mv-accent-secondary)]" aria-hidden="true" />
              <span>Relais & Châteaux · Michelin Key & Two Stars</span>
            </div>
            <h2 className="font-display text-3xl font-semibold text-balance">
              03. Craft Rooted in Terroir & Quiet Thermal Stone.
            </h2>
            <p className="text-sm text-stone-600 dark:text-stone-300 leading-relaxed">
              Executive Chef Laurent Mercier works directly with 19 organic orchards and coastal line-fishermen, while our travertine spa cellar pairs mineral hydrotherapy with botanical apothecary rituals.
            </p>
          </div>
          <div className="flex items-center gap-4 pt-4 border-t border-stone-200 dark:border-stone-800">
            <div className="relative w-14 h-14 rounded-full overflow-hidden shrink-0 border border-stone-200 dark:border-stone-700">
              <Image
                src="/images/chef-portrait.jpg"
                alt="Executive Chef Laurent Mercier"
                fill
                referrerPolicy="no-referrer"
                className="object-cover"
                sizes="56px"
              />
            </div>
            <div className="text-xs">
              <p className="font-semibold text-sm">Laurent Mercier</p>
              <p className="text-stone-500 dark:text-stone-400">Executive Culinary Director</p>
            </div>
            <Link href="/about" className="ms-auto text-xs font-medium text-[var(--mv-accent)] dark:text-emerald-400 hover:underline">
              Read Story
            </Link>
          </div>
        </div>

        <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-6">
          <Link
            href="/services"
            className="group relative rounded-xl overflow-hidden border border-stone-200 dark:border-stone-800 min-h-[260px]"
          >
            <Image
              src="/images/spa-thermal.jpg"
              alt="Travertine Thermal Stone Pool"
              fill
              referrerPolicy="no-referrer"
              className="object-cover transition-transform duration-300 group-hover:scale-[1.03]"
              sizes="(max-width: 768px) 100vw, 30vw"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/30 to-transparent" />
            <div className="absolute bottom-4 inset-x-4 text-white">
              <p className="text-xs opacity-80">Wellness & Private Salons</p>
              <p className="font-display text-2xl font-semibold">Thermal Spa Sanctuary</p>
            </div>
          </Link>

          <Link
            href="/offers"
            className="group relative rounded-xl overflow-hidden border border-stone-200 dark:border-stone-800 min-h-[260px]"
          >
            <Image
              src="/images/cocktail-sommelier.jpg"
              alt="Vintage Barolo and Smoked Negroni"
              fill
              referrerPolicy="no-referrer"
              className="object-cover transition-transform duration-300 group-hover:scale-[1.03]"
              sizes="(max-width: 768px) 100vw, 30vw"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/30 to-transparent" />
            <div className="absolute bottom-4 inset-x-4 text-white">
              <p className="text-xs opacity-80">
                {offers.length > 0 ? `${offers.length} Active Packages` : 'Curated Packages'}
              </p>
              <p className="font-display text-2xl font-semibold">Seasonal Offers & Gift Cards</p>
            </div>
          </Link>
        </div>
      </section>

      {/* 5. Claim-to-Proof Verified Reviews & Partner Strip */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 space-y-8">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-stone-200 dark:border-stone-800 pb-4">
          <div>
            <p className="text-xs text-stone-500 dark:text-stone-400">04. Guest Trust & Ratings</p>
            <h2 className="font-display text-3xl font-semibold mt-1">Verified Stay & Dining Reflections</h2>
          </div>
          <Link href="/about#reviews" className="text-sm font-medium text-[var(--mv-accent)] dark:text-emerald-400 hover:underline">
            All Reviews & Press
          </Link>
        </div>

        {reviews.length === 0 ? (
          <div className="rounded-xl border border-dashed border-stone-300 dark:border-stone-700 bg-white/60 dark:bg-stone-900/60 p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4 text-xs">
            <p className="text-stone-600 dark:text-stone-400">
              Verified guest reflections appear here once signed-in guests publish stay or dining reviews.
            </p>
            <Link href="/about#reviews" className="rounded-lg border border-stone-300 dark:border-stone-700 px-3.5 py-2 font-medium whitespace-nowrap">
              Leave a Reflection
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {reviews.slice(0, 3).map((rev) => (
            <blockquote
              key={rev.id}
              className="rounded-xl bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-800 p-6 flex flex-col justify-between space-y-4"
            >
              <div className="space-y-2">
                <div className="flex items-center gap-1 text-[var(--mv-accent-secondary)]" aria-label={`${rev.rating} out of 5 stars`}>
                  {Array.from({ length: rev.rating }).map((_, idx) => (
                    <Star key={idx} className="w-3.5 h-3.5 fill-current" aria-hidden="true" />
                  ))}
                </div>
                <p className="font-semibold text-sm">{rev.title}</p>
                <p className="text-xs text-stone-600 dark:text-stone-400 leading-relaxed">
                  “{rev.comment}”
                </p>
              </div>
              <footer className="text-xs text-stone-500 pt-3 border-t border-stone-100 dark:border-stone-800 flex items-center justify-between">
                <span>{rev.authorName}</span>
                <span className="capitalize">{rev.domain}</span>
              </footer>
            </blockquote>
          ))}
        </div>
        )}
      </section>
    </div>
  );
}
