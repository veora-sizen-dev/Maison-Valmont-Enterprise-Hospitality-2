/*
 * Copyright (c) [YEAR] [OWNER_LEGAL_NAME]. All rights reserved.
 * Licensed under the Proprietary Commercial License (SEE LICENSE IN LICENSE).
 */
import type { Metadata, Viewport } from 'next';
import {
  Cormorant_Garamond,
  JetBrains_Mono,
  Noto_Sans_Arabic,
  Plus_Jakarta_Sans,
} from 'next/font/google';
import './globals.css';
import { AppProviders } from './providers';
import { HOSPITALITY_SCHEMA_GRAPH, JsonLd } from '../shared/seo/JsonLd';
import { computeBuildFingerprint, getPublicLicensingDisplay } from '../shared/lib/ip-protection';
import type { LocaleCode } from '../shared/i18n/dictionaries';

const cormorant = Cormorant_Garamond({
  subsets: ['latin'],
  weight: ['500', '600', '700'],
  variable: '--font-display',
  display: 'swap',
});

const jakarta = Plus_Jakarta_Sans({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700'],
  variable: '--font-body',
  display: 'swap',
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ['latin'],
  weight: ['400', '500'],
  variable: '--font-mono',
  display: 'swap',
});

const notoArabic = Noto_Sans_Arabic({
  subsets: ['arabic'],
  weight: ['400', '500', '600', '700'],
  variable: '--font-arabic',
  display: 'swap',
});

const licensingDisplay = getPublicLicensingDisplay();

export const viewport: Viewport = {
  themeColor: '#1B4D3E',
  width: 'device-width',
  initialScale: 1,
};

export const metadata: Metadata = {
  title: 'Maison Valmont — Grand Boutique Stays & Gastronomy',
  description:
    'Reserve Michelin-honored dining, book sunlit luxury suites, schedule thermal spa rituals, and manage multi-branch hospitality operations with Maison Valmont.',
  authors: [{ name: licensingDisplay.owner }],
  creator: licensingDisplay.owner,
  publisher: licensingDisplay.owner,
  appleWebApp: {
    capable: true,
    statusBarStyle: 'default',
    title: 'Valmont',
  },
  icons: {
    icon: '/icon.svg',
    apple: '/apple-touch-icon.png',
  },
  openGraph: {
    title: 'Maison Valmont — Grand Boutique Stays & Gastronomy',
    description:
      'Fine dining, boutique hotel suites, concierge services, and enterprise hospitality operations across Paris, Geneva, and Milan.',
    type: 'website',
    siteName: 'Maison Valmont',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Maison Valmont — Grand Boutique Stays & Gastronomy',
    description:
      'Reserve fine dining, boutique suites, thermal spa rituals, and manage multi-branch hospitality operations.',
  },
  other: {
    copyright: `Copyright (c) ${licensingDisplay.copyrightYear} ${licensingDisplay.owner}`,
    'x-product-name': licensingDisplay.productName,
    'x-product-license': licensingDisplay.licenseReference,
    'x-build-fingerprint': computeBuildFingerprint(),
  },
};

const LOCALE_PREPAINT_SCRIPT = `(function(){try{var m=document.cookie.match(/(?:^|;\\s*)NEXT_LOCALE=(en|fr|ar)(?:;|$)/);var l=m?m[1]:'en';document.documentElement.lang=l;document.documentElement.dir=l==='ar'?'rtl':'ltr';}catch(e){}})();`;

export default function RootLayout({ children }: { children: React.ReactNode }) {
  const initialLocale: LocaleCode = 'en';

  return (
    <html
      lang={initialLocale}
      dir="ltr"
      className={`${cormorant.variable} ${jakarta.variable} ${jetbrainsMono.variable} ${notoArabic.variable}`}
      suppressHydrationWarning
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: LOCALE_PREPAINT_SCRIPT }} />
      </head>
      <body className="antialiased selection:bg-[var(--mv-accent)] selection:text-white" suppressHydrationWarning>
        <JsonLd data={HOSPITALITY_SCHEMA_GRAPH} />
        <AppProviders initialLocale={initialLocale}>{children}</AppProviders>
      </body>
    </html>
  );
}
