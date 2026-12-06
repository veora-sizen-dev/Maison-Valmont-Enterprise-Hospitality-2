/*
 * Copyright (c) [YEAR] [OWNER_LEGAL_NAME]. All rights reserved.
 * Licensed under the Proprietary Commercial License (SEE LICENSE IN LICENSE).
 */

export const PROPRIETARY_METADATA = {
  owner: '[OWNER_LEGAL_NAME]',
  productName: '[PRODUCT_NAME]',
  brandTemplate: 'Maison Valmont — Enterprise Hospitality SaaS',
  copyrightYear: '[YEAR]',
  contactEmail: '[CONTACT_EMAIL]',
  jurisdiction: '[JURISDICTION]',
  scholarlyReference: '[SCHOLARLY_REFERENCE]',
  licenseType: 'PROPRIETARY_COMMERCIAL',
  licenseReference: 'SEE LICENSE IN LICENSE',
  permissibleUsePolicy: 'legal/permissible-use.json',
  version: '2.0.0',
} as const;

export function getPublicLicensingDisplay() {
  return {
    owner: process.env.NEXT_PUBLIC_OWNER_LEGAL_NAME?.trim() || 'Maison Valmont Commercial Software',
    productName: process.env.NEXT_PUBLIC_BRAND_NAME?.trim() || PROPRIETARY_METADATA.brandTemplate,
    copyrightYear: process.env.NEXT_PUBLIC_COPYRIGHT_YEAR?.trim() || '2026',
    contactEmail: process.env.NEXT_PUBLIC_LEGAL_CONTACT_EMAIL?.trim() || 'licensing@maisonvalmont.example',
    jurisdiction: process.env.NEXT_PUBLIC_GOVERNING_JURISDICTION?.trim() || 'Specified in Commercial Agreement',
    licenseReference: PROPRIETARY_METADATA.licenseReference,
    version: PROPRIETARY_METADATA.version,
  };
}
