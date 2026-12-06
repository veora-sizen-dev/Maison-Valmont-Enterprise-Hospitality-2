/*
 * Copyright (c) [YEAR] [OWNER_LEGAL_NAME]. All rights reserved.
 * Licensed under the Proprietary Commercial License (SEE LICENSE IN LICENSE).
 */
import { unstable_cache } from 'next/cache';
import {
  firestoreListCollection,
  firestoreQueryByField,
} from './firestore-rest';
import type { ContentItem, MenuItem, Offer, Review, Room } from '../api/contracts/schemas';

const REVALIDATE_SECONDS = 120;

export const getCachedMenuForBranch = unstable_cache(
  async (branchId = 'paris-flagship'): Promise<MenuItem[]> => {
    try {
      return await firestoreQueryByField<MenuItem>('menu_items', 'branchId', branchId, {
        limitCount: 120,
      });
    } catch {
      return [];
    }
  },
  ['server-catalog-menu'],
  { revalidate: REVALIDATE_SECONDS, tags: ['public-catalog', 'menu'] }
);

export const getCachedRoomsForBranch = unstable_cache(
  async (branchId = 'paris-flagship'): Promise<Room[]> => {
    try {
      return await firestoreQueryByField<Room>('rooms', 'branchId', branchId, {
        limitCount: 60,
      });
    } catch {
      return [];
    }
  },
  ['server-catalog-rooms'],
  { revalidate: REVALIDATE_SECONDS, tags: ['public-catalog', 'rooms'] }
);

export const getCachedOffers = unstable_cache(
  async (): Promise<Offer[]> => {
    try {
      return await firestoreListCollection<Offer>('offers', { pageSize: 50 });
    } catch {
      return [];
    }
  },
  ['server-catalog-offers'],
  { revalidate: REVALIDATE_SECONDS, tags: ['public-catalog', 'offers'] }
);

export const getCachedReviewsForBranch = unstable_cache(
  async (branchId = 'paris-flagship'): Promise<Review[]> => {
    try {
      return await firestoreQueryByField<Review>('reviews', 'branchId', branchId, {
        limitCount: 60,
      });
    } catch {
      return [];
    }
  },
  ['server-catalog-reviews'],
  { revalidate: REVALIDATE_SECONDS, tags: ['public-catalog', 'reviews'] }
);

export const getCachedContent = unstable_cache(
  async (): Promise<ContentItem[]> => {
    try {
      return await firestoreListCollection<ContentItem>('content', { pageSize: 100 });
    } catch {
      return [];
    }
  },
  ['server-catalog-content'],
  { revalidate: REVALIDATE_SECONDS, tags: ['public-catalog', 'content'] }
);

export async function getCachedBranchCatalog(branchId = 'paris-flagship') {
  const [menu, rooms, offers, reviews] = await Promise.all([
    getCachedMenuForBranch(branchId),
    getCachedRoomsForBranch(branchId),
    getCachedOffers(),
    getCachedReviewsForBranch(branchId),
  ]);
  return { menu, rooms, offers, reviews };
}
