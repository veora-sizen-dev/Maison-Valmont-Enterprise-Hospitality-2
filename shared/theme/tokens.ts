/*
 * Copyright (c) [YEAR] [OWNER_LEGAL_NAME]. All rights reserved.
 * Licensed under the Proprietary Commercial License (SEE LICENSE IN LICENSE).
 */
export interface DesignTokens {
  brandName: string;
  brandSubtitle: string;
  accentHex: string;
  secondaryAccentHex: string;
  lightBgHex: string;
  lightSurfaceHex: string;
  darkBgHex: string;
  darkSurfaceHex: string;
  radiusPx: number;
  fontScale: number;
  density: 'comfortable' | 'compact';
}

export const DEFAULT_DESIGN_TOKENS: DesignTokens = {
  brandName: 'Maison Valmont',
  brandSubtitle: 'Grand Boutique Stays & Gastronomy',
  accentHex: '#1B4D3E',
  secondaryAccentHex: '#9A7B4F',
  lightBgHex: '#FAF9F7',
  lightSurfaceHex: '#FFFFFF',
  darkBgHex: '#111110',
  darkSurfaceHex: '#1A1918',
  radiusPx: 12,
  fontScale: 1,
  density: 'comfortable',
};

export const THEME_PRESETS: Array<{ id: string; label: string; tokens: Partial<DesignTokens> }> = [
  {
    id: 'valmont-emerald',
    label: 'Valmont Emerald (Default)',
    tokens: DEFAULT_DESIGN_TOKENS,
  },
  {
    id: 'riviera-cobalt',
    label: 'Riviera Coastal Cobalt',
    tokens: {
      accentHex: '#1E3A5F',
      secondaryAccentHex: '#B08D57',
      lightBgHex: '#F8FAFC',
      darkBgHex: '#0B111A',
    },
  },
  {
    id: 'atelier-burgundy',
    label: 'Atelier Cellar Burgundy',
    tokens: {
      accentHex: '#6B2135',
      secondaryAccentHex: '#A68352',
      lightBgHex: '#FAF8F8',
      darkBgHex: '#140F11',
    },
  },
];
