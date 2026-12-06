/*
 * Copyright (c) [YEAR] [OWNER_LEGAL_NAME]. All rights reserved.
 * Licensed under the Proprietary Commercial License (SEE LICENSE IN LICENSE).
 */
import { z } from 'zod';

export const DietaryTagSchema = z.enum([
  'vegan',
  'vegetarian',
  'gluten_free',
  'dairy_free',
  'halal',
  'nut_free',
]);
export type DietaryTag = z.infer<typeof DietaryTagSchema>;

export const AllergenSchema = z.enum([
  'gluten',
  'dairy',
  'nuts',
  'shellfish',
  'eggs',
  'soy',
  'sulfites',
]);
export type Allergen = z.infer<typeof AllergenSchema>;

export const MenuItemBadgeSchema = z.enum(['chefs_pick', 'best_seller', 'new', 'seasonal']);
export type MenuItemBadge = z.infer<typeof MenuItemBadgeSchema>;

export const MealPeriodSchema = z.enum([
  'breakfast',
  'lunch',
  'dinner',
  'tasting',
  'happy_hour',
  'kids',
  'beverages',
  'wine',
  'desserts',
]);
export type MealPeriod = z.infer<typeof MealPeriodSchema>;

export const MenuItemVariantSchema = z.object({
  id: z.string(),
  label: z.string(),
  priceDeltaCents: z.number().int(),
});

export const MenuModifierSchema = z.object({
  id: z.string(),
  name: z.string(),
  priceCents: z.number().int().nonnegative(),
});

export const MenuItemSchema = z.object({
  id: z.string(),
  tenantId: z.string(),
  branchId: z.string(),
  name: z.string().min(1),
  description: z.string(),
  category: z.string(),
  mealPeriod: MealPeriodSchema,
  priceCents: z.number().int().nonnegative(),
  currency: z.string().default('USD'),
  image: z.string(),
  gallery: z.array(z.string()).default([]),
  dietaryTags: z.array(DietaryTagSchema).default([]),
  allergens: z.array(AllergenSchema).default([]),
  badges: z.array(MenuItemBadgeSchema).default([]),
  spiceLevel: z.number().int().min(0).max(3).default(0),
  calories: z.number().int().nonnegative().default(0),
  proteinG: z.number().nonnegative().default(0),
  carbsG: z.number().nonnegative().default(0),
  fatG: z.number().nonnegative().default(0),
  ingredients: z.array(z.string()).default([]),
  winePairing: z.string().optional(),
  variants: z.array(MenuItemVariantSchema).default([]),
  modifiers: z.array(MenuModifierSchema).default([]),
  available: z.boolean().default(true),
  isCombo: z.boolean().default(false),
  sortOrder: z.number().int().default(0),
});
export type MenuItem = z.infer<typeof MenuItemSchema>;

export const OrderStatusSchema = z.enum([
  'received',
  'preparing',
  'ready',
  'dispatched',
  'completed',
  'cancelled',
]);
export type OrderStatus = z.infer<typeof OrderStatusSchema>;

export const OrderChannelSchema = z.enum(['delivery', 'pickup', 'dine_in', 'room_service']);
export type OrderChannel = z.infer<typeof OrderChannelSchema>;

export const OrderLineItemSchema = z.object({
  menuItemId: z.string(),
  name: z.string(),
  quantity: z.number().int().positive(),
  unitPriceCents: z.number().int().nonnegative(),
  variantLabel: z.string().optional(),
  modifiers: z.array(z.string()).default([]),
  specialInstructions: z.string().optional(),
});
export type OrderLineItem = z.infer<typeof OrderLineItemSchema>;

export const OrderSchema = z.object({
  id: z.string(),
  tenantId: z.string(),
  branchId: z.string(),
  customerName: z.string().min(1),
  customerEmail: z.string().email().optional(),
  channel: OrderChannelSchema,
  status: OrderStatusSchema,
  deliveryZone: z.string().optional(),
  tableOrRoomNumber: z.string().optional(),
  scheduledFor: z.string().optional(),
  promoCode: z.string().optional(),
  items: z.array(OrderLineItemSchema).min(1),
  subtotalCents: z.number().int().nonnegative(),
  discountCents: z.number().int().nonnegative().default(0),
  taxCents: z.number().int().nonnegative(),
  tipCents: z.number().int().nonnegative().default(0),
  totalCents: z.number().int().nonnegative(),
  currency: z.string().default('USD'),
  paymentMethod: z.string().default('card'),
  idempotencyKey: z.string().optional(),
  createdAt: z.string(),
});
export type Order = z.infer<typeof OrderSchema>;

export const ReservationStatusSchema = z.enum([
  'confirmed',
  'seated',
  'waitlist',
  'completed',
  'cancelled',
]);
export type ReservationStatus = z.infer<typeof ReservationStatusSchema>;

export const DiningTableSchema = z.object({
  id: z.string(),
  branchId: z.string(),
  label: z.string(),
  area: z.enum(['Main Dining', 'Courtyard Terrace', 'Chef Counter', 'Private Salon']),
  capacity: z.number().int().positive(),
  x: z.number(),
  y: z.number(),
  status: z.enum(['available', 'occupied', 'reserved', 'cleaning']),
});
export type DiningTable = z.infer<typeof DiningTableSchema>;

export const TableReservationSchema = z.object({
  id: z.string(),
  tenantId: z.string(),
  branchId: z.string(),
  guestName: z.string().min(1),
  guestEmail: z.string().email(),
  guestPhone: z.string().min(5),
  partySize: z.number().int().min(1).max(20),
  date: z.string(),
  timeSlot: z.string(),
  seatingArea: z.enum(['Main Dining', 'Courtyard Terrace', 'Chef Counter', 'Private Salon']),
  tableId: z.string().optional(),
  occasion: z.string().optional(),
  reminderOptIn: z.boolean().default(true),
  status: ReservationStatusSchema,
  createdAt: z.string(),
});
export type TableReservation = z.infer<typeof TableReservationSchema>;

export const RatePlanSchema = z.object({
  id: z.string(),
  name: z.string(),
  refundable: z.boolean(),
  breakfastIncluded: z.boolean(),
  priceMultiplier: z.number().positive(),
  cancellationPolicy: z.string(),
});
export type RatePlan = z.infer<typeof RatePlanSchema>;

export const RoomSchema = z.object({
  id: z.string(),
  tenantId: z.string(),
  branchId: z.string(),
  roomNumber: z.string(),
  name: z.string(),
  category: z.enum(['Classic', 'Deluxe', 'Junior Suite', 'Penthouse']),
  description: z.string(),
  baseRateCents: z.number().int().positive(),
  maxGuests: z.number().int().positive(),
  sizeSqm: z.number().int().positive(),
  bedType: z.string(),
  viewType: z.string(),
  image: z.string(),
  gallery: z.array(z.string()),
  amenities: z.array(z.string()),
  housekeepingStatus: z.enum(['inspected', 'clean', 'dirty', 'maintenance']),
  bestRateGuaranteed: z.boolean().default(true),
  ratePlans: z.array(RatePlanSchema),
});
export type Room = z.infer<typeof RoomSchema>;

export const BookingStatusSchema = z.enum([
  'confirmed',
  'checked_in',
  'checked_out',
  'cancelled',
]);
export type BookingStatus = z.infer<typeof BookingStatusSchema>;

export const FolioChargeSchema = z.object({
  id: z.string(),
  description: z.string(),
  amountCents: z.number().int(),
  date: z.string(),
  category: z.enum(['room', 'dining', 'spa', 'tax', 'payment']),
});

export const RoomBookingSchema = z.object({
  id: z.string(),
  tenantId: z.string(),
  branchId: z.string(),
  roomId: z.string(),
  roomName: z.string(),
  guestName: z.string().min(1),
  guestEmail: z.string().email(),
  checkIn: z.string(),
  checkOut: z.string(),
  guestsCount: z.number().int().min(1),
  ratePlanId: z.string(),
  extras: z.array(z.string()).default([]),
  specialRequests: z.string().optional(),
  earlyCheckIn: z.boolean().default(false),
  lateCheckOut: z.boolean().default(false),
  subtotalCents: z.number().int().nonnegative(),
  taxesCents: z.number().int().nonnegative(),
  totalCents: z.number().int().nonnegative(),
  status: BookingStatusSchema,
  confirmationCode: z.string(),
  folio: z.array(FolioChargeSchema).default([]),
  createdAt: z.string(),
});
export type RoomBooking = z.infer<typeof RoomBookingSchema>;

export const OfferSchema = z.object({
  id: z.string(),
  tenantId: z.string(),
  code: z.string(),
  title: z.string(),
  subtitle: z.string(),
  domain: z.enum(['dining', 'hotel', 'bundle', 'spa']),
  discountType: z.enum(['percent', 'fixed_cents']),
  discountValue: z.number().int().positive(),
  minSpendCents: z.number().int().nonnegative().default(0),
  validUntil: z.string(),
  isFlashSale: z.boolean().default(false),
  active: z.boolean().default(true),
  image: z.string(),
});
export type Offer = z.infer<typeof OfferSchema>;

export const ReviewSchema = z.object({
  id: z.string(),
  tenantId: z.string(),
  branchId: z.string(),
  authorName: z.string(),
  rating: z.number().int().min(1).max(5),
  domain: z.enum(['dining', 'hotel', 'spa']),
  title: z.string(),
  comment: z.string(),
  reply: z.string().optional(),
  status: z.enum(['published', 'pending', 'flagged']).default('published'),
  createdAt: z.string(),
});
export type Review = z.infer<typeof ReviewSchema>;

export const UserProfileSchema = z.object({
  id: z.string(),
  tenantId: z.string(),
  email: z.string().email(),
  phone: z.string(),
  fullName: z.string(),
  role: z.string(),
  loyaltyTier: z.enum(['Explorer', 'Connoisseur', 'Ambassador']),
  loyaltyPoints: z.number().int().nonnegative(),
  dietaryPreferences: z.array(DietaryTagSchema).default([]),
  preferredLocale: z.enum(['en', 'fr', 'ar']).default('en'),
  savedAddresses: z
    .array(
      z.object({
        id: z.string(),
        label: z.string(),
        line1: z.string(),
        city: z.string(),
        postalCode: z.string(),
      })
    )
    .default([]),
  savedPaymentMethods: z
    .array(
      z.object({
        id: z.string(),
        brand: z.string(),
        last4: z.string(),
        exp: z.string(),
        isDefault: z.boolean(),
      })
    )
    .default([]),
  stayCount: z.number().int().nonnegative().default(0),
  lifetimeSpendCents: z.number().int().nonnegative().default(0),
});
export type UserProfile = z.infer<typeof UserProfileSchema>;

export const ContentItemSchema = z.object({
  id: z.string(),
  type: z.enum(['blog', 'event', 'faq', 'service', 'career', 'press']),
  title: z.string(),
  slug: z.string(),
  summary: z.string(),
  body: z.string(),
  category: z.string(),
  date: z.string(),
  image: z.string().optional(),
  metadata: z.record(z.string(), z.unknown()).default({}),
});
export type ContentItem = z.infer<typeof ContentItemSchema>;

export const MediaAssetSchema = z.object({
  id: z.string(),
  title: z.string(),
  url: z.string(),
  mimeType: z.string(),
  dimensions: z.string(),
  folder: z.enum(['rooms', 'dining', 'spa', 'editorial']),
  createdAt: z.string(),
});
export type MediaAsset = z.infer<typeof MediaAssetSchema>;

export const TenantSettingsSchema = z.object({
  tenantId: z.string(),
  platformMode: z.enum(['combined', 'restaurant', 'hotel']),
  defaultCurrency: z.enum(['USD', 'EUR', 'GBP', 'CHF', 'AED']),
  taxRatePercent: z.number().min(0).max(30),
  serviceChargePercent: z.number().min(0).max(25),
  webhooks: z.array(
    z.object({
      id: z.string(),
      url: z.string(),
      events: z.array(z.string()),
      active: z.boolean(),
    })
  ),
  pmsProvider: z.string(),
  posProvider: z.string(),
  channelManager: z.string(),
  mapProvider: z.enum(['svg-vector', 'mapbox', 'google-maps']),
});
export type TenantSettings = z.infer<typeof TenantSettingsSchema>;

export const StaffMemberSchema = z.object({
  id: z.string(),
  tenantId: z.string().optional(),
  branchId: z.string(),
  fullName: z.string(),
  email: z.string().email(),
  role: z.string(),
  department: z.enum(['Kitchen', 'Service', 'Front Desk', 'Housekeeping', 'Management']),
  shift: z.string(),
  status: z.enum(['on_duty', 'off_duty', 'break']),
});
export type StaffMember = z.infer<typeof StaffMemberSchema>;

export const InventoryItemSchema = z.object({
  id: z.string(),
  tenantId: z.string().optional(),
  branchId: z.string(),
  sku: z.string(),
  name: z.string(),
  category: z.enum(['Culinary', 'Cellar', 'Housekeeping', 'Spa']),
  quantity: z.number().nonnegative(),
  unit: z.string(),
  reorderPoint: z.number().nonnegative(),
  supplierName: z.string(),
  unitCostCents: z.number().int().nonnegative(),
});
export type InventoryItem = z.infer<typeof InventoryItemSchema>;

export const PaymentTransactionSchema = z.object({
  id: z.string(),
  referenceId: z.string(),
  provider: z.enum(['stripe', 'paypal', 'apple_pay', 'google_pay', 'adyen_regional']),
  type: z.enum(['charge', 'pre_auth', 'refund', 'split_bill']),
  amountCents: z.number().int().nonnegative(),
  currency: z.string(),
  status: z.enum(['succeeded', 'requires_3ds', 'pre_authorized', 'refunded', 'failed']),
  threeDsVerified: z.boolean().default(true),
  vatCents: z.number().int().nonnegative().default(0),
  createdAt: z.string(),
});
export type PaymentTransaction = z.infer<typeof PaymentTransactionSchema>;

export const AuditLogEntrySchema = z.object({
  id: z.string(),
  actorEmail: z.string(),
  actorRole: z.string(),
  action: z.string(),
  resource: z.string(),
  branchId: z.string(),
  timestamp: z.string(),
});
export type AuditLogEntry = z.infer<typeof AuditLogEntrySchema>;
