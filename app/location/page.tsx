/*
 * Copyright (c) [YEAR] [OWNER_LEGAL_NAME]. All rights reserved.
 * Licensed under the Proprietary Commercial License (SEE LICENSE IN LICENSE).
 */
import type { Metadata } from 'next';
import { EventsLocationExperience } from '../../features/location/EventsLocationExperience';

export const metadata: Metadata = {
  title: 'Houses, Directions & Private Inquiries — Maison Valmont',
  description: 'Interactive directions, house coordinates, parking & helipad access, and direct concierge contact across Paris, Kyoto, and Zurich.',
};

export default function LocationPage() {
  return <EventsLocationExperience />;
}
