/*
 * Copyright (c) [YEAR] [OWNER_LEGAL_NAME]. All rights reserved.
 * Licensed under the Proprietary Commercial License (SEE LICENSE IN LICENSE).
 */
import {
  Timestamp,
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  query,
  runTransaction,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
  type QueryConstraint,
} from 'firebase/firestore';
import {
  OperationType,
  auth,
  db,
  handleFirestoreError,
  testConnection,
} from '../../firebase/client';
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
import type {
  AdapterHealth,
  IDataProvider,
  IRepository,
  PaginatedResult,
  QueryParams,
} from '../dal/repository';
import { INITIAL_MOCK_DATA } from './mock-data';
import type { RoleDefinition, RoleId, TimeBoundGrant } from '../rbac/rbac';
import type { ActiveSessionDevice, GdprConsent } from '../auth/AuthProvider';

const TENANT_ID = 'valmont-group';

function sanitizeId(raw: string, fallbackPrefix: string): string {
  const cleaned = raw.replace(/[^a-zA-Z0-9_-]/g, '-').slice(0, 120);
  return cleaned || `${fallbackPrefix}-${Date.now()}`;
}

function stripUndefined<T extends Record<string, unknown>>(obj: T): T {
  const out: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(obj)) {
    if (v !== undefined) out[k] = v;
  }
  return out as T;
}

function normalizeDoc<T>(raw: Record<string, unknown>): T {
  const out: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(raw)) {
    if (v instanceof Timestamp) {
      out[k] = v.toDate().toISOString();
    } else if (
      v &&
      typeof v === 'object' &&
      'seconds' in (v as Record<string, unknown>) &&
      typeof (v as { toDate?: () => Date }).toDate === 'function'
    ) {
      out[k] = (v as { toDate: () => Date }).toDate().toISOString();
    } else {
      out[k] = v;
    }
  }
  return out as T;
}

function enumerateNightDates(checkIn: string, checkOut: string): string[] {
  const start = new Date(`${checkIn}T00:00:00Z`);
  const end = new Date(`${checkOut}T00:00:00Z`);
  if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime()) || end <= start) {
    return [];
  }
  const dates: string[] = [];
  const cursor = new Date(start);
  while (cursor < end && dates.length < 60) {
    dates.push(cursor.toISOString().slice(0, 10));
    cursor.setUTCDate(cursor.getUTCDate() + 1);
  }
  return dates;
}

async function isCurrentUserAdmin(): Promise<boolean> {
  const user = auth.currentUser;
  if (!user || !user.emailVerified) return false;
  try {
    const snap = await getDoc(doc(db, 'admins', user.uid));
    if (!snap.exists()) return false;
    const data = snap.data() as { active?: boolean };
    return data.active !== false;
  } catch {
    return false;
  }
}

function applyClientFilter<T extends Record<string, unknown>>(
  items: T[],
  params?: QueryParams
): PaginatedResult<T> {
  let result = [...items];
  if (params?.branchId && params.branchId !== 'all') {
    result = result.filter(
      (item) => !('branchId' in item) || item.branchId === params.branchId
    );
  }
  if (params?.search) {
    const q = params.search.toLowerCase();
    result = result.filter((item) => JSON.stringify(item).toLowerCase().includes(q));
  }
  if (params?.filter) {
    for (const [key, val] of Object.entries(params.filter)) {
      result = result.filter((item) => item[key] === val);
    }
  }
  const offset = params?.offset ?? 0;
  const limit = params?.limit ?? result.length;
  const sliced = result.slice(offset, offset + limit);
  return {
    items: sliced,
    total: result.length,
    nextCursor: offset + sliced.length < result.length ? String(offset + sliced.length) : null,
  };
}

class FirestorePublicCatalogRepo<T extends { id: string } & Record<string, unknown>> implements IRepository<T> {
  constructor(
    private readonly collectionName: string,
    private readonly extraConstraints: QueryConstraint[] = []
  ) {}

  async list(params?: QueryParams): Promise<PaginatedResult<T>> {
    try {
      const q = query(
        collection(db, this.collectionName),
        where('tenantId', '==', TENANT_ID),
        ...this.extraConstraints
      );
      const snap = await getDocs(q);
      if (snap.empty) {
        return { items: [], total: 0, nextCursor: null };
      }
      const items = snap.docs.map((d) => normalizeDoc<T>({ ...d.data(), id: d.id }));
      return applyClientFilter(items, params);
    } catch (error) {
      handleFirestoreError(error, OperationType.LIST, this.collectionName);
    }
  }

  async getById(id: string): Promise<T | null> {
    const cleanId = sanitizeId(id, 'doc');
    const path = `${this.collectionName}/${cleanId}`;
    try {
      const snap = await getDoc(doc(db, this.collectionName, cleanId));
      if (!snap.exists()) return null;
      return normalizeDoc<T>({ ...snap.data(), id: snap.id });
    } catch (error) {
      handleFirestoreError(error, OperationType.GET, path);
    }
  }

  async create(input: Omit<T, 'id'> & { id?: string }): Promise<T> {
    const id = sanitizeId(input.id ?? `${this.collectionName.slice(0, 3)}-${Date.now()}`, 'doc');
    const path = `${this.collectionName}/${id}`;
    try {
      const payload = stripUndefined({
        ...input,
        id,
        tenantId: TENANT_ID,
        updatedAt: serverTimestamp(),
      });
      await setDoc(doc(db, this.collectionName, id), payload);
      return normalizeDoc<T>({ ...input, id, tenantId: TENANT_ID } as Record<string, unknown>);
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, path);
    }
  }

  async update(id: string, patch: Partial<T>): Promise<T> {
    const cleanId = sanitizeId(id, 'doc');
    const path = `${this.collectionName}/${cleanId}`;
    try {
      const ref = doc(db, this.collectionName, cleanId);
      const existing = await getDoc(ref);
      const cleanPatch = stripUndefined({ ...patch, updatedAt: serverTimestamp() });
      if (existing.exists()) {
        await updateDoc(ref, cleanPatch);
        const refreshed = await getDoc(ref);
        return normalizeDoc<T>({ ...refreshed.data(), id: cleanId });
      }
      const created = stripUndefined({
        ...patch,
        id: cleanId,
        tenantId: TENANT_ID,
        updatedAt: serverTimestamp(),
      });
      await setDoc(ref, created);
      return normalizeDoc<T>({ ...patch, id: cleanId, tenantId: TENANT_ID } as Record<string, unknown>);
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, path);
    }
  }

  async delete(id: string): Promise<void> {
    const cleanId = sanitizeId(id, 'doc');
    const path = `${this.collectionName}/${cleanId}`;
    try {
      await deleteDoc(doc(db, this.collectionName, cleanId));
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, path);
    }
  }
}

class FirestoreOwnedRepo<T extends { id: string } & Record<string, unknown>> implements IRepository<T> {
  constructor(
    protected readonly collectionName: string,
    protected readonly timestampField: 'createdAt' | 'timestamp' | 'requestedAt' = 'createdAt',
    protected readonly actorField: 'ownerUid' | 'actorUid' = 'ownerUid'
  ) {}

  async list(params?: QueryParams): Promise<PaginatedResult<T>> {
    const user = auth.currentUser;
    if (!user || !user.emailVerified) {
      return { items: [], total: 0, nextCursor: null };
    }
    const path = this.collectionName;
    try {
      const admin = await isCurrentUserAdmin();
      const col = collection(db, this.collectionName);
      const q = admin
        ? query(col)
        : query(col, where(this.actorField, '==', user.uid));
      const snap = await getDocs(q);
      const items = snap.docs.map((d) => normalizeDoc<T>({ ...d.data(), id: d.id }));
      return applyClientFilter(items, params);
    } catch (error) {
      handleFirestoreError(error, OperationType.LIST, path);
    }
  }

  async getById(id: string): Promise<T | null> {
    const user = auth.currentUser;
    if (!user || !user.emailVerified) return null;
    const cleanId = sanitizeId(id, 'doc');
    const path = `${this.collectionName}/${cleanId}`;
    try {
      const snap = await getDoc(doc(db, this.collectionName, cleanId));
      if (!snap.exists()) return null;
      return normalizeDoc<T>({ ...snap.data(), id: snap.id });
    } catch (error) {
      handleFirestoreError(error, OperationType.GET, path);
    }
  }

  async create(input: Omit<T, 'id'> & { id?: string }): Promise<T> {
    const user = auth.currentUser;
    if (!user || !user.emailVerified) {
      throw new Error('Verified authentication required to persist record.');
    }
    const cleanId = sanitizeId(input.id ?? `${this.collectionName.slice(0, 3).toUpperCase()}-${Date.now()}`, 'doc');
    const path = `${this.collectionName}/${cleanId}`;
    try {
      const payload = stripUndefined({
        ...input,
        id: cleanId,
        [this.actorField]: user.uid,
        [this.timestampField]: serverTimestamp(),
      });
      await setDoc(doc(db, this.collectionName, cleanId), payload);
      return normalizeDoc<T>({
        ...input,
        id: cleanId,
        [this.actorField]: user.uid,
        [this.timestampField]: new Date().toISOString(),
      } as Record<string, unknown>);
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, path);
    }
  }

  async update(id: string, patch: Partial<T>): Promise<T> {
    const user = auth.currentUser;
    if (!user || !user.emailVerified) {
      throw new Error('Verified authentication required to update record.');
    }
    const cleanId = sanitizeId(id, 'doc');
    const path = `${this.collectionName}/${cleanId}`;
    try {
      const ref = doc(db, this.collectionName, cleanId);
      const cleanPatch = stripUndefined({ ...patch, updatedAt: serverTimestamp() });
      await updateDoc(ref, cleanPatch);
      const snap = await getDoc(ref);
      return normalizeDoc<T>({ ...snap.data(), id: cleanId });
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, path);
    }
  }

  async delete(id: string): Promise<void> {
    const cleanId = sanitizeId(id, 'doc');
    const path = `${this.collectionName}/${cleanId}`;
    try {
      await deleteDoc(doc(db, this.collectionName, cleanId));
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, path);
    }
  }
}

class FirestoreBookingsRepo extends FirestoreOwnedRepo<RoomBooking & Record<string, unknown>> {
  constructor() {
    super('room_bookings', 'createdAt', 'ownerUid');
  }

  override async create(input: Omit<RoomBooking & Record<string, unknown>, 'id'> & { id?: string }): Promise<RoomBooking & Record<string, unknown>> {
    const user = auth.currentUser;
    if (!user || !user.emailVerified) {
      throw new Error('Verified authentication required to reserve a suite.');
    }
    const cleanId = sanitizeId(input.id ?? `BKG-${Date.now()}`, 'bkg');
    const nights = enumerateNightDates(String(input.checkIn ?? ''), String(input.checkOut ?? ''));
    if (nights.length === 0) {
      throw new Error('Check-out date must be after check-in date.');
    }

    try {
      await runTransaction(db, async (tx) => {
        const slotRefs = nights.map((nightDate) =>
          doc(db, 'availability_slots', `${input.roomId}_${nightDate.replaceAll('-', '')}`)
        );
        const existingSlots = await Promise.all(slotRefs.map((ref) => tx.get(ref)));
        const taken = existingSlots.find(
          (snap) => snap.exists() && snap.data()?.status === 'held'
        );
        if (taken) {
          throw new Error('Selected suite dates are already reserved. Please select different dates.');
        }

        nights.forEach((nightDate, idx) => {
          const slotId = `${input.roomId}_${nightDate.replaceAll('-', '')}`;
          tx.set(slotRefs[idx], {
            id: slotId,
            ownerUid: user.uid,
            tenantId: input.tenantId || TENANT_ID,
            branchId: input.branchId,
            resourceType: 'room',
            resourceId: input.roomId,
            startDate: nightDate,
            endDate: nightDate,
            status: 'held',
            updatedAt: serverTimestamp(),
          });
        });

        tx.set(
          doc(db, 'room_bookings', cleanId),
          stripUndefined({
            ...input,
            id: cleanId,
            ownerUid: user.uid,
            createdAt: serverTimestamp(),
          })
        );
      });

      return normalizeDoc<RoomBooking & Record<string, unknown>>({
        ...input,
        id: cleanId,
        ownerUid: user.uid,
        createdAt: new Date().toISOString(),
      } as Record<string, unknown>);
    } catch (error) {
      if (error instanceof Error && error.message.includes('already reserved')) {
        throw error;
      }
      handleFirestoreError(error, OperationType.CREATE, `room_bookings/${cleanId}`);
    }
  }
}

class FirestoreAdminOnlyRepo<T extends { id: string } & Record<string, unknown>> implements IRepository<T> {
  constructor(private readonly collectionName: string) {}

  async list(params?: QueryParams): Promise<PaginatedResult<T>> {
    const admin = await isCurrentUserAdmin();
    if (!admin) return { items: [], total: 0, nextCursor: null };
    try {
      const snap = await getDocs(collection(db, this.collectionName));
      const items = snap.docs.map((d) => normalizeDoc<T>({ ...d.data(), id: d.id }));
      return applyClientFilter(items, params);
    } catch (error) {
      handleFirestoreError(error, OperationType.LIST, this.collectionName);
    }
  }

  async getById(id: string): Promise<T | null> {
    const admin = await isCurrentUserAdmin();
    if (!admin) return null;
    const cleanId = sanitizeId(id, 'doc');
    try {
      const snap = await getDoc(doc(db, this.collectionName, cleanId));
      return snap.exists() ? normalizeDoc<T>({ ...snap.data(), id: snap.id }) : null;
    } catch (error) {
      handleFirestoreError(error, OperationType.GET, `${this.collectionName}/${cleanId}`);
    }
  }

  async create(input: Omit<T, 'id'> & { id?: string }): Promise<T> {
    const cleanId = sanitizeId(input.id ?? `${this.collectionName.slice(0, 3)}-${Date.now()}`, 'doc');
    const path = `${this.collectionName}/${cleanId}`;
    try {
      const payload = stripUndefined({ ...input, id: cleanId, updatedAt: serverTimestamp() });
      await setDoc(doc(db, this.collectionName, cleanId), payload);
      return normalizeDoc<T>({ ...input, id: cleanId } as Record<string, unknown>);
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, path);
    }
  }

  async update(id: string, patch: Partial<T>): Promise<T> {
    const cleanId = sanitizeId(id, 'doc');
    const path = `${this.collectionName}/${cleanId}`;
    try {
      const ref = doc(db, this.collectionName, cleanId);
      await updateDoc(ref, stripUndefined({ ...patch, updatedAt: serverTimestamp() }));
      const snap = await getDoc(ref);
      return normalizeDoc<T>({ ...snap.data(), id: cleanId });
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, path);
    }
  }

  async delete(id: string): Promise<void> {
    const cleanId = sanitizeId(id, 'doc');
    try {
      await deleteDoc(doc(db, this.collectionName, cleanId));
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, `${this.collectionName}/${cleanId}`);
    }
  }
}

class FirestoreUsersRepo implements IRepository<UserProfile> {
  async list(params?: QueryParams): Promise<PaginatedResult<UserProfile>> {
    const user = auth.currentUser;
    if (!user || !user.emailVerified) {
      return { items: [], total: 0, nextCursor: null };
    }
    try {
      const admin = await isCurrentUserAdmin();
      if (admin) {
        const [pubSnap, privSnap] = await Promise.all([
          getDocs(collection(db, 'users')),
          getDocs(collection(db, 'users_private')),
        ]);
        const privMap = new Map(privSnap.docs.map((d) => [d.id, normalizeDoc<Record<string, unknown>>(d.data())]));
        const merged = pubSnap.docs.map((d) => {
          const pub = normalizeDoc<Record<string, unknown>>({ ...d.data(), id: d.id });
          const priv = privMap.get(d.id) ?? {};
          return {
            email: '',
            phone: '',
            savedAddresses: [],
            savedPaymentMethods: [],
            dietaryPreferences: [],
            stayCount: 0,
            lifetimeSpendCents: 0,
            ...pub,
            ...priv,
            id: d.id,
          } as unknown as UserProfile;
        });
        return applyClientFilter(merged as unknown as Record<string, unknown>[], params) as unknown as PaginatedResult<UserProfile>;
      }
      const own = await this.getById(user.uid);
      return own ? { items: [own], total: 1, nextCursor: null } : { items: [], total: 0, nextCursor: null };
    } catch (error) {
      handleFirestoreError(error, OperationType.LIST, 'users');
    }
  }

  async getById(id: string): Promise<UserProfile | null> {
    const user = auth.currentUser;
    if (!user || !user.emailVerified) return null;
    const cleanId = sanitizeId(id, 'usr');
    try {
      const [pubSnap, privSnap] = await Promise.all([
        getDoc(doc(db, 'users', cleanId)),
        getDoc(doc(db, 'users_private', cleanId)),
      ]);
      if (!pubSnap.exists()) return null;
      const pub = normalizeDoc<Record<string, unknown>>({ ...pubSnap.data(), id: cleanId });
      const priv = privSnap.exists() ? normalizeDoc<Record<string, unknown>>(privSnap.data()) : {};
      return {
        email: user.email || '',
        phone: '',
        savedAddresses: [],
        savedPaymentMethods: [],
        dietaryPreferences: [],
        stayCount: 0,
        lifetimeSpendCents: 0,
        ...pub,
        ...priv,
        id: cleanId,
      } as unknown as UserProfile;
    } catch (error) {
      handleFirestoreError(error, OperationType.GET, `users/${cleanId}`);
    }
  }

  async create(input: Omit<UserProfile, 'id'> & { id?: string }): Promise<UserProfile> {
    const user = auth.currentUser;
    if (!user || !user.emailVerified) throw new Error('Verified authentication required.');
    const cleanId = sanitizeId(input.id ?? user.uid, 'usr');
    try {
      await setDoc(doc(db, 'users', cleanId), {
        id: cleanId,
        tenantId: TENANT_ID,
        fullName: (input.fullName || user.displayName || 'Authenticated Guest').slice(0, 120),
        role: input.role || 'loyalty_member',
        loyaltyTier: input.loyaltyTier || 'Explorer',
        loyaltyPoints: input.loyaltyPoints ?? 0,
        dietaryPreferences: input.dietaryPreferences ?? [],
        favoriteDishIds: [],
        preferredLocale: input.preferredLocale || 'en',
        stayCount: input.stayCount ?? 0,
        lifetimeSpendCents: input.lifetimeSpendCents ?? 0,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      await setDoc(doc(db, 'users_private', cleanId), {
        id: cleanId,
        email: input.email || user.email || '',
        phone: input.phone || '',
        savedAddresses: input.savedAddresses ?? [],
        savedPaymentMethods: input.savedPaymentMethods ?? [],
        updatedAt: serverTimestamp(),
      });
      return { ...input, id: cleanId } as UserProfile;
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, `users/${cleanId}`);
    }
  }

  async update(id: string, patch: Partial<UserProfile>): Promise<UserProfile> {
    const cleanId = sanitizeId(id, 'usr');
    try {
      const publicPatch: Record<string, unknown> = { updatedAt: serverTimestamp() };
      if (patch.fullName !== undefined) publicPatch.fullName = patch.fullName.slice(0, 120);
      if (patch.dietaryPreferences !== undefined) publicPatch.dietaryPreferences = patch.dietaryPreferences.slice(0, 10);
      if (patch.preferredLocale !== undefined) publicPatch.preferredLocale = patch.preferredLocale;
      if (patch.loyaltyPoints !== undefined) publicPatch.loyaltyPoints = patch.loyaltyPoints;
      if (patch.loyaltyTier !== undefined) publicPatch.loyaltyTier = patch.loyaltyTier;
      if (patch.role !== undefined) publicPatch.role = patch.role;
      if (Object.keys(publicPatch).length > 1) {
        await updateDoc(doc(db, 'users', cleanId), publicPatch);
      }

      const privPatch: Record<string, unknown> = { updatedAt: serverTimestamp() };
      if (patch.email !== undefined) privPatch.email = patch.email;
      if (patch.phone !== undefined) privPatch.phone = patch.phone.slice(0, 32);
      if (patch.savedAddresses !== undefined) privPatch.savedAddresses = patch.savedAddresses.slice(0, 20);
      if (patch.savedPaymentMethods !== undefined) privPatch.savedPaymentMethods = patch.savedPaymentMethods.slice(0, 10);
      if (Object.keys(privPatch).length > 1) {
        await updateDoc(doc(db, 'users_private', cleanId), privPatch);
      }

      const updated = await this.getById(cleanId);
      return updated ?? ({ id: cleanId, ...patch } as UserProfile);
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `users/${cleanId}`);
    }
  }

  async delete(id: string): Promise<void> {
    const cleanId = sanitizeId(id, 'usr');
    try {
      await Promise.all([
        deleteDoc(doc(db, 'users_private', cleanId)),
        deleteDoc(doc(db, 'users', cleanId)),
      ]);
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, `users/${cleanId}`);
    }
  }
}

/**
 * Explicit admin-initiated catalog onboarding helper.
 * Seeds ONLY non-PII storefront catalog templates (settings, menu_items, dining_tables, rooms, offers, content, media).
 * Never seeds synthetic orders, bookings, payments, staff, inventory, or personal data.
 */
export async function seedTemplateCatalogToFirestore(): Promise<{ seededCount: number }> {
  const user = auth.currentUser;
  if (!user || !user.emailVerified) {
    throw new Error('Verified administrator sign-in required.');
  }
  const admin = await isCurrentUserAdmin();
  if (!admin) {
    throw new Error('Administrator privileges required to initialize catalog templates.');
  }

  const batch = writeBatch(db);
  let seededCount = 0;

  for (const item of INITIAL_MOCK_DATA.menu) {
    batch.set(doc(db, 'menu_items', item.id), { ...item, updatedAt: serverTimestamp() });
    seededCount += 1;
  }
  for (const table of INITIAL_MOCK_DATA.tables) {
    batch.set(doc(db, 'dining_tables', table.id), { ...table, tenantId: TENANT_ID, updatedAt: serverTimestamp() });
    seededCount += 1;
  }
  for (const room of INITIAL_MOCK_DATA.rooms) {
    batch.set(doc(db, 'rooms', room.id), { ...room, updatedAt: serverTimestamp() });
    seededCount += 1;
  }
  for (const offer of INITIAL_MOCK_DATA.offers) {
    batch.set(doc(db, 'offers', offer.id), { ...offer, updatedAt: serverTimestamp() });
    seededCount += 1;
  }
  for (const contentItem of INITIAL_MOCK_DATA.content) {
    batch.set(doc(db, 'content', contentItem.id), { ...contentItem, tenantId: TENANT_ID, updatedAt: serverTimestamp() });
    seededCount += 1;
  }
  for (const mediaItem of INITIAL_MOCK_DATA.media) {
    batch.set(doc(db, 'media', mediaItem.id), { ...mediaItem, tenantId: TENANT_ID, updatedAt: serverTimestamp() });
    seededCount += 1;
  }
  for (const setting of INITIAL_MOCK_DATA.settings) {
    batch.set(doc(db, 'settings', setting.id), { ...setting, updatedAt: serverTimestamp() });
    seededCount += 1;
  }

  await batch.commit();
  return { seededCount };
}

export class FirebaseDataProvider implements IDataProvider {
  readonly id = 'firebase' as const;
  readonly label = 'Firebase Cloud Firestore';
  readonly transport = 'Firestore Web SDK + Security Rules';

  readonly menu = new FirestorePublicCatalogRepo<MenuItem & Record<string, unknown>>(
    'menu_items'
  ) as unknown as IRepository<MenuItem>;

  readonly orders = new FirestoreOwnedRepo<Order & Record<string, unknown>>(
    'orders',
    'createdAt',
    'ownerUid'
  ) as unknown as IRepository<Order>;

  readonly reservations = new FirestoreOwnedRepo<TableReservation & Record<string, unknown>>(
    'table_reservations',
    'createdAt',
    'ownerUid'
  ) as unknown as IRepository<TableReservation>;

  readonly tables = new FirestorePublicCatalogRepo<DiningTable & Record<string, unknown>>(
    'dining_tables'
  ) as unknown as IRepository<DiningTable>;

  readonly rooms = new FirestorePublicCatalogRepo<Room & Record<string, unknown>>(
    'rooms'
  ) as unknown as IRepository<Room>;

  readonly bookings = new FirestoreBookingsRepo() as unknown as IRepository<RoomBooking>;

  readonly offers = new FirestorePublicCatalogRepo<Offer & Record<string, unknown>>(
    'offers'
  ) as unknown as IRepository<Offer>;

  readonly reviews = {
    list: async (params?: QueryParams): Promise<PaginatedResult<Review>> => {
      try {
        const admin = await isCurrentUserAdmin();
        const q = admin
          ? query(collection(db, 'reviews'))
          : query(collection(db, 'reviews'), where('status', '==', 'published'));
        const snap = await getDocs(q);
        if (snap.empty) {
          return { items: [], total: 0, nextCursor: null };
        }
        const items = snap.docs.map((d) => normalizeDoc<Review>({ ...d.data(), id: d.id }));
        return applyClientFilter(items as unknown as Record<string, unknown>[], params) as unknown as PaginatedResult<Review>;
      } catch (error) {
        handleFirestoreError(error, OperationType.LIST, 'reviews');
      }
    },
    getById: async (id: string): Promise<Review | null> => {
      const cleanId = sanitizeId(id, 'rev');
      const snap = await getDoc(doc(db, 'reviews', cleanId));
      if (!snap.exists()) return null;
      return normalizeDoc<Review>({ ...snap.data(), id: snap.id });
    },
    create: async (input: Omit<Review, 'id'> & { id?: string }): Promise<Review> => {
      const user = auth.currentUser;
      if (!user || !user.emailVerified) throw new Error('Verified sign-in required to publish a review.');
      const cleanId = sanitizeId(input.id ?? `rev-${Date.now()}`, 'rev');
      await setDoc(doc(db, 'reviews', cleanId), {
        ...input,
        id: cleanId,
        ownerUid: user.uid,
        tenantId: TENANT_ID,
        status: 'published',
        createdAt: serverTimestamp(),
      });
      return { ...input, id: cleanId };
    },
    update: async (id: string, patch: Partial<Review>): Promise<Review> => {
      const cleanId = sanitizeId(id, 'rev');
      await updateDoc(doc(db, 'reviews', cleanId), stripUndefined({ ...patch, updatedAt: serverTimestamp() }));
      const snap = await getDoc(doc(db, 'reviews', cleanId));
      return normalizeDoc<Review>({ ...snap.data(), id: cleanId });
    },
    delete: async (id: string): Promise<void> => {
      await deleteDoc(doc(db, 'reviews', sanitizeId(id, 'rev')));
    },
  };

  readonly users = new FirestoreUsersRepo();

  readonly content = new FirestorePublicCatalogRepo<ContentItem & Record<string, unknown>>(
    'content'
  ) as unknown as IRepository<ContentItem>;

  readonly media = new FirestorePublicCatalogRepo<MediaAsset & Record<string, unknown>>(
    'media'
  ) as unknown as IRepository<MediaAsset>;

  readonly settings = new FirestorePublicCatalogRepo<TenantSettings & { id: string } & Record<string, unknown>>(
    'settings'
  ) as unknown as IRepository<TenantSettings & { id: string }>;

  readonly staff = new FirestoreAdminOnlyRepo<StaffMember & Record<string, unknown>>(
    'staff'
  ) as unknown as IRepository<StaffMember>;

  readonly inventory = new FirestoreAdminOnlyRepo<InventoryItem & Record<string, unknown>>(
    'inventory'
  ) as unknown as IRepository<InventoryItem>;

  readonly payments = new FirestoreOwnedRepo<PaymentTransaction & Record<string, unknown>>(
    'payments',
    'createdAt',
    'ownerUid'
  ) as unknown as IRepository<PaymentTransaction>;

  readonly auditLogs = new FirestoreOwnedRepo<AuditLogEntry & Record<string, unknown>>(
    'audit_logs',
    'timestamp',
    'actorUid'
  ) as unknown as IRepository<AuditLogEntry>;

  async healthCheck(): Promise<AdapterHealth> {
    const t0 = typeof performance !== 'undefined' ? performance.now() : Date.now();
    const ok = await testConnection();
    const latency = Math.max(1, Math.round((typeof performance !== 'undefined' ? performance.now() : Date.now()) - t0));
    return {
      adapterId: 'firebase',
      status: ok ? 'healthy' : 'degraded',
      latencyMs: latency,
      apiVersion: '2026-12',
      circuitState: 'CLOSED',
      lastCheckedAt: new Date().toISOString(),
    };
  }
}

export interface ConciergeRequestRecord {
  id: string;
  ownerUid: string;
  branchId: string;
  serviceType: string;
  guestName: string;
  guestEmail: string;
  preferredDate: string;
  details?: string;
  status: 'pending' | 'confirmed' | 'completed';
  createdAt: string;
}

export interface GiftVoucherRecord {
  id: string;
  ownerUid: string;
  code: string;
  amountCents: number;
  currency: 'USD' | 'EUR' | 'GBP' | 'CHF' | 'AED';
  recipientName: string;
  message?: string;
  style: 'emerald' | 'obsidian' | 'travertine';
  status: 'issued' | 'redeemed';
  createdAt: string;
}

export interface BundleQuoteRecord {
  id: string;
  ownerUid: string;
  items: string[];
  discountPercent: number;
  totalCents: number;
  status: 'saved' | 'booked';
  createdAt: string;
}

export interface EventRsvpRecord {
  id: string;
  ownerUid: string;
  eventId: string;
  eventTitle: string;
  branchId: string;
  seats: number;
  guestEmail: string;
  status: 'confirmed' | 'cancelled';
  createdAt: string;
}

export interface ConciergeMessageRecord {
  id: string;
  ownerUid: string;
  branchId: string;
  sender: 'guest' | 'concierge';
  text: string;
  createdAt: string;
}

export async function listOwnedCollection<T extends { id: string }>(
  collectionName: string
): Promise<T[]> {
  const user = auth.currentUser;
  if (!user || !user.emailVerified) return [];
  try {
    const admin = await isCurrentUserAdmin();
    const col = collection(db, collectionName);
    const q = admin ? query(col) : query(col, where('ownerUid', '==', user.uid));
    const snap = await getDocs(q);
    return snap.docs.map((d) => normalizeDoc<T>({ ...d.data(), id: d.id }));
  } catch {
    return [];
  }
}

export async function createOwnedDocument<T extends { id: string }>(
  collectionName: string,
  idPrefix: string,
  data: Record<string, unknown>,
  timestampField: 'createdAt' | 'requestedAt' = 'createdAt'
): Promise<T | null> {
  const user = auth.currentUser;
  if (!user || !user.emailVerified) return null;
  const id = sanitizeId(`${idPrefix}-${Date.now()}`, idPrefix);
  await setDoc(doc(db, collectionName, id), stripUndefined({
    ...data,
    id,
    ownerUid: user.uid,
    [timestampField]: serverTimestamp(),
  }));
  return {
    ...data,
    id,
    ownerUid: user.uid,
    [timestampField]: new Date().toISOString(),
  } as unknown as T;
}

export async function saveUserPrivateSecurityFields(
  uid: string,
  email: string,
  patch: {
    gdprConsent?: GdprConsent;
    mfaEnabled?: boolean;
    passkeyEnrolled?: boolean;
    devices?: ActiveSessionDevice[];
  }
): Promise<void> {
  const user = auth.currentUser;
  if (!user || !user.emailVerified || user.uid !== uid) return;
  const ref = doc(db, 'users_private', sanitizeId(uid, 'usr'));
  const snap = await getDoc(ref);
  if (snap.exists()) {
    await updateDoc(ref, stripUndefined({ ...patch, email, updatedAt: serverTimestamp() }));
  } else {
    await setDoc(ref, stripUndefined({ id: sanitizeId(uid, 'usr'), email, ...patch, updatedAt: serverTimestamp() }));
  }
}

export async function saveFavoriteDishIds(uid: string, favoriteDishIds: string[]): Promise<void> {
  const user = auth.currentUser;
  if (!user || !user.emailVerified || user.uid !== uid) return;
  const cleanId = sanitizeId(uid, 'usr');
  const ref = doc(db, 'users', cleanId);
  const snap = await getDoc(ref);
  if (snap.exists()) {
    await updateDoc(ref, { favoriteDishIds: favoriteDishIds.slice(0, 100), updatedAt: serverTimestamp() });
  }
}

export async function saveRbacPolicyToFirestore(
  matrix: Record<RoleId, RoleDefinition>,
  grants: TimeBoundGrant[]
): Promise<void> {
  const admin = await isCurrentUserAdmin();
  if (!admin) return;
  await setDoc(doc(db, 'rbac_policies', TENANT_ID), {
    id: TENANT_ID,
    matrix,
    grants,
    updatedAt: serverTimestamp(),
  });
}

export async function loadRbacPolicyFromFirestore(): Promise<{
  matrix?: Record<RoleId, RoleDefinition>;
  grants?: TimeBoundGrant[];
} | null> {
  const admin = await isCurrentUserAdmin();
  if (!admin) return null;
  try {
    const snap = await getDoc(doc(db, 'rbac_policies', TENANT_ID));
    if (!snap.exists()) return null;
    return normalizeDoc<{ matrix?: Record<RoleId, RoleDefinition>; grants?: TimeBoundGrant[] }>(snap.data());
  } catch {
    return null;
  }
}
