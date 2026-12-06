'use client';
/*
 * Copyright (c) [YEAR] [OWNER_LEGAL_NAME]. All rights reserved.
 * Licensed under the Proprietary Commercial License (SEE LICENSE IN LICENSE).
 */

import React, { createContext, useContext, useEffect, useState } from 'react';
import { CurrencyCode, DICTIONARIES, LocaleCode, formatMoney } from './dictionaries';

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

export function I18nProvider({ children }: { children: React.ReactNode }) {
  const [locale, setLocale] = useState<LocaleCode>('en');
  const [currency, setCurrency] = useState<CurrencyCode>('USD');

  const dir: 'ltr' | 'rtl' = locale === 'ar' ? 'rtl' : 'ltr';

  useEffect(() => {
    document.documentElement.lang = locale;
    document.documentElement.dir = dir;
  }, [locale, dir]);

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
