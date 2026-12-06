/*
 * Copyright (c) [YEAR] [OWNER_LEGAL_NAME]. All rights reserved.
 * Licensed under the Proprietary Commercial License (SEE LICENSE IN LICENSE).
 */
import type { Metadata } from 'next';
import { AccountPortal } from '../../features/account/AccountPortal';

export const metadata: Metadata = {
  title: 'Guest Account & Preferences — Maison Valmont',
  description: 'Manage your Maison Valmont profile, saved addresses, dining orders, table reservations, suite stays, and privacy controls.',
};

export default function AccountPage() {
  return <AccountPortal />;
}
