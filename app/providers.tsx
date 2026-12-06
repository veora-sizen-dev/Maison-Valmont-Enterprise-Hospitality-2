'use client';
/*
 * Copyright (c) [YEAR] [OWNER_LEGAL_NAME]. All rights reserved.
 * Licensed under the Proprietary Commercial License (SEE LICENSE IN LICENSE).
 */

import React from 'react';
import { ThemeProvider } from '../shared/theme/ThemeProvider';
import { I18nProvider } from '../shared/i18n/I18nProvider';
import type { LocaleCode } from '../shared/i18n/dictionaries';
import { PlatformDataProvider } from '../shared/api/dal/PlatformDataProvider';
import { AuthProvider } from '../shared/api/auth/AuthProvider';
import { CartProvider } from '../shared/api/dal/CartProvider';
import { GlobalShell } from '../widgets/shell/GlobalShell';
import { RumObserver } from '../shared/rum/RumObserver';
import { FirebaseErrorBoundary } from '../shared/firebase/ErrorBoundary';

export function AppProviders({
  children,
  initialLocale = 'en',
}: {
  children: React.ReactNode;
  initialLocale?: LocaleCode;
}) {
  return (
    <FirebaseErrorBoundary>
      <ThemeProvider>
        <I18nProvider initialLocale={initialLocale}>
          <PlatformDataProvider>
            <AuthProvider>
              <CartProvider>
                <RumObserver />
                <GlobalShell>{children}</GlobalShell>
              </CartProvider>
            </AuthProvider>
          </PlatformDataProvider>
        </I18nProvider>
      </ThemeProvider>
    </FirebaseErrorBoundary>
  );
}
