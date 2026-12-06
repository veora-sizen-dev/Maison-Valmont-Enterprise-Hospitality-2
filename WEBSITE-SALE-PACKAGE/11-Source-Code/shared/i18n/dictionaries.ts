/*
 * Copyright (c) [YEAR] [OWNER_LEGAL_NAME]. All rights reserved.
 * Licensed under the Proprietary Commercial License (SEE LICENSE IN LICENSE).
 */
export type LocaleCode = 'en' | 'fr' | 'ar';
export type CurrencyCode = 'USD' | 'EUR' | 'GBP' | 'CHF' | 'AED';

export const CURRENCY_RATES_FROM_USD: Record<CurrencyCode, number> = {
  USD: 1,
  EUR: 0.92,
  GBP: 0.79,
  CHF: 0.88,
  AED: 3.67,
};

export function formatMoney(
  centsUSD: number,
  currency: CurrencyCode = 'USD',
  locale: LocaleCode = 'en'
): string {
  const rate = CURRENCY_RATES_FROM_USD[currency] ?? 1;
  const converted = (centsUSD / 100) * rate;
  const intlLocale = locale === 'fr' ? 'fr-FR' : locale === 'ar' ? 'ar-AE' : 'en-US';
  return new Intl.NumberFormat(intlLocale, {
    style: 'currency',
    currency,
    minimumFractionDigits: converted % 1 === 0 ? 0 : 2,
    maximumFractionDigits: 2,
  }).format(converted);
}

export const DICTIONARIES: Record<LocaleCode, Record<string, string>> = {
  en: {
    'nav.dining': 'Dining',
    'nav.rooms': 'Rooms',
    'nav.services': 'Services',
    'nav.offers': 'Offers',
    'nav.events': 'Events',
    'nav.bookNow': 'Book & Order',
    'nav.account': 'Account',
    'nav.console': 'Operations',
    'hero.eyebrow': 'Paris · Geneva · Milan',
    'hero.title': 'Quiet Architecture, Living Gastronomy.',
    'hero.subtitle':
      'Michelin-honored seasonal dining and sunlit boutique suites under one unified hospitality house.',
    'hero.ctaPrimary': 'Explore Menu',
    'hero.ctaSecondary': 'Reserve a Suite',
    'common.openNow': 'Open Now',
    'common.closedNow': 'Closed',
    'common.addToBag': 'Add to Order',
    'common.reserveTable': 'Reserve Table',
    'common.bookRoom': 'Select Suite',
  },
  fr: {
    'nav.dining': 'Gastronomie',
    'nav.rooms': 'Suites',
    'nav.services': 'Services',
    'nav.offers': 'Offres',
    'nav.events': 'Événements',
    'nav.bookNow': 'Réserver',
    'nav.account': 'Compte',
    'nav.console': 'Opérations',
    'hero.eyebrow': 'Paris · Genève · Milan',
    'hero.title': 'Architecture Calme, Gastronomie Vivante.',
    'hero.subtitle':
      'Une cuisine de saison étoilée et des suites baignées de lumière au sein d’une même maison.',
    'hero.ctaPrimary': 'Découvrir la Carte',
    'hero.ctaSecondary': 'Réserver une Suite',
    'common.openNow': 'Ouvert',
    'common.closedNow': 'Fermé',
    'common.addToBag': 'Commander',
    'common.reserveTable': 'Réserver une Table',
    'common.bookRoom': 'Choisir cette Suite',
  },
  ar: {
    'nav.dining': 'المطاعم',
    'nav.rooms': 'الأجنحة',
    'nav.services': 'الخدمات',
    'nav.offers': 'العروض',
    'nav.events': 'الفعاليات',
    'nav.bookNow': 'احجز الآن',
    'nav.account': 'الحساب',
    'nav.console': 'الإدارة',
    'hero.eyebrow': 'باريس · جنيف · ميلانو',
    'hero.title': 'عمارة هادئة وفن طهي حي.',
    'hero.subtitle':
      'تجربة طعام موسمية حائزة على نجوم ميشلان وأجنحة فندقية فاخرة تحت سقف واحد.',
    'hero.ctaPrimary': 'تصفح القائمة',
    'hero.ctaSecondary': 'احجز جناحاً',
    'common.openNow': 'مفتوح الآن',
    'common.closedNow': 'مغلق',
    'common.addToBag': 'أضف للطلب',
    'common.reserveTable': 'احجز طاولة',
    'common.bookRoom': 'اختر الجناح',
  },
};
