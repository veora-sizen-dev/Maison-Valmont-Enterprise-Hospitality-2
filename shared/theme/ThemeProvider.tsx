'use client';
/*
 * Copyright (c) [YEAR] [OWNER_LEGAL_NAME]. All rights reserved.
 * Licensed under the Proprietary Commercial License (SEE LICENSE IN LICENSE).
 */

import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { DEFAULT_DESIGN_TOKENS, DesignTokens } from './tokens';

interface ThemeContextValue {
  mode: 'light' | 'dark';
  toggleMode: () => void;
  setMode: (mode: 'light' | 'dark') => void;
  tokens: DesignTokens;
  updateTokens: (patch: Partial<DesignTokens>) => void;
  resetTokens: () => void;
}

const ThemeContext = createContext<ThemeContextValue | null>(null);

const STORAGE_KEY_MODE = 'valmont_theme_mode';
const STORAGE_KEY_TOKENS = 'valmont_design_tokens';

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const [mode, setModeState] = useState<'light' | 'dark'>('light');
  const [tokens, setTokens] = useState<DesignTokens>(DEFAULT_DESIGN_TOKENS);

  useEffect(() => {
    queueMicrotask(() => {
      try {
        const savedMode = localStorage.getItem(STORAGE_KEY_MODE);
        if (savedMode === 'dark' || savedMode === 'light') {
          setModeState(savedMode);
        }
        const savedTokens = localStorage.getItem(STORAGE_KEY_TOKENS);
        if (savedTokens) {
          setTokens({ ...DEFAULT_DESIGN_TOKENS, ...JSON.parse(savedTokens) });
        }
      } catch {
        // Ignore storage read errors in restricted environments
      }
    });
  }, []);

  useEffect(() => {
    const root = document.documentElement;
    if (mode === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    try {
      localStorage.setItem(STORAGE_KEY_MODE, mode);
    } catch {
      // Ignore
    }
  }, [mode]);

  useEffect(() => {
    const root = document.documentElement;
    root.style.setProperty('--mv-accent', tokens.accentHex);
    root.style.setProperty('--mv-accent-secondary', tokens.secondaryAccentHex);
    root.style.setProperty('--mv-bg-light', tokens.lightBgHex);
    root.style.setProperty('--mv-surface-light', tokens.lightSurfaceHex);
    root.style.setProperty('--mv-bg-dark', tokens.darkBgHex);
    root.style.setProperty('--mv-surface-dark', tokens.darkSurfaceHex);
    root.style.setProperty('--mv-radius', `${tokens.radiusPx}px`);
    root.style.setProperty('--mv-font-scale', String(tokens.fontScale));
    try {
      localStorage.setItem(STORAGE_KEY_TOKENS, JSON.stringify(tokens));
    } catch {
      // Ignore
    }
  }, [tokens]);

  const toggleMode = useCallback(() => setModeState((prev) => (prev === 'light' ? 'dark' : 'light')), []);
  const setMode = useCallback((next: 'light' | 'dark') => setModeState(next), []);
  const updateTokens = useCallback(
    (patch: Partial<DesignTokens>) => setTokens((prev) => ({ ...prev, ...patch })),
    []
  );
  const resetTokens = useCallback(() => setTokens(DEFAULT_DESIGN_TOKENS), []);

  return (
    <ThemeContext.Provider value={{ mode, toggleMode, setMode, tokens, updateTokens, resetTokens }}>
      {children}
    </ThemeContext.Provider>
  );
}

export function useTheme() {
  const ctx = useContext(ThemeContext);
  if (!ctx) throw new Error('useTheme must be used inside ThemeProvider');
  return ctx;
}
