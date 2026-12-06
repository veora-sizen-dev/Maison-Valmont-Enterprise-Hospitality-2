/*
 * Copyright (c) [YEAR] [OWNER_LEGAL_NAME]. All rights reserved.
 * Licensed under the Proprietary Commercial License (SEE LICENSE IN LICENSE).
 */
import type { Metadata } from 'next';
import { HotelServicesExperience } from '../../features/services/HotelServicesExperience';

export const metadata: Metadata = {
  title: 'Concierge, Thermal Spa & In-Room Dining — Maison Valmont',
  description: 'Request chauffeur transfers, private thermal spa rituals, 24-hour room service, and digital housekeeping tickets.',
};

export default function ServicesPage() {
  return <HotelServicesExperience />;
}
