/*
 * Copyright (c) [YEAR] [OWNER_LEGAL_NAME]. All rights reserved.
 * Licensed under the Proprietary Commercial License (SEE LICENSE IN LICENSE).
 */
import type { Metadata } from 'next';
import { SupportPortalExperience } from '../../features/support/SupportPortalExperience';

export const metadata: Metadata = {
  title: 'Support & Concierge Desk — Maison Valmont',
  description:
    'Contact flagship hospitality concierge desks, submit verified support inquiries, review billing assistance, or request commercial licensing support.',
};

export default function SupportPage() {
  return <SupportPortalExperience />;
}
