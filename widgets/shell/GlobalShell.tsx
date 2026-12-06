'use client';
/*
 * Copyright (c) [YEAR] [OWNER_LEGAL_NAME]. All rights reserved.
 * Licensed under the Proprietary Commercial License (SEE LICENSE IN LICENSE).
 */

import React, { useEffect, useState } from 'react';
import dynamic from 'next/dynamic';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  ArrowUp,
  Bell,
  Home,
  Menu,
  Moon,
  Search,
  ShoppingBag,
  Sun,
  User,
  UtensilsCrossed,
  BedDouble,
  X,
} from 'lucide-react';
import { useTheme } from '../../shared/theme/ThemeProvider';
import { CurrencyCode, LocaleCode } from '../../shared/i18n/dictionaries';
import { useI18n } from '../../shared/i18n/I18nProvider';
import { usePlatformData } from '../../shared/api/dal/PlatformDataProvider';
import { useAuth } from '../../shared/api/auth/AuthProvider';
import { useCart } from '../../shared/api/dal/CartProvider';
import { PWAInstallButton, OfflineIndicator } from '../../shared/pwa/PwaSupport';
import { PlatformMode } from '../../shared/config/tenants';
import { getPublicLicensingDisplay } from '../../shared/lib/licensing-public';
import { buildHospitalityNotifications } from '../../shared/lib/notifications';

const CommandPalette = dynamic(
  () => import('./CommandPalette').then((m) => m.CommandPalette),
  { ssr: false }
);
const CartCheckoutDrawer = dynamic(
  () => import('../../features/ordering/CartCheckoutDrawer').then((m) => m.CartCheckoutDrawer),
  { ssr: false }
);
const LiveChatWidget = dynamic(
  () => import('../../features/location/LiveChatWidget').then((m) => m.LiveChatWidget),
  { ssr: false }
);

export function GlobalShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const { mode, toggleMode, tokens } = useTheme();
  const { locale, setLocale, currency, setCurrency, t } = useI18n();
  const {
    platformMode,
    setPlatformMode,
    branchId,
    setBranchId,
    activeBranch,
    allBranches,
    adapterId,
    domainVersions,
    fetchDomainQuery,
    notifications,
    setDomainNotifications,
    readNotificationIds,
    markNotificationRead,
    markAllNotificationsRead,
    toasts,
    dismissToast,
  } = usePlatformData();
  const { user, isVerifiedAdmin, stopImpersonation } = useAuth();
  const { itemCount, isCartOpen, setCartOpen } = useCart();

  const [scrollPct, setScrollPct] = useState(0);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [megaMenuOpen, setMegaMenuOpen] = useState(false);
  const [cookieAccepted, setCookieAccepted] = useState(true);
  const [announcementDismissed, setAnnouncementDismissed] = useState(false);

  useEffect(() => {
    queueMicrotask(() => {
      try {
        const seen = localStorage.getItem('valmont_cookie_ack');
        if (!seen) setCookieAccepted(false);
      } catch {
        setCookieAccepted(true);
      }
    });
  }, []);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setSearchOpen((prev) => !prev);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  useEffect(() => {
    const onScroll = () => {
      const doc = document.documentElement;
      const total = doc.scrollHeight - doc.clientHeight;
      setScrollPct(total > 0 ? Math.min(100, Math.round((window.scrollY / total) * 100)) : 0);
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    let active = true;
    const canFetch = adapterId === 'mock' || (user.id !== 'guest' && user.emailVerified);
    if (!canFetch) {
      queueMicrotask(() => {
        if (active) setDomainNotifications([]);
      });
      return () => {
        active = false;
      };
    }

    const timer = window.setTimeout(() => {
      if (!active) return;
      void Promise.all([
        fetchDomainQuery('orders', { branchId }).catch(() => ({ items: [] })),
        fetchDomainQuery('reservations', { branchId }).catch(() => ({ items: [] })),
        fetchDomainQuery('bookings', { branchId }).catch(() => ({ items: [] })),
        isVerifiedAdmin
          ? fetchDomainQuery('inventory', { branchId }).catch(() => ({ items: [] }))
          : Promise.resolve({ items: [] }),
      ]).then(([ordersRes, resRes, bkgRes, invRes]) => {
        if (!active) return;
        const built = buildHospitalityNotifications({
          branchName: activeBranch.shortName,
          isStaff: isVerifiedAdmin,
          orders: ordersRes.items as never[],
          reservations: resRes.items as never[],
          bookings: bkgRes.items as never[],
          inventory: invRes.items as never[],
          readIds: readNotificationIds,
        });
        setDomainNotifications(built);
      });
    }, 500);

    return () => {
      active = false;
      window.clearTimeout(timer);
    };
  }, [
    adapterId,
    branchId,
    activeBranch.shortName,
    domainVersions.orders,
    domainVersions.reservations,
    domainVersions.bookings,
    domainVersions.inventory,
    fetchDomainQuery,
    isVerifiedAdmin,
    readNotificationIds,
    setDomainNotifications,
    user.emailVerified,
    user.id,
  ]);

  const navItems = [
    { href: '/menu', label: t('nav.dining', 'Dining'), visible: platformMode !== 'hotel' },
    { href: '/rooms', label: t('nav.rooms', 'Rooms'), visible: platformMode !== 'restaurant' },
    { href: '/services', label: t('nav.services', 'Services'), visible: platformMode !== 'restaurant' },
    { href: '/offers', label: t('nav.offers', 'Offers'), visible: true },
    { href: '/events', label: t('nav.events', 'Events'), visible: true },
  ].filter((n) => n.visible);

  const unreadCount = notifications.filter((n) => !n.read).length;

  const isConsole = pathname?.startsWith('/admin');

  const pathSegments = (pathname || '/')
    .split('/')
    .filter(Boolean)
    .map((seg, idx, arr) => ({
      label: seg.charAt(0).toUpperCase() + seg.slice(1),
      href: '/' + arr.slice(0, idx + 1).join('/'),
    }));

  return (
    <div className="min-h-screen flex flex-col bg-[var(--mv-bg-light)] dark:bg-[var(--mv-bg-dark)] text-stone-900 dark:text-stone-100">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:start-2 focus:z-50 focus:px-4 focus:py-2 focus:bg-stone-900 focus:text-white focus:rounded-lg text-xs"
      >
        {t('shell.skipToContent', 'Skip to content')}
      </a>

      {/* Scroll Progress Hairline */}
      <div
        className="fixed top-0 start-0 h-0.5 bg-[var(--mv-accent)] z-50 transition-transform duration-150 origin-start no-print"
        style={{ width: '100%', transform: `scaleX(${scrollPct / 100})` }}
        aria-hidden="true"
      />

      {/* Support Impersonation Banner */}
      {user.impersonatedBy && (
        <div className="bg-amber-900 text-amber-50 px-4 py-2 text-xs flex items-center justify-between">
          <span>
            Support Impersonation Active: Viewing as <strong>{user.fullName}</strong> ({user.email})
          </span>
          <button
            type="button"
            onClick={stopImpersonation}
            className="rounded bg-amber-200 text-stone-950 px-2.5 py-0.5 font-medium"
          >
            Exit Impersonation
          </button>
        </div>
      )}

      {/* Slim Non-Sticky Announcement & Platform Utility Strip */}
      {!announcementDismissed && !isConsole && (
        <div className="border-b border-stone-200/80 dark:border-stone-800 bg-stone-100/80 dark:bg-stone-900/70 text-xs no-print">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 min-h-9 py-1.5 flex items-center justify-between gap-3">
            <div className="flex items-center gap-2 min-w-0 flex-1">
              <span className="text-stone-600 dark:text-stone-300 truncate">
                {t('shell.announcement', 'Winter Sanctuary: Complimentary 3rd Night · Code STAY3PAY2')}
              </span>
              <button
                type="button"
                onClick={() => setAnnouncementDismissed(true)}
                aria-label="Dismiss announcement"
                className="text-stone-400 hover:text-stone-700 dark:hover:text-stone-200 shrink-0"
              >
                <X className="w-3 h-3" />
              </button>
            </div>

            <div className="hidden md:flex items-center gap-2 shrink-0">
              <label htmlFor="util-branch" className="sr-only">Branch</label>
              <select
                id="util-branch"
                value={branchId}
                onChange={(e) => setBranchId(e.target.value)}
                className="bg-transparent text-xs font-medium text-stone-700 dark:text-stone-300 outline-none cursor-pointer"
              >
                {allBranches.map((b) => (
                  <option key={b.id} value={b.id} className="bg-white dark:bg-stone-900">
                    {b.shortName}
                  </option>
                ))}
              </select>
              <span aria-hidden="true" className="text-stone-300 dark:text-stone-700">·</span>
              <label htmlFor="util-mode" className="sr-only">Platform mode</label>
              <select
                id="util-mode"
                value={platformMode}
                onChange={(e) => setPlatformMode(e.target.value as PlatformMode)}
                className="bg-transparent text-xs font-medium text-stone-700 dark:text-stone-300 outline-none cursor-pointer"
              >
                <option value="combined" className="bg-white dark:bg-stone-900">Combined</option>
                <option value="restaurant" className="bg-white dark:bg-stone-900">Restaurant Only</option>
                <option value="hotel" className="bg-white dark:bg-stone-900">Hotel Only</option>
              </select>
              <span aria-hidden="true" className="text-stone-300 dark:text-stone-700">·</span>
              <label htmlFor="util-locale" className="sr-only">Language</label>
              <select
                id="util-locale"
                value={locale}
                onChange={(e) => setLocale(e.target.value as LocaleCode)}
                className="bg-transparent text-xs font-medium text-stone-700 dark:text-stone-300 outline-none cursor-pointer"
              >
                <option value="en" className="bg-white dark:bg-stone-900">EN</option>
                <option value="fr" className="bg-white dark:bg-stone-900">FR</option>
                <option value="ar" className="bg-white dark:bg-stone-900">AR (RTL)</option>
              </select>
              <label htmlFor="util-currency" className="sr-only">Currency</label>
              <select
                id="util-currency"
                value={currency}
                onChange={(e) => setCurrency(e.target.value as CurrencyCode)}
                className="bg-transparent text-xs font-mono text-stone-700 dark:text-stone-300 outline-none cursor-pointer"
              >
                {(['USD', 'EUR', 'GBP', 'CHF', 'AED'] as const).map((c) => (
                  <option key={c} value={c} className="bg-white dark:bg-stone-900">{c}</option>
                ))}
              </select>
              <button
                type="button"
                onClick={toggleMode}
                aria-label="Toggle color theme"
                className="p-1 text-stone-600 dark:text-stone-300 hover:text-stone-900 dark:hover:text-white"
              >
                {mode === 'dark' ? <Sun className="w-3.5 h-3.5" /> : <Moon className="w-3.5 h-3.5" />}
              </button>
              <button
                type="button"
                onClick={() => setSearchOpen(true)}
                aria-label="Open command search"
                className="p-1 text-stone-600 dark:text-stone-300 hover:text-stone-900 dark:hover:text-white"
              >
                <Search className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => setNotifOpen((o) => !o)}
                aria-label={`Notifications${unreadCount > 0 ? ` (${unreadCount} unread)` : ''}`}
                className="relative p-1 text-stone-600 dark:text-stone-300 hover:text-stone-900 dark:hover:text-white inline-flex items-center gap-1"
              >
                <Bell className="w-3.5 h-3.5" />
                {unreadCount > 0 && (
                  <span className="font-mono tabular-nums text-[10px] font-semibold text-[var(--mv-accent)] dark:text-emerald-400">
                    {unreadCount}
                  </span>
                )}
              </button>
              <button
                type="button"
                onClick={() => setCartOpen(true)}
                aria-label="Open dining bag"
                className="inline-flex items-center gap-1 text-stone-700 dark:text-stone-200 font-medium hover:underline whitespace-nowrap"
              >
                <ShoppingBag className="w-3.5 h-3.5" aria-hidden="true" />
                <span className="font-mono tabular-nums">{itemCount}</span>
              </button>
              <Link href="/account" className="text-stone-700 dark:text-stone-200 hover:underline whitespace-nowrap">
                {t('nav.account', 'Account')}
              </Link>
              <Link href="/admin" className="text-[var(--mv-accent)] dark:text-emerald-400 font-medium hover:underline whitespace-nowrap">
                {t('nav.console', 'Operations')}
              </Link>
            </div>
          </div>
        </div>
      )}

      {/* Notification Center Popover */}
      {notifOpen && (
        <div className="fixed top-12 end-4 z-50 w-80 rounded-xl bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-800 shadow-xl p-4 space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-xs font-semibold">{t('shell.notifications', 'Notification Center')}</h3>
            <div className="flex items-center gap-2 text-xs">
              <button type="button" onClick={markAllNotificationsRead} className="text-[var(--mv-accent)] hover:underline">
                {t('shell.markAllRead', 'Mark all read')}
              </button>
              <button type="button" onClick={() => setNotifOpen(false)} aria-label="Close notifications">
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
          <div className="space-y-2 max-h-64 overflow-y-auto">
            {notifications.length === 0 ? (
              <p className="text-xs text-stone-500 dark:text-stone-400 py-4 text-center">
                {t('shell.noAlerts', 'No new operational or guest alerts.')}
              </p>
            ) : (
              notifications.map((n) => (
                <div
                  key={n.id}
                  className={`p-2.5 rounded-lg border text-xs ${n.read ? 'border-stone-100 dark:border-stone-800 opacity-70' : 'border-stone-300 dark:border-stone-700 bg-stone-50 dark:bg-stone-800/50'}`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <p className="font-medium">{n.title}</p>
                    {!n.read && (
                      <button
                        type="button"
                        onClick={() => markNotificationRead(n.id)}
                        className="text-[10px] text-[var(--mv-accent)] hover:underline shrink-0"
                      >
                        Read
                      </button>
                    )}
                  </div>
                  <p className="text-stone-500 dark:text-stone-400 mt-0.5">{n.message}</p>
                  <div className="flex items-center justify-between mt-1 text-[11px] text-stone-400">
                    <span>{n.timestamp}</span>
                    {n.href && (
                      <Link
                        href={n.href}
                        onClick={() => {
                          markNotificationRead(n.id);
                          setNotifOpen(false);
                        }}
                        className="text-[var(--mv-accent)] dark:text-emerald-400 hover:underline font-medium"
                      >
                        Open
                      </Link>
                    )}
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {/* Sticky 3-Zone Top Bar Contract Header */}
      <header className="sticky top-0 z-30 border-b border-stone-200/80 dark:border-stone-800/80 bg-[var(--mv-bg-light)]/95 dark:bg-[var(--mv-bg-dark)]/95 backdrop-blur-md no-print">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-8">
          {/* Zone 1: Single-line Brand Wordmark */}
          <Link
            href="/"
            className="font-display text-xl sm:text-2xl font-semibold tracking-tight whitespace-nowrap shrink-0"
          >
            {tokens.brandName}
          </Link>

          {/* Zone 2: 4-5 Concise Single-Line Nav Links */}
          <nav
            aria-label="Primary navigation"
            className="hidden md:flex items-center gap-6 text-sm font-medium text-stone-600 dark:text-stone-300"
            onMouseEnter={() => setMegaMenuOpen(true)}
            onMouseLeave={() => setMegaMenuOpen(false)}
          >
            {navItems.map((item) => {
              const active = pathname === item.href;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`whitespace-nowrap shrink-0 transition-colors hover:text-stone-950 dark:hover:text-white ${
                    active ? 'text-stone-950 dark:text-white underline underline-offset-8 decoration-[var(--mv-accent)]' : ''
                  }`}
                >
                  {item.label}
                </Link>
              );
            })}
          </nav>

          {/* Zone 3: 1 Primary Action + Mobile Drawer Button */}
          <div className="flex items-center gap-3 shrink-0">
            <Link
              href={platformMode === 'hotel' ? '/rooms' : '/reservations'}
              className="hidden sm:inline-flex items-center justify-center rounded-lg bg-[var(--mv-accent)] text-white px-4 py-2 text-xs font-medium hover:opacity-90 transition-opacity whitespace-nowrap shrink-0"
            >
              {t('nav.bookNow', 'Book & Order')}
            </Link>
            <button
              type="button"
              onClick={() => setMobileMenuOpen((v) => !v)}
              aria-label="Toggle navigation drawer"
              aria-expanded={mobileMenuOpen}
              className="md:hidden p-2 rounded-lg border border-stone-300 dark:border-stone-700"
            >
              {mobileMenuOpen ? <X className="w-4 h-4" /> : <Menu className="w-4 h-4" />}
            </button>
          </div>
        </div>

        {/* Desktop Mega Menu Panel */}
        {megaMenuOpen && (
          <div
            onMouseEnter={() => setMegaMenuOpen(true)}
            onMouseLeave={() => setMegaMenuOpen(false)}
            className="hidden md:block absolute inset-x-0 border-b border-stone-200 dark:border-stone-800 bg-white dark:bg-stone-900 shadow-lg"
          >
            <div className="max-w-7xl mx-auto px-6 py-6 grid grid-cols-4 gap-8 text-xs">
              <div className="space-y-2">
                <p className="font-semibold text-stone-900 dark:text-stone-100">Culinary & Cellar</p>
                <Link href="/menu" onClick={() => setMegaMenuOpen(false)} className="block text-stone-600 dark:text-stone-400 hover:underline">Seasonal À La Carte & Tasting</Link>
                <Link href="/reservations" onClick={() => setMegaMenuOpen(false)} className="block text-stone-600 dark:text-stone-400 hover:underline">Interactive Floor-Map Booking</Link>
                <Link href="/menu?period=wine" onClick={() => setMegaMenuOpen(false)} className="block text-stone-600 dark:text-stone-400 hover:underline">Sommelier Wine Cellar</Link>
              </div>
              <div className="space-y-2">
                <p className="font-semibold text-stone-900 dark:text-stone-100">Sanctuary Suites</p>
                <Link href="/rooms" onClick={() => setMegaMenuOpen(false)} className="block text-stone-600 dark:text-stone-400 hover:underline">Suites & 360° Panoramic Tours</Link>
                <Link href="/services" onClick={() => setMegaMenuOpen(false)} className="block text-stone-600 dark:text-stone-400 hover:underline">Thermal Spa & Concierge</Link>
                <Link href="/services#events" onClick={() => setMegaMenuOpen(false)} className="block text-stone-600 dark:text-stone-400 hover:underline">Private Salons & Weddings</Link>
              </div>
              <div className="space-y-2">
                <p className="font-semibold text-stone-900 dark:text-stone-100">Maison & Trust</p>
                <Link href="/about" onClick={() => setMegaMenuOpen(false)} className="block text-stone-600 dark:text-stone-400 hover:underline">Heritage, Chefs & Sustainability</Link>
                <Link href="/events" onClick={() => setMegaMenuOpen(false)} className="block text-stone-600 dark:text-stone-400 hover:underline">Events & Branch Locator</Link>
                <Link href="/offers" onClick={() => setMegaMenuOpen(false)} className="block text-stone-600 dark:text-stone-400 hover:underline">Gift Cards & Loyalty Tiers</Link>
              </div>
              <div className="space-y-2">
                <p className="font-semibold text-stone-900 dark:text-stone-100">Portals</p>
                <Link href="/account" onClick={() => setMegaMenuOpen(false)} className="block text-stone-600 dark:text-stone-400 hover:underline">Guest Account & GDPR Data</Link>
                <Link href="/admin" onClick={() => setMegaMenuOpen(false)} className="block text-[var(--mv-accent)] dark:text-emerald-400 font-medium hover:underline">Staff & Admin Operations Console</Link>
              </div>
            </div>
          </div>
        )}

        {/* Mobile Drawer */}
        {mobileMenuOpen && (
          <div className="md:hidden border-t border-stone-200 dark:border-stone-800 bg-white dark:bg-stone-900 px-4 py-4 space-y-4">
            <div className="space-y-1">
              {navItems.map((item) => (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={() => setMobileMenuOpen(false)}
                  className="block py-2 text-sm font-medium border-b border-stone-100 dark:border-stone-800"
                >
                  {item.label}
                </Link>
              ))}
            </div>
            <div className="grid grid-cols-2 gap-2 text-xs">
              <select
                aria-label="Mobile branch"
                value={branchId}
                onChange={(e) => setBranchId(e.target.value)}
                className="rounded-lg border border-stone-200 dark:border-stone-700 bg-transparent px-2.5 py-1.5"
              >
                {allBranches.map((b) => (
                  <option key={b.id} value={b.id} className="bg-white dark:bg-stone-900">{b.shortName}</option>
                ))}
              </select>
              <select
                aria-label="Mobile platform mode"
                value={platformMode}
                onChange={(e) => setPlatformMode(e.target.value as PlatformMode)}
                className="rounded-lg border border-stone-200 dark:border-stone-700 bg-transparent px-2.5 py-1.5"
              >
                <option value="combined" className="bg-white dark:bg-stone-900">Combined</option>
                <option value="restaurant" className="bg-white dark:bg-stone-900">Restaurant Only</option>
                <option value="hotel" className="bg-white dark:bg-stone-900">Hotel Only</option>
              </select>
              <select
                aria-label="Mobile language"
                value={locale}
                onChange={(e) => setLocale(e.target.value as LocaleCode)}
                className="rounded-lg border border-stone-200 dark:border-stone-700 bg-transparent px-2.5 py-1.5"
              >
                <option value="en" className="bg-white dark:bg-stone-900">English (EN)</option>
                <option value="fr" className="bg-white dark:bg-stone-900">Français (FR)</option>
                <option value="ar" className="bg-white dark:bg-stone-900">العربية (RTL)</option>
              </select>
              <select
                aria-label="Mobile currency"
                value={currency}
                onChange={(e) => setCurrency(e.target.value as CurrencyCode)}
                className="rounded-lg border border-stone-200 dark:border-stone-700 bg-transparent px-2.5 py-1.5 font-mono"
              >
                {(['USD', 'EUR', 'GBP', 'CHF', 'AED'] as const).map((c) => (
                  <option key={c} value={c} className="bg-white dark:bg-stone-900">{c}</option>
                ))}
              </select>
            </div>
            <div className="flex items-center justify-between gap-2 text-xs">
              <button
                type="button"
                onClick={toggleMode}
                className="flex-1 py-2 px-3 rounded-lg border border-stone-200 dark:border-stone-700 inline-flex items-center justify-center gap-1.5"
              >
                {mode === 'dark' ? <Sun className="w-3.5 h-3.5" /> : <Moon className="w-3.5 h-3.5" />}
                {mode === 'dark' ? 'Light Theme' : 'Dark Theme'}
              </button>
              <button
                type="button"
                onClick={() => { setMobileMenuOpen(false); setSearchOpen(true); }}
                className="flex-1 py-2 px-3 rounded-lg border border-stone-200 dark:border-stone-700 inline-flex items-center justify-center gap-1.5"
              >
                <Search className="w-3.5 h-3.5" />
                Search
              </button>
            </div>
            <div className="grid grid-cols-2 gap-2 text-xs">
              <Link href="/reservations" onClick={() => setMobileMenuOpen(false)} className="py-2 px-3 rounded-lg bg-[var(--mv-accent)] text-white text-center font-medium">
                Reserve Table
              </Link>
              <Link href="/admin" onClick={() => setMobileMenuOpen(false)} className="py-2 px-3 rounded-lg border border-stone-300 dark:border-stone-700 text-center font-medium">
                Operations Console
              </Link>
            </div>
          </div>
        )}
      </header>

      {/* Breadcrumbs on interior pages */}
      {pathname && pathname !== '/' && !isConsole && (
        <nav aria-label="Breadcrumb" className="max-w-7xl w-full mx-auto px-4 sm:px-6 pt-4 text-xs text-stone-500 dark:text-stone-400 flex items-center gap-2 no-print">
          <Link href="/" className="hover:underline">{t('nav.home', 'Home')}</Link>
          {pathSegments.map((seg) => (
            <React.Fragment key={seg.href}>
              <span aria-hidden="true">/</span>
              <Link href={seg.href} className="hover:underline text-stone-800 dark:text-stone-200">{seg.label}</Link>
            </React.Fragment>
          ))}
        </nav>
      )}

      {/* Main Content */}
      <main id="main-content" className="flex-1 pb-20 md:pb-0">
        {children}
      </main>

      {/* Sitemap Footer */}
      {!isConsole && (
        <footer className="border-t border-stone-200 dark:border-stone-800 bg-white dark:bg-stone-950 mt-16 no-print">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 py-12 grid grid-cols-2 md:grid-cols-5 gap-8 text-xs">
            <div className="col-span-2 md:col-span-1 space-y-3">
              <p className="font-display text-lg font-semibold">{tokens.brandName}</p>
              <p className="text-stone-500 dark:text-stone-400 leading-relaxed">
                {tokens.brandSubtitle}. Operating across Paris, Geneva, and Milan.
              </p>
              <PWAInstallButton />
            </div>
            <div className="space-y-2">
              <p className="font-semibold">{t('shell.footerCulinary', 'Dining')}</p>
              <Link href="/menu" className="block text-stone-500 hover:underline">{t('shell.footerMenu', 'Seasonal Menu')}</Link>
              <Link href="/reservations" className="block text-stone-500 hover:underline">{t('shell.footerReservations', 'Table Reservations')}</Link>
              <Link href="/menu?period=wine" className="block text-stone-500 hover:underline">{t('shell.footerCellar', 'Wine Cellar')}</Link>
            </div>
            <div className="space-y-2">
              <p className="font-semibold">{t('shell.footerHotel', 'Hotel & Services')}</p>
              <Link href="/rooms" className="block text-stone-500 hover:underline">{t('shell.footerSuites', 'Suites & Rates')}</Link>
              <Link href="/services" className="block text-stone-500 hover:underline">{t('shell.footerSpa', 'Thermal Spa & Concierge')}</Link>
              <Link href="/offers" className="block text-stone-500 hover:underline">{t('shell.footerOffers', 'Offers & Gift Cards')}</Link>
            </div>
            <div className="space-y-2">
              <p className="font-semibold">{t('shell.footerMaison', 'Maison')}</p>
              <Link href="/about" className="block text-stone-500 hover:underline">{t('shell.footerAbout', 'Story, Chefs & Press')}</Link>
              <Link href="/events" className="block text-stone-500 hover:underline">{t('shell.footerEvents', 'Events & Locator')}</Link>
              <Link href="/location" className="block text-stone-500 hover:underline">{t('shell.footerContact', 'Contact & Hours')}</Link>
              <Link href="/support" className="block text-stone-500 hover:underline">{t('shell.footerSupport', 'Support Desk')}</Link>
            </div>
            <div className="space-y-2">
              <p className="font-semibold">{t('shell.footerPlatform', 'Platform')}</p>
              <Link href="/account" className="block text-stone-500 hover:underline">{t('shell.footerGuestPortal', 'Guest Portal')}</Link>
              <Link href="/admin" className="block text-stone-500 hover:underline">{t('shell.footerOpsConsole', 'Operations Console')}</Link>
              <Link href="/legal" className="block text-stone-500 hover:underline">{t('shell.footerLicense', 'Commercial License & Legal')}</Link>
              <Link href="/buy" className="block text-stone-500 hover:underline">{t('shell.footerAcquire', 'Acquire Platform')}</Link>
              <button
                type="button"
                onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
                className="inline-flex items-center gap-1 text-stone-500 hover:underline pt-1"
              >
                <ArrowUp className="w-3 h-3" aria-hidden="true" />
                {t('common.backToTop', 'Back to Top')}
              </button>
            </div>
          </div>
          <div className="border-t border-stone-200 dark:border-stone-800 px-4 sm:px-6 py-4 max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-stone-500">
            <span>
              © {getPublicLicensingDisplay().copyrightYear} {getPublicLicensingDisplay().owner} · {getPublicLicensingDisplay().productName}. All rights reserved.
            </span>
            <span className="flex flex-wrap items-center justify-center gap-x-3 gap-y-1">
              <Link href="/privacy" className="hover:underline hover:text-stone-800 dark:hover:text-stone-200">
                {t('shell.privacy', 'Privacy')}
              </Link>
              <Link href="/terms" className="hover:underline hover:text-stone-800 dark:hover:text-stone-200">
                {t('shell.terms', 'Terms')}
              </Link>
              <Link href="/refund-policy" className="hover:underline hover:text-stone-800 dark:hover:text-stone-200">
                {t('shell.refundPolicy', 'Refund Policy')}
              </Link>
              <Link href="/support" className="hover:underline hover:text-stone-800 dark:hover:text-stone-200">
                {t('shell.footerSupport', 'Support')}
              </Link>
              <Link href="/legal" className="underline hover:text-stone-800 dark:hover:text-stone-200">
                {t('shell.footerLicense', 'Proprietary License')}
              </Link>
            </span>
          </div>
        </footer>
      )}

      {/* Mobile Bottom Tab Bar (Compact <= 56px) */}
      {!isConsole && (
        <nav
          aria-label="Mobile quick navigation"
          className="md:hidden fixed bottom-0 inset-x-0 z-30 h-14 bg-white/95 dark:bg-stone-950/95 backdrop-blur-md border-t border-stone-200 dark:border-stone-800 grid grid-cols-5 text-[11px] no-print"
        >
          <Link href="/" className="flex flex-col items-center justify-center gap-0.5 text-stone-600 dark:text-stone-300">
            <Home className="w-4 h-4" aria-hidden="true" />
            <span>{t('nav.home', 'Home')}</span>
          </Link>
          <Link href="/menu" className="flex flex-col items-center justify-center gap-0.5 text-stone-600 dark:text-stone-300">
            <UtensilsCrossed className="w-4 h-4" aria-hidden="true" />
            <span>{t('nav.dining', 'Menu')}</span>
          </Link>
          <Link href="/rooms" className="flex flex-col items-center justify-center gap-0.5 text-stone-600 dark:text-stone-300">
            <BedDouble className="w-4 h-4" aria-hidden="true" />
            <span>{t('nav.stays', 'Stays')}</span>
          </Link>
          <button
            type="button"
            onClick={() => setCartOpen(true)}
            className="flex flex-col items-center justify-center gap-0.5 text-stone-600 dark:text-stone-300"
          >
            <ShoppingBag className="w-4 h-4" aria-hidden="true" />
            <span>{t('nav.bag', 'Bag')} ({itemCount})</span>
          </button>
          <Link href="/account" className="flex flex-col items-center justify-center gap-0.5 text-stone-600 dark:text-stone-300">
            <User className="w-4 h-4" aria-hidden="true" />
            <span>{t('nav.account', 'Account')}</span>
          </Link>
        </nav>
      )}

      {/* Cookie Consent Banner */}
      {!cookieAccepted && !isConsole && (
        <div
          role="region"
          aria-label="Cookie consent"
          className="fixed bottom-20 start-3 end-20 sm:start-6 sm:end-auto sm:bottom-5 z-30 sm:w-[420px] rounded-xl bg-white/95 dark:bg-stone-900/95 backdrop-blur-md border border-stone-200 dark:border-stone-800 shadow-lg px-4 py-2.5 text-xs flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 no-print"
        >
          <p className="text-stone-600 dark:text-stone-300 leading-snug">
            <strong className="text-stone-900 dark:text-stone-100">{t('shell.cookieTitle', 'Privacy:')}</strong>{' '}
            {t('shell.cookieBody', 'Essential booking storage & optional analytics.')}
          </p>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => {
                setCookieAccepted(true);
                try { localStorage.setItem('valmont_cookie_ack', '1'); } catch {}
              }}
              className="rounded-lg bg-[var(--mv-accent)] text-white px-3 py-1.5 font-medium whitespace-nowrap"
            >
              {t('common.accept', 'Accept')}
            </button>
            <Link
              href="/account#privacy"
              onClick={() => setCookieAccepted(true)}
              className="rounded-lg border border-stone-300 dark:border-stone-700 px-2.5 py-1.5 whitespace-nowrap"
            >
              {t('common.preferences', 'Preferences')}
            </Link>
            <button
              type="button"
              onClick={() => {
                setCookieAccepted(true);
                try { localStorage.setItem('valmont_cookie_ack', '1'); } catch {}
              }}
              aria-label="Close cookie banner"
              className="text-stone-400 hover:text-stone-700 p-1"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      )}

      {/* Toast Stream */}
      <div className="fixed top-20 end-4 z-50 space-y-2 pointer-events-none">
        {toasts.map((toast) => (
          <div
            key={toast.id}
            className="pointer-events-auto w-72 rounded-xl bg-stone-900 dark:bg-stone-100 text-white dark:text-stone-900 p-3.5 shadow-xl text-xs flex items-start justify-between gap-2"
          >
            <div>
              <p className="font-semibold">{toast.title}</p>
              {toast.description && <p className="opacity-80 mt-0.5">{toast.description}</p>}
            </div>
            <button type="button" onClick={() => dismissToast(toast.id)} aria-label="Dismiss notification">
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        ))}
      </div>

      {searchOpen && <CommandPalette open={searchOpen} onClose={() => setSearchOpen(false)} />}
      {isCartOpen && <CartCheckoutDrawer />}
      {!isConsole && <LiveChatWidget />}
      <OfflineIndicator />
    </div>
  );
}
