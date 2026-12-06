/*
 * Copyright (c) [YEAR] [OWNER_LEGAL_NAME]. All rights reserved.
 * Licensed under the Proprietary Commercial License (SEE LICENSE IN LICENSE).
 */
export const ROLES = [
  'guest',
  'customer',
  'loyalty_member',
  'waiter_host',
  'kitchen',
  'receptionist',
  'concierge',
  'housekeeping',
  'branch_manager',
  'hotel_manager',
  'marketing',
  'finance',
  'tenant_owner',
  'super_admin',
] as const;

export type RoleId = (typeof ROLES)[number];

export const RESOURCES = [
  'menu',
  'orders',
  'kds',
  'reservations',
  'rooms',
  'bookings',
  'housekeeping',
  'offers',
  'reviews',
  'crm',
  'content',
  'finance',
  'staff',
  'inventory',
  'theme',
  'integrations',
  'rbac',
  'audit',
] as const;

export type ResourceId = (typeof RESOURCES)[number];
export type ActionId = 'read' | 'write' | 'approve' | 'export' | 'pii_unmasked';

export interface RoleDefinition {
  id: RoleId;
  label: string;
  scope: 'public' | 'branch' | 'tenant' | 'platform';
  description: string;
  permissions: Partial<Record<ResourceId, ActionId[]>>;
}

export const DEFAULT_ROLE_MATRIX: Record<RoleId, RoleDefinition> = {
  guest: {
    id: 'guest',
    label: 'Guest',
    scope: 'public',
    description: 'Unauthenticated visitor browsing menus, rooms, and submitting bookings.',
    permissions: {
      menu: ['read'],
      rooms: ['read'],
      offers: ['read'],
      reviews: ['read'],
      content: ['read'],
    },
  },
  customer: {
    id: 'customer',
    label: 'Customer',
    scope: 'public',
    description: 'Registered guest managing personal orders, table bookings, and stay folios.',
    permissions: {
      menu: ['read'],
      orders: ['read', 'write'],
      reservations: ['read', 'write'],
      rooms: ['read'],
      bookings: ['read', 'write'],
      offers: ['read'],
      reviews: ['read', 'write'],
      content: ['read'],
    },
  },
  loyalty_member: {
    id: 'loyalty_member',
    label: 'Loyalty Member',
    scope: 'public',
    description: 'Tiered member with points redemption, early check-in, and exclusive rates.',
    permissions: {
      menu: ['read'],
      orders: ['read', 'write'],
      reservations: ['read', 'write'],
      rooms: ['read'],
      bookings: ['read', 'write'],
      offers: ['read'],
      reviews: ['read', 'write'],
      content: ['read'],
    },
  },
  waiter_host: {
    id: 'waiter_host',
    label: 'Waiter / Host',
    scope: 'branch',
    description: 'Dining floor seating, POS quick-order, and reservation check-in.',
    permissions: {
      menu: ['read'],
      orders: ['read', 'write'],
      reservations: ['read', 'write'],
      crm: ['read'],
    },
  },
  kitchen: {
    id: 'kitchen',
    label: 'Kitchen Brigade',
    scope: 'branch',
    description: 'Kitchen Display System (KDS), prep statuses, and menu 86 availability.',
    permissions: {
      menu: ['read', 'write'],
      orders: ['read', 'write'],
      kds: ['read', 'write'],
      inventory: ['read'],
    },
  },
  receptionist: {
    id: 'receptionist',
    label: 'Front Desk Receptionist',
    scope: 'branch',
    description: 'Room rack, check-in/out workflow, guest folios, and room assignments.',
    permissions: {
      rooms: ['read', 'write'],
      bookings: ['read', 'write'],
      housekeeping: ['read'],
      crm: ['read', 'pii_unmasked'],
      finance: ['read'],
    },
  },
  concierge: {
    id: 'concierge',
    label: 'Head Concierge',
    scope: 'branch',
    description: 'Excursions, airport transfers, VIP dining reservations, and guest requests.',
    permissions: {
      reservations: ['read', 'write'],
      bookings: ['read'],
      crm: ['read'],
      content: ['read'],
    },
  },
  housekeeping: {
    id: 'housekeeping',
    label: 'Housekeeping Lead',
    scope: 'branch',
    description: 'Room cleanliness states, turn-down queues, and maintenance tickets.',
    permissions: {
      rooms: ['read', 'write'],
      housekeeping: ['read', 'write'],
      inventory: ['read', 'write'],
    },
  },
  branch_manager: {
    id: 'branch_manager',
    label: 'Branch Manager',
    scope: 'branch',
    description: 'Full operational command for a single property and dining venue.',
    permissions: {
      menu: ['read', 'write'],
      orders: ['read', 'write', 'export'],
      kds: ['read', 'write'],
      reservations: ['read', 'write', 'export'],
      rooms: ['read', 'write'],
      bookings: ['read', 'write', 'export'],
      housekeeping: ['read', 'write'],
      reviews: ['read', 'write', 'approve'],
      crm: ['read', 'write', 'pii_unmasked'],
      staff: ['read', 'write'],
      inventory: ['read', 'write'],
      finance: ['read', 'export'],
      audit: ['read'],
    },
  },
  hotel_manager: {
    id: 'hotel_manager',
    label: 'Hotel Director',
    scope: 'tenant',
    description: 'Multi-branch rooms, yield rates, OTA channel mapping, and guest relations.',
    permissions: {
      rooms: ['read', 'write'],
      bookings: ['read', 'write', 'approve', 'export'],
      housekeeping: ['read', 'write'],
      crm: ['read', 'write', 'pii_unmasked'],
      finance: ['read', 'export'],
      staff: ['read', 'write'],
      audit: ['read'],
    },
  },
  marketing: {
    id: 'marketing',
    label: 'Growth & Brand Marketing',
    scope: 'tenant',
    description: 'Offers, coupons, loyalty tiers, editorial CMS, SEO, and review replies.',
    permissions: {
      offers: ['read', 'write', 'approve'],
      reviews: ['read', 'write', 'approve'],
      content: ['read', 'write'],
      theme: ['read', 'write'],
      crm: ['read'],
    },
  },
  finance: {
    id: 'finance',
    label: 'Finance & Revenue',
    scope: 'tenant',
    description: 'Folios, VAT/FX invoices, refunds, split-bill audits, and revenue exports.',
    permissions: {
      orders: ['read', 'export'],
      bookings: ['read', 'export'],
      finance: ['read', 'write', 'approve', 'export'],
      audit: ['read', 'export'],
    },
  },
  tenant_owner: {
    id: 'tenant_owner',
    label: 'Tenant Owner',
    scope: 'tenant',
    description: 'Organization-wide ownership including white-label branding, RBAC, and billing.',
    permissions: Object.fromEntries(
      RESOURCES.map((res) => [res, ['read', 'write', 'approve', 'export', 'pii_unmasked']])
    ) as Record<ResourceId, ActionId[]>,
  },
  super_admin: {
    id: 'super_admin',
    label: 'Super Admin',
    scope: 'platform',
    description: 'Unrestricted platform engineering, adapter switching, schema mapping, and RBAC.',
    permissions: Object.fromEntries(
      RESOURCES.map((res) => [res, ['read', 'write', 'approve', 'export', 'pii_unmasked']])
    ) as Record<ResourceId, ActionId[]>,
  },
};

export interface TimeBoundGrant {
  id: string;
  userEmail: string;
  resource: ResourceId;
  action: ActionId;
  branchId: string;
  expiresAt: string;
}

export function canAccess(params: {
  role: RoleId;
  resource: ResourceId;
  action: ActionId;
  matrix?: Record<RoleId, RoleDefinition>;
  grants?: TimeBoundGrant[];
  userEmail?: string;
  branchId?: string;
  now?: Date;
}): boolean {
  const matrix = params.matrix ?? DEFAULT_ROLE_MATRIX;
  const roleDef = matrix[params.role];
  if (roleDef?.permissions[params.resource]?.includes(params.action)) {
    return true;
  }
  const now = params.now ?? new Date();
  if (params.grants && params.userEmail) {
    return params.grants.some(
      (g) =>
        g.userEmail === params.userEmail &&
        g.resource === params.resource &&
        g.action === params.action &&
        (!params.branchId || g.branchId === params.branchId) &&
        new Date(g.expiresAt) > now
    );
  }
  return false;
}

export const API_SCOPE_MAP: Record<ResourceId, string> = {
  menu: 'hospitality.menu.*',
  orders: 'hospitality.orders.*',
  kds: 'hospitality.kitchen.display',
  reservations: 'hospitality.dining.reservations',
  rooms: 'hospitality.lodging.rooms',
  bookings: 'hospitality.lodging.bookings',
  housekeeping: 'hospitality.lodging.housekeeping',
  offers: 'hospitality.growth.offers',
  reviews: 'hospitality.trust.reviews',
  crm: 'hospitality.guests.crm',
  content: 'hospitality.cms.content',
  finance: 'hospitality.billing.ledger',
  staff: 'hospitality.ops.staff',
  inventory: 'hospitality.ops.inventory',
  theme: 'hospitality.platform.branding',
  integrations: 'hospitality.platform.adapters',
  rbac: 'hospitality.security.rbac',
  audit: 'hospitality.security.audit',
};
