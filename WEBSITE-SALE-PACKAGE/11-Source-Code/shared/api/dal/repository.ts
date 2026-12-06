/*
 * Copyright (c) [YEAR] [OWNER_LEGAL_NAME]. All rights reserved.
 * Licensed under the Proprietary Commercial License (SEE LICENSE IN LICENSE).
 */
import type {
  AuditLogEntry,
  ContentItem,
  DiningTable,
  InventoryItem,
  MediaAsset,
  MenuItem,
  Offer,
  Order,
  PaymentTransaction,
  Review,
  Room,
  RoomBooking,
  StaffMember,
  TableReservation,
  TenantSettings,
  UserProfile,
} from '../contracts/schemas';

export type AdapterId =
  | 'mock'
  | 'rest'
  | 'graphql'
  | 'trpc'
  | 'supabase'
  | 'firebase'
  | 'appwrite'
  | 'pocketbase'
  | 'hasura'
  | 'postgrest'
  | 'mongodb'
  | 'strapi'
  | 'directus'
  | 'sanity';

export interface QueryParams {
  branchId?: string;
  tenantId?: string;
  filter?: Record<string, string | boolean | number>;
  cursor?: string;
  limit?: number;
  offset?: number;
  search?: string;
}

export interface PaginatedResult<T> {
  items: T[];
  total: number;
  nextCursor: string | null;
}

export interface IRepository<T extends { id: string }> {
  list(params?: QueryParams): Promise<PaginatedResult<T>>;
  getById(id: string): Promise<T | null>;
  create(input: Omit<T, 'id'> & { id?: string }): Promise<T>;
  update(id: string, patch: Partial<T>): Promise<T>;
  delete(id: string): Promise<void>;
}

export interface AdapterHealth {
  adapterId: AdapterId;
  status: 'healthy' | 'degraded' | 'offline';
  latencyMs: number;
  apiVersion: string;
  circuitState: 'CLOSED' | 'OPEN' | 'HALF_OPEN';
  lastCheckedAt: string;
}

export interface IDataProvider {
  readonly id: AdapterId;
  readonly label: string;
  readonly transport: string;
  healthCheck(): Promise<AdapterHealth>;
  menu: IRepository<MenuItem>;
  orders: IRepository<Order>;
  reservations: IRepository<TableReservation>;
  tables: IRepository<DiningTable>;
  rooms: IRepository<Room>;
  bookings: IRepository<RoomBooking>;
  offers: IRepository<Offer>;
  reviews: IRepository<Review>;
  users: IRepository<UserProfile>;
  content: IRepository<ContentItem>;
  media: IRepository<MediaAsset>;
  settings: IRepository<TenantSettings & { id: string }>;
  staff: IRepository<StaffMember>;
  inventory: IRepository<InventoryItem>;
  payments: IRepository<PaymentTransaction>;
  auditLogs: IRepository<AuditLogEntry>;
}
