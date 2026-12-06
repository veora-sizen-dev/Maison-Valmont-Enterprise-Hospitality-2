/*
 * Copyright (c) [YEAR] [OWNER_LEGAL_NAME]. All rights reserved.
 * Licensed under the Proprietary Commercial License (SEE LICENSE IN LICENSE).
 */
export type PlatformMode = 'combined' | 'restaurant' | 'hotel';

export interface BranchInfo {
  id: string;
  tenantId: string;
  name: string;
  shortName: string;
  city: string;
  country: string;
  address: string;
  phone: string;
  whatsapp: string;
  email: string;
  timezone: string;
  currency: 'USD' | 'EUR' | 'GBP' | 'CHF' | 'AED';
  coordinates: { lat: number; lng: number };
  hours: {
    dining: string;
    bar: string;
    checkIn: string;
    checkOut: string;
    spa: string;
  };
  openHour: number;
  closeHour: number;
  features: PlatformMode[];
}

export interface TenantInfo {
  id: string;
  name: string;
  tagline: string;
  subscriptionPlan: 'starter' | 'growth' | 'enterprise';
  defaultMode: PlatformMode;
  branches: BranchInfo[];
}

export const TENANTS: TenantInfo[] = [
  {
    id: 'valmont-group',
    name: 'Maison Valmont',
    tagline: 'Fine Dining & Grand Boutique Stays',
    subscriptionPlan: 'enterprise',
    defaultMode: 'combined',
    branches: [
      {
        id: 'paris-flagship',
        tenantId: 'valmont-group',
        name: 'Maison Valmont Paris',
        shortName: 'Paris',
        city: 'Paris',
        country: 'France',
        address: '14 Rue Saint-Honore, 75001 Paris',
        phone: '+33 1 42 68 55 00',
        whatsapp: '+33 6 12 45 89 00',
        email: 'paris@maisonvalmont.example',
        timezone: 'Europe/Paris',
        currency: 'EUR',
        coordinates: { lat: 48.8662, lng: 2.3315 },
        hours: {
          dining: '12:00 – 23:30',
          bar: '17:00 – 01:30',
          checkIn: '15:00',
          checkOut: '12:00',
          spa: '07:00 – 22:00',
        },
        openHour: 7,
        closeHour: 24,
        features: ['combined', 'restaurant', 'hotel'],
      },
      {
        id: 'geneva-lakefront',
        tenantId: 'valmont-group',
        name: 'Valmont Quai du Mont-Blanc',
        shortName: 'Geneva',
        city: 'Geneva',
        country: 'Switzerland',
        address: 'Quai du Mont-Blanc 21, 1201 Geneva',
        phone: '+41 22 908 10 00',
        whatsapp: '+41 79 410 22 00',
        email: 'geneva@maisonvalmont.example',
        timezone: 'Europe/Zurich',
        currency: 'CHF',
        coordinates: { lat: 46.2104, lng: 6.1489 },
        hours: {
          dining: '11:30 – 23:00',
          bar: '16:30 – 01:00',
          checkIn: '15:00',
          checkOut: '12:00',
          spa: '06:30 – 21:30',
        },
        openHour: 7,
        closeHour: 23,
        features: ['combined', 'restaurant', 'hotel'],
      },
      {
        id: 'milan-brera',
        tenantId: 'valmont-group',
        name: 'Casa Valmont Brera',
        shortName: 'Milan',
        city: 'Milan',
        country: 'Italy',
        address: 'Via Solferino 18, 20121 Milano',
        phone: '+39 02 8942 1100',
        whatsapp: '+39 348 901 4400',
        email: 'milan@maisonvalmont.example',
        timezone: 'Europe/Rome',
        currency: 'EUR',
        coordinates: { lat: 45.4748, lng: 9.1886 },
        hours: {
          dining: '12:30 – 23:45',
          bar: '18:00 – 02:00',
          checkIn: '14:00',
          checkOut: '11:30',
          spa: '08:00 – 21:00',
        },
        openHour: 8,
        closeHour: 24,
        features: ['combined', 'restaurant', 'hotel'],
      },
    ],
  },
];

export function getBranchById(branchId: string): BranchInfo {
  const all = TENANTS.flatMap((t) => t.branches);
  return all.find((b) => b.id === branchId) || all[0];
}

export function isBranchOpenNow(branch: BranchInfo, now = new Date()): boolean {
  const hour = now.getHours();
  return hour >= branch.openHour && hour < branch.closeHour;
}
