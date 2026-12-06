/*
 * Copyright (c) [YEAR] [OWNER_LEGAL_NAME]. All rights reserved.
 * Licensed under the Proprietary Commercial License (SEE LICENSE IN LICENSE).
 */
import React from 'react';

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

export const HOSPITALITY_SCHEMA_GRAPH = {
  '@context': 'https://schema.org',
  '@graph': [
    {
      '@type': 'Hotel',
      '@id': `${SCHEMA_BASE_URL}/#hotel`,
      name: 'Maison Valmont Paris',
      description: 'Boutique luxury hotel and two-Michelin-starred dining house on Rue Saint-Honoré.',
      address: {
        '@type': 'PostalAddress',
        streetAddress: '14 Rue Saint-Honore',
        addressLocality: 'Paris',
        postalCode: '75001',
        addressCountry: 'FR',
      },
      telephone: '+33 1 42 68 55 00',
      starRating: { '@type': 'Rating', ratingValue: '5' },
      amenityFeature: [
        { '@type': 'LocationFeatureSpecification', name: 'Thermal Stone Spa', value: true },
        { '@type': 'LocationFeatureSpecification', name: 'Fine Dining Restaurant', value: true },
      ],
    },
    {
      '@type': 'Restaurant',
      '@id': `${SCHEMA_BASE_URL}/#restaurant`,
      name: 'La Table de Maison Valmont',
      servesCuisine: 'Contemporary French Gastronomy',
      priceRange: '$$$$',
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
              offers: { '@type': 'Offer', price: '46.00', priceCurrency: 'USD' },
            },
          },
        ],
      },
    },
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
      ],
    },
  ],
};
