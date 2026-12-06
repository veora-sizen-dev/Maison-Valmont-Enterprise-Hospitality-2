/*
 * Copyright (c) [YEAR] [OWNER_LEGAL_NAME]. All rights reserved.
 * Licensed under the Proprietary Commercial License (SEE LICENSE IN LICENSE).
 */
import { PublicHomeExperience } from '../widgets/home/PublicHomeExperience';
import { getCachedBranchCatalog } from '../shared/firebase/server-catalog';

export const revalidate = 120;

export default async function HomePage() {
  const { menu, rooms, offers, reviews } = await getCachedBranchCatalog('paris-flagship');
  return (
    <PublicHomeExperience
      initialMenu={menu}
      initialRooms={rooms}
      initialOffers={offers}
      initialReviews={reviews}
    />
  );
}
