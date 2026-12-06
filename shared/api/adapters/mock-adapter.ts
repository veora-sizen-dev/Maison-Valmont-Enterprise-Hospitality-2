/*
 * Copyright (c) [YEAR] [OWNER_LEGAL_NAME]. All rights reserved.
 * Licensed under the Proprietary Commercial License (SEE LICENSE IN LICENSE).
 */
import { INITIAL_MOCK_DATA, MockDatabaseSnapshot } from './mock-data';
import { AdapterHealth, IDataProvider, IRepository, PaginatedResult, QueryParams } from '../dal/repository';
import { AppError } from '../resilience/resilience';

const STORAGE_KEY = 'valmont_mock_db_v3';

function loadDb(): MockDatabaseSnapshot {
  if (typeof window === 'undefined') {
    return structuredClone(INITIAL_MOCK_DATA);
  }
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(INITIAL_MOCK_DATA));
      return structuredClone(INITIAL_MOCK_DATA);
    }
    return { ...structuredClone(INITIAL_MOCK_DATA), ...JSON.parse(raw) };
  } catch {
    return structuredClone(INITIAL_MOCK_DATA);
  }
}

function saveDb(db: MockDatabaseSnapshot) {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(db));
  } catch {
    // Ignore storage quota issues
  }
}

class MockRepository<T extends { id: string; branchId?: string }> implements IRepository<T> {
  constructor(private readonly collectionKey: keyof MockDatabaseSnapshot) {}

  async list(params?: QueryParams): Promise<PaginatedResult<T>> {
    const db = loadDb();
    let rows = (db[this.collectionKey] as unknown as T[]) || [];

    if (params?.branchId) {
      rows = rows.filter((item) => !item.branchId || item.branchId === params.branchId);
    }

    if (params?.search) {
      const q = params.search.toLowerCase();
      rows = rows.filter((item) => JSON.stringify(item).toLowerCase().includes(q));
    }

    if (params?.filter) {
      for (const [k, v] of Object.entries(params.filter)) {
        rows = rows.filter((item) => (item as Record<string, unknown>)[k] === v);
      }
    }

    const total = rows.length;
    const offset = params?.offset ?? 0;
    const limit = params?.limit ?? 100;
    const sliced = rows.slice(offset, offset + limit);
    const nextCursor = offset + limit < total ? String(offset + limit) : null;

    return { items: sliced, total, nextCursor };
  }

  async getById(id: string): Promise<T | null> {
    const db = loadDb();
    const rows = (db[this.collectionKey] as unknown as T[]) || [];
    return rows.find((r) => r.id === id) ?? null;
  }

  async create(input: Omit<T, 'id'> & { id?: string }): Promise<T> {
    const db = loadDb();
    const rows = (db[this.collectionKey] as unknown as T[]) || [];
    const created = {
      ...input,
      id: input.id || `${String(this.collectionKey).slice(0, 3)}-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    } as T;
    const nextRows = [created, ...rows];
    (db[this.collectionKey] as unknown as T[]) = nextRows;
    saveDb(db);
    return created;
  }

  async update(id: string, patch: Partial<T>): Promise<T> {
    const db = loadDb();
    const rows = (db[this.collectionKey] as unknown as T[]) || [];
    const index = rows.findIndex((r) => r.id === id);
    if (index === -1) {
      throw new AppError({
        message: `Record ${id} not found in ${String(this.collectionKey)}`,
        category: 'NOT_FOUND',
        statusCode: 404,
      });
    }
    const updated = { ...rows[index], ...patch };
    rows[index] = updated;
    (db[this.collectionKey] as unknown as T[]) = rows;
    saveDb(db);
    return updated;
  }

  async delete(id: string): Promise<void> {
    const db = loadDb();
    const rows = (db[this.collectionKey] as unknown as T[]) || [];
    (db[this.collectionKey] as unknown as T[]) = rows.filter((r) => r.id !== id);
    saveDb(db);
  }
}

export class MockDataProvider implements IDataProvider {
  readonly id = 'mock' as const;
  readonly label = 'Offline Mock Provider (Seeded)';
  readonly transport = 'LocalStorage + Memory Cache';

  menu = new MockRepository<MockDatabaseSnapshot['menu'][number]>('menu');
  orders = new MockRepository<MockDatabaseSnapshot['orders'][number]>('orders');
  reservations = new MockRepository<MockDatabaseSnapshot['reservations'][number]>('reservations');
  tables = new MockRepository<MockDatabaseSnapshot['tables'][number]>('tables');
  rooms = new MockRepository<MockDatabaseSnapshot['rooms'][number]>('rooms');
  bookings = new MockRepository<MockDatabaseSnapshot['bookings'][number]>('bookings');
  offers = new MockRepository<MockDatabaseSnapshot['offers'][number]>('offers');
  reviews = new MockRepository<MockDatabaseSnapshot['reviews'][number]>('reviews');
  users = new MockRepository<MockDatabaseSnapshot['users'][number]>('users');
  content = new MockRepository<MockDatabaseSnapshot['content'][number]>('content');
  media = new MockRepository<MockDatabaseSnapshot['media'][number]>('media');
  settings = new MockRepository<MockDatabaseSnapshot['settings'][number]>('settings');
  staff = new MockRepository<MockDatabaseSnapshot['staff'][number]>('staff');
  inventory = new MockRepository<MockDatabaseSnapshot['inventory'][number]>('inventory');
  payments = new MockRepository<MockDatabaseSnapshot['payments'][number]>('payments');
  auditLogs = new MockRepository<MockDatabaseSnapshot['auditLogs'][number]>('auditLogs');

  async healthCheck(): Promise<AdapterHealth> {
    return {
      adapterId: 'mock',
      status: 'healthy',
      latencyMs: 2,
      apiVersion: '2.0.0-offline',
      circuitState: 'CLOSED',
      lastCheckedAt: new Date().toISOString(),
    };
  }
}

export function resetMockDatabase() {
  if (typeof window !== 'undefined') {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(INITIAL_MOCK_DATA));
  }
}
