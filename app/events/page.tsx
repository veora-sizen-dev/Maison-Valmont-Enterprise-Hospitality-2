/*
 * Copyright (c) [YEAR] [OWNER_LEGAL_NAME]. All rights reserved.
 * Licensed under the Proprietary Commercial License (SEE LICENSE IN LICENSE).
 */
import type { Metadata } from 'next';
import { EventsLocationExperience } from '../../features/location/EventsLocationExperience';

export const metadata: Metadata = {
  title: 'Private Galas & Cellar Gatherings — Maison Valmont',
  description: 'RSVP to seasonal tastings, sommelier dinners, and inquire about private salons across our Paris, Kyoto, and Zurich houses.',
};

export default function EventsPage() {
  return <EventsLocationExperience />;
}
