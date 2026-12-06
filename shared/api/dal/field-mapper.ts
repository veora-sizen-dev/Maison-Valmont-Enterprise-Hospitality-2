/*
 * Copyright (c) [YEAR] [OWNER_LEGAL_NAME]. All rights reserved.
 * Licensed under the Proprietary Commercial License (SEE LICENSE IN LICENSE).
 */
export type FieldMappingTable = Record<string, Record<string, string>>;

export const DEFAULT_FIELD_MAPPINGS: FieldMappingTable = {
  menu: {
    id: 'id',
    tenantId: 'tenant_id',
    branchId: 'branch_id',
    name: 'name',
    priceCents: 'price_cents',
    mealPeriod: 'meal_period',
    dietaryTags: 'dietary_tags',
    spiceLevel: 'spice_level',
    available: 'available',
  },
  orders: {
    id: 'id',
    tenantId: 'tenant_id',
    branchId: 'branch_id',
    customerName: 'customer_name',
    subtotalCents: 'subtotal_cents',
    taxCents: 'tax_cents',
    tipCents: 'tip_cents',
    totalCents: 'total_cents',
    createdAt: 'created_at',
  },
  reservations: {
    id: 'id',
    tenantId: 'tenant_id',
    branchId: 'branch_id',
    guestName: 'guest_name',
    guestEmail: 'guest_email',
    guestPhone: 'guest_phone',
    partySize: 'party_size',
    timeSlot: 'time_slot',
    seatingArea: 'seating_area',
  },
  rooms: {
    id: 'id',
    tenantId: 'tenant_id',
    branchId: 'branch_id',
    roomNumber: 'room_number',
    baseRateCents: 'base_rate_cents',
    maxGuests: 'max_guests',
    sizeSqm: 'size_sqm',
    housekeepingStatus: 'housekeeping_status',
  },
  bookings: {
    id: 'id',
    tenantId: 'tenant_id',
    branchId: 'branch_id',
    roomId: 'room_id',
    guestName: 'guest_name',
    checkIn: 'check_in',
    checkOut: 'check_out',
    totalCents: 'total_cents',
    confirmationCode: 'confirmation_code',
  },
};

export function mapFromExternalSchema<T extends Record<string, unknown>>(
  domain: string,
  externalRow: Record<string, unknown>,
  mappings: FieldMappingTable = DEFAULT_FIELD_MAPPINGS
): T {
  const domainMap = mappings[domain];
  if (!domainMap) return externalRow as T;

  const result: Record<string, unknown> = { ...externalRow };
  for (const [domainKey, externalKey] of Object.entries(domainMap)) {
    if (externalRow[domainKey] === undefined && externalRow[externalKey] !== undefined) {
      result[domainKey] = externalRow[externalKey];
    }
  }
  return result as T;
}

export function mapToExternalSchema(
  domain: string,
  domainObject: Record<string, unknown>,
  mappings: FieldMappingTable = DEFAULT_FIELD_MAPPINGS
): Record<string, unknown> {
  const domainMap = mappings[domain];
  if (!domainMap) return domainObject;

  const result: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(domainObject)) {
    const targetKey = domainMap[key] || key;
    result[targetKey] = value;
  }
  return result;
}
