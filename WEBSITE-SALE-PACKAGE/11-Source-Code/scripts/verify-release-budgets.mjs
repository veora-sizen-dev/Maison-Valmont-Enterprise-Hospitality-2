/*
 * Copyright (c) [YEAR] [OWNER_LEGAL_NAME]. All rights reserved.
 * Licensed under the Proprietary Commercial License (SEE LICENSE IN LICENSE).
 */
import fs from 'node:fs';
import path from 'node:path';

const ROOT = process.cwd();
const failures = [];

function checkFileContains(relPath, patterns, label) {
  const full = path.join(ROOT, relPath);
  if (!fs.existsSync(full)) {
    failures.push(`${label}: missing file ${relPath}`);
    return;
  }
  const text = fs.readFileSync(full, 'utf8');
  for (const pat of patterns) {
    const ok = typeof pat === 'string' ? text.includes(pat) : pat.test(text);
    if (!ok) {
      failures.push(`${label}: ${relPath} missing expected token (${pat})`);
    }
  }
}

// 1. Security headers & production build hygiene
checkFileContains(
  'next.config.ts',
  [
    'productionBrowserSourceMaps: false',
    'Strict-Transport-Security',
    'X-Content-Type-Options',
    'Referrer-Policy',
    'Permissions-Policy',
    'Content-Security-Policy',
  ],
  'Next.js security config'
);
checkFileContains('vercel.json', ['X-Content-Type-Options', 'Content-Security-Policy'], 'Vercel headers');
checkFileContains('netlify.toml', ['X-Content-Type-Options', 'Content-Security-Policy'], 'Netlify headers');

// 2. Request-ID & private no-store caching middleware
checkFileContains('middleware.ts', ['x-request-id', 'no-store'], 'Edge request middleware');

// 3. SEO & sandbox noindex enforcement
checkFileContains('app/robots.ts', ['/admin', '/account', '/api/', '/demo'], 'Robots directives');
checkFileContains(
  'app/sitemap.ts',
  ['/privacy', '/terms', '/refund-policy', '/support', '/legal', '/buy'],
  'Public sitemap routes'
);

const sitemapText = fs.readFileSync(path.join(ROOT, 'app/sitemap.ts'), 'utf8');
for (const privatePath of ["'/admin'", "'/account'", "'/demo'"]) {
  if (sitemapText.includes(privatePath)) {
    failures.push(`Sitemap leakage: private/sandbox path ${privatePath} must not appear in app/sitemap.ts`);
  }
}

// 4. Required public & commercial routes + App Router boundaries
const requiredRoutes = [
  'app/page.tsx',
  'app/layout.tsx',
  'app/loading.tsx',
  'app/error.tsx',
  'app/global-error.tsx',
  'app/privacy/page.tsx',
  'app/terms/page.tsx',
  'app/refund-policy/page.tsx',
  'app/support/page.tsx',
  'app/legal/page.tsx',
  'app/buy/page.tsx',
  'app/demo/page.tsx',
  'app/api/health/route.ts',
  'app/api/ready/route.ts',
  'app/api/license/verify/route.ts',
  'app/api/telemetry/route.ts',
];
for (const route of requiredRoutes) {
  if (!fs.existsSync(path.join(ROOT, route))) {
    failures.push(`Required route missing: ${route}`);
  }
}

// 5. Font optimization & Web Vitals RUM check
checkFileContains('app/layout.tsx', ['next/font/google', 'Cormorant_Garamond', 'Plus_Jakarta_Sans', 'JetBrains_Mono'], 'Next Font loading');
checkFileContains('shared/rum/RumObserver.tsx', ['largest-contentful-paint', 'layout-shift', '/api/telemetry'], 'Web Vitals RUM observer');

// 6. Client bundle hygiene: forbidden secret prefixes under NEXT_PUBLIC_
const envExample = fs.readFileSync(path.join(ROOT, '.env.example'), 'utf8');
const envConfig = fs.readFileSync(path.join(ROOT, 'shared/config/env.ts'), 'utf8');
const combinedEnv = `${envExample}\n${envConfig}`;
if (/NEXT_PUBLIC_.*(?:SECRET|PRIVATE|WEBHOOK|TOKEN|RESEND_API_KEY|STRIPE_SECRET)/i.test(combinedEnv)) {
  failures.push('Client env exposure: forbidden secret variable prefixed with NEXT_PUBLIC_');
}

// 7. Build artifact budget check (if .next exists from prior npm run build)
const nextManifest = path.join(ROOT, '.next', 'BUILD_ID');
let buildInfo = 'not built yet (verified configs)';
if (fs.existsSync(nextManifest)) {
  const buildId = fs.readFileSync(nextManifest, 'utf8').trim();
  const staticChunksDir = path.join(ROOT, '.next', 'static', 'chunks');
  let largeChunks = [];
  if (fs.existsSync(staticChunksDir)) {
    for (const file of fs.readdirSync(staticChunksDir)) {
      if (!file.endsWith('.js')) continue;
      const sizeBytes = fs.statSync(path.join(staticChunksDir, file)).size;
      if (sizeBytes > 650 * 1024) {
        largeChunks.push(`${file} (${Math.round(sizeBytes / 1024)} KiB)`);
      }
    }
  }
  if (largeChunks.length > 0) {
    failures.push(`Chunk budget exceeded (>650 KiB raw JS): ${largeChunks.join(', ')}`);
  }
  buildInfo = `build=${buildId}, oversizedChunks=0`;
}

if (failures.length > 0) {
  console.error('Release budget & compliance gate FAILED:');
  for (const err of failures) {
    console.error(`  - ${err}`);
  }
  process.exit(1);
}

console.log(`Release budget & security gate PASSED (${requiredRoutes.length} routes, headers, SEO, RUM, ${buildInfo}).`);
