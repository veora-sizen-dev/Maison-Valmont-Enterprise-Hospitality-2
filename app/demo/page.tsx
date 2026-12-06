/*
 * Copyright (c) [YEAR] [OWNER_LEGAL_NAME]. All rights reserved.
 * Licensed under the Proprietary Commercial License (SEE LICENSE IN LICENSE).
 */
import type { Metadata } from 'next';
import { ReadOnlyDemoExperience } from '../../features/demo/ReadOnlyDemoExperience';

export const metadata: Metadata = {
  title: 'Interactive Read-Only Sandbox Demo — Maison Valmont Hospitality SaaS',
  description:
    'Read-only seeded demonstration of Maison Valmont hospitality dining catalog, dining floor zones, suite inventory, and KDS ticket pipeline.',
  robots: {
    index: false,
    follow: false,
    nocache: true,
  },
};

export default function DemoPage() {
  return <ReadOnlyDemoExperience />;
}
