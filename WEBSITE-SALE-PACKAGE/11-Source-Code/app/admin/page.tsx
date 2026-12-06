/*
 * Copyright (c) [YEAR] [OWNER_LEGAL_NAME]. All rights reserved.
 * Licensed under the Proprietary Commercial License (SEE LICENSE IN LICENSE).
 */
import type { Metadata } from 'next';
import { AdminConsoleWorkspace } from '../../widgets/admin/AdminConsoleWorkspace';

export const metadata: Metadata = {
  title: 'Operations Console — Maison Valmont',
  description: 'Role-protected hospitality operations console for kitchen display, floor reservations, PMS housekeeping, and governance.',
};

export default function AdminPage() {
  return <AdminConsoleWorkspace />;
}
