'use client';
/*
 * Copyright (c) [YEAR] [OWNER_LEGAL_NAME]. All rights reserved.
 * Licensed under the Proprietary Commercial License (SEE LICENSE IN LICENSE).
 */

import React, { createContext, useCallback, useContext, useEffect, useLayoutEffect, useState } from 'react';
import {
  CURRENCY_STORAGE_KEY,
  CurrencyCode,
  DICTIONARIES,
  LOCALE_COOKIE_NAME,
  LocaleCode,
  formatMoney,
  getLocaleDirection,
  isSupportedCurrency,
  isSupportedLocale,
} from './dictionaries';

const useIsomorphicLayoutEffect = typeof window !== 'undefined' ? useLayoutEffect : useEffect;

interface I18nContextValue {
  locale: LocaleCode;
  dir: 'ltr' | 'rtl';
  setLocale: (loc: LocaleCode) => void;
  currency: CurrencyCode;
  setCurrency: (cur: CurrencyCode) => void;
  t: (key: string, fallback?: string) => string;
  money: (centsUSD: number) => string;
}

const I18nContext = createContext<I18nContextValue | null>(null);

function readCookieLocale(): LocaleCode | null {
  if (typeof document === 'undefined') return null;
  const match = document.cookie
    .split(';')
    .map((part) => part.trim())
    .find((part) => part.startsWith(`${LOCALE_COOKIE_NAME}=`));
  const value = match ? decodeURIComponent(match.slice(LOCALE_COOKIE_NAME.length + 1)) : '';
  return isSupportedLocale(value) ? value : null;
}

export function I18nProvider({
  children,
  initialLocale = 'en',
}: {
  children: React.ReactNode;
  initialLocale?: LocaleCode;
}) {
  const [locale, setLocaleState] = useState<LocaleCode>(initialLocale);
  const [currency, setCurrencyState] = useState<CurrencyCode>('USD');

  const dir = getLocaleDirection(locale);

  useIsomorphicLayoutEffect(() => {
    try {
      const cookieLocale = readCookieLocale();
      if (cookieLocale) {
        setLocaleState((prev) => (prev === cookieLocale ? prev : cookieLocale));
        document.documentElement.lang = cookieLocale;
        document.documentElement.dir = getLocaleDirection(cookieLocale);
      }
      const storedCurrency = localStorage.getItem(CURRENCY_STORAGE_KEY);
      if (isSupportedCurrency(storedCurrency)) {
        setCurrencyState(storedCurrency);
      }
    } catch {
      // Ignore storage errors in restricted contexts
    }
  }, []);

  useEffect(() => {
    document.documentElement.lang = locale;
    document.documentElement.dir = dir;
  }, [locale, dir]);

  const setLocale = useCallback((next: LocaleCode) => {
    setLocaleState(next);
    try {
      document.cookie = `${LOCALE_COOKIE_NAME}=${next}; path=/; max-age=31536000; SameSite=Lax`;
    } catch {
      // Ignore cookie write failure
    }
  }, []);

  const setCurrency = useCallback((next: CurrencyCode) => {
    setCurrencyState(next);
    try {
      localStorage.setItem(CURRENCY_STORAGE_KEY, next);
    } catch {
      // Ignore storage write failure
    }
  }, []);

  const t = (key: string, fallback?: string) => DICTIONARIES[locale]?.[key] || fallback || key;
  const money = (centsUSD: number) => formatMoney(centsUSD, currency, locale);

  return (
    <I18nContext.Provider value={{ locale, dir, setLocale, currency, setCurrency, t, money }}>
      {children}
    </I18nContext.Provider>
  );
}

export function useI18n() {
  const ctx = useContext(I18nContext);
  if (!ctx) throw new Error('useI18n must be used inside I18nProvider');
  return ctx;
}
