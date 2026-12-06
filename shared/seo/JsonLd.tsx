/*
 * Copyright (c) [YEAR] [OWNER_LEGAL_NAME]. All rights reserved.
 * Licensed under the Proprietary Commercial License (SEE LICENSE IN LICENSE).
 */
import React from 'react';
import { TENANTS } from '../config/tenants';

interface JsonLdProps {
  data: Record<string, unknown>;
}

export function JsonLd({ data }: JsonLdProps) {
  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: JSON.stringify(data) }}
    />
  );
}

const SCHEMA_BASE_URL = (
  process.env.APP_URL ||
  process.env.NEXT_PUBLIC_APP_URL ||
  'https://maisonvalmont.example'
).replace(/\/+$/, '');

export function buildHospitalitySchemaGraph() {
  const branches = TENANTS.flatMap((t) => t.branches);

  const branchHotels = branches.map((branch) => ({
    '@type': 'Hotel',
    '@id': `${SCHEMA_BASE_URL}/#hotel-${branch.id}`,
    name: branch.name,
    description: `Boutique luxury hotel and Michelin-honored dining house in ${branch.city}, ${branch.country}.`,
    address: {
      '@type': 'PostalAddress',
      streetAddress: branch.address,
      addressLocality: branch.city,
      addressCountry: branch.country,
    },
    geo: {
      '@type': 'GeoCoordinates',
      latitude: branch.coordinates.lat,
      longitude: branch.coordinates.lng,
    },
    telephone: branch.phone,
    email: branch.email,
    priceRange: '$$$$',
    currenciesAccepted: branch.currency,
    checkinTime: branch.hours.checkIn,
    checkoutTime: branch.hours.checkOut,
    starRating: { '@type': 'Rating', ratingValue: '5' },
    amenityFeature: [
      { '@type': 'LocationFeatureSpecification', name: 'Thermal Stone Spa', value: true },
      { '@type': 'LocationFeatureSpecification', name: 'Fine Dining Restaurant', value: true },
      { '@type': 'LocationFeatureSpecification', name: '24-Hour Concierge', value: true },
    ],
  }));

  const branchRestaurants = branches.map((branch) => ({
    '@type': 'Restaurant',
    '@id': `${SCHEMA_BASE_URL}/#restaurant-${branch.id}`,
    name: `La Table de ${branch.name}`,
    servesCuisine: 'Contemporary Gastronomy',
    priceRange: '$$$$',
    currenciesAccepted: branch.currency,
    telephone: branch.phone,
    address: {
      '@type': 'PostalAddress',
      streetAddress: branch.address,
      addressLocality: branch.city,
      addressCountry: branch.country,
    },
    hasMenu: {
      '@type': 'Menu',
      name: 'Seasonal Tasting & À La Carte',
      hasMenuSection: [
        {
          '@type': 'MenuSection',
          name: 'Signature Mains',
          hasMenuItem: {
            '@type': 'MenuItem',
            name: 'Seared Challans Duck & Black Figs',
            offers: { '@type': 'Offer', price: '46.00', priceCurrency: branch.currency },
          },
        },
      ],
    },
  }));

  return {
    '@context': 'https://schema.org',
    '@graph': [
      ...branchHotels,
      ...branchRestaurants,
      {
        '@type': 'FAQPage',
        mainEntity: [
          {
            '@type': 'Question',
            name: 'What are check-in and check-out times at Maison Valmont?',
            acceptedAnswer: {
              '@type': 'Answer',
              text: 'Standard check-in is 15:00 and check-out is 12:00. Loyalty members enjoy priority early check-in.',
            },
          },
          {
            '@type': 'Question',
            name: 'How do digital gift vouchers work at Maison Valmont?',
            acceptedAnswer: {
              '@type': 'Answer',
              text: 'Guests may issue, verify balances, and redeem MV-GIFT digital vouchers directly inside dining bag checkout.',
            },
          },
        ],
      },
    ],
  };
}

export const HOSPITALITY_SCHEMA_GRAPH = buildHospitalitySchemaGraph();
