/*
 * Copyright (c) [YEAR] [OWNER_LEGAL_NAME]. All rights reserved.
 * Licensed under the Proprietary Commercial License (SEE LICENSE IN LICENSE).
 */
import type { Metadata } from 'next';
import { LegalLicensingExperience } from '../../features/legal/LegalLicensingExperience';

export const metadata: Metadata = {
  title: 'Commercial License, Copyright & Legal — Maison Valmont Hospitality SaaS',
  description:
    'Proprietary software license, commercial terms of use, copyright ownership, third-party open-source attributions, security disclosure policy, and build verification.',
};

export default function LegalPage() {
  return <LegalLicensingExperience />;
}
