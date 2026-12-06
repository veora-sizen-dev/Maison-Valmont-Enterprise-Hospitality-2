/*
 * Copyright (c) [YEAR] [OWNER_LEGAL_NAME]. All rights reserved.
 * Licensed under the Proprietary Commercial License (SEE LICENSE IN LICENSE).
 */
import type { MetadataRoute } from 'next';

export default function sitemap(): MetadataRoute.Sitemap {
  const baseUrl = (
    process.env.APP_URL ||
    process.env.NEXT_PUBLIC_APP_URL ||
    'http://localhost:3000'
  ).replace(/\/+$/, '');

  const publicRoutes = [
    '',
    '/menu',
    '/reservations',
    '/rooms',
    '/services',
    '/offers',
    '/about',
    '/events',
    '/location',
    '/support',
    '/privacy',
    '/terms',
    '/refund-policy',
    '/legal',
    '/buy',
  ];

  const now = new Date();

  return publicRoutes.map((route) => ({
    url: `${baseUrl}${route}`,
    lastModified: now,
    changeFrequency: route === '' ? 'daily' : 'weekly',
    priority: route === '' ? 1.0 : route === '/buy' ? 0.9 : 0.8,
  }));
}
