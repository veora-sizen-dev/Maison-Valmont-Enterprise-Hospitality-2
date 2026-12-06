'use client';
/*
 * Copyright (c) [YEAR] [OWNER_LEGAL_NAME]. All rights reserved.
 * Licensed under the Proprietary Commercial License (SEE LICENSE IN LICENSE).
 */

import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import {
  DEFAULT_FEATURE_FLAGS,
  FeatureFlags,
  getValidatedEnv,
} from '../../config/env';
import {
  BranchInfo,
  PlatformMode,
  TENANTS,
  getBranchById,
} from '../../config/tenants';
import {
  AdapterHealth,
  AdapterId,
  IDataProvider,
  PaginatedResult,
  QueryParams,
} from './repository';
import { DEFAULT_FIELD_MAPPINGS, FieldMappingTable } from './field-mapper';
import { createDataProvider } from '../adapters/external-adapters';
import { OfflineMutationQueue, QueuedMutation } from '../resilience/resilience';
import type { TenantSettings } from '../contracts/schemas';
import { useTheme } from '../../theme/ThemeProvider';
import type { DesignTokens } from '../../theme/tokens';
import { generateRecordId } from '../../lib/hospitality-math';
import type { NotificationItem } from '../../lib/notifications';
export type { NotificationItem } from '../../lib/notifications';

export type DomainRepoKey = keyof Omit<IDataProvider, 'id' | 'label' | 'transport' | 'healthCheck'>;

const CATALOG_DOMAINS = new Set<DomainRepoKey>([
  'menu',
  'rooms',
  'offers',
  'content',
  'media',
  'settings',
  'tables',
]);

const CATALOG_STALE_MS = 5 * 60 * 1000;
const DYNAMIC_STALE_MS = 30 * 1000;

export function getDomainStaleTimeMs(repoKey: DomainRepoKey): number {
  return CATALOG_DOMAINS.has(repoKey) ? CATALOG_STALE_MS : DYNAMIC_STALE_MS;
}

interface CacheEntry {
  items: unknown[];
  total: number;
  fetchedAt: number;
}

export interface ToastItem {
  id: string;
  title: string;
  description?: string;
  tone: 'info' | 'success' | 'warning' | 'error';
  createdAt: string;
}

interface PlatformDataContextValue {
  environment: 'development' | 'staging' | 'production';
  setEnvironment: (env: 'development' | 'staging' | 'production') => void;
  platformMode: PlatformMode;
  setPlatformMode: (mode: PlatformMode) => void;
  tenantId: string;
  branchId: string;
  setBranchId: (id: string) => void;
  activeBranch: BranchInfo;
  allBranches: BranchInfo[];
  adapterId: AdapterId;
  setAdapterId: (id: AdapterId) => void;
  provider: IDataProvider;
  health: AdapterHealth | null;
  refreshHealth: () => Promise<void>;
  fieldMappings: FieldMappingTable;
  updateFieldMapping: (domain: string, domainKey: string, externalKey: string) => void;
  featureFlags: FeatureFlags;
  toggleFeatureFlag: (flag: keyof FeatureFlags) => void;
  cacheVersion: number;
  domainVersions: Partial<Record<DomainRepoKey, number>>;
  invalidateAll: () => void;
  invalidateDomains: (...domains: DomainRepoKey[]) => void;
  fetchDomainQuery: <T extends { id: string }>(
    repoKey: DomainRepoKey,
    params?: QueryParams,
    options?: { force?: boolean; staleTimeMs?: number }
  ) => Promise<{ items: T[]; total: number }>;
  peekDomainCache: <T extends { id: string }>(
    repoKey: DomainRepoKey,
    params?: QueryParams,
    staleTimeMs?: number
  ) => { items: T[]; total: number; fresh: boolean } | null;
  seedDomainCache: <T extends { id: string }>(
    repoKey: DomainRepoKey,
    items: T[],
    params?: QueryParams
  ) => void;
  offlineQueue: QueuedMutation[];
  enqueueOffline: (m: Omit<QueuedMutation, 'id' | 'enqueuedAt' | 'retries'>) => void;
  flushOfflineQueue: () => Promise<{ synced: number; failed: number }>;
  toasts: ToastItem[];
  pushToast: (toast: Omit<ToastItem, 'id' | 'createdAt'>) => void;
  dismissToast: (id: string) => void;
  notifications: NotificationItem[];
  setDomainNotifications: (items: NotificationItem[]) => void;
  readNotificationIds: ReadonlySet<string>;
  markNotificationRead: (id: string) => void;
  markAllNotificationsRead: () => void;
  isOnline: boolean;
}

const PlatformDataContext = createContext<PlatformDataContextValue | null>(null);

function makeCacheKey(adapterId: AdapterId, repoKey: DomainRepoKey, params?: QueryParams): string {
  const serialized = JSON.stringify(params ?? {});
  return `${adapterId}:${repoKey}:${serialized}`;
}

export function PlatformDataProvider({ children }: { children: React.ReactNode }) {
  const { updateTokens } = useTheme();
  const env = useMemo(() => getValidatedEnv(), []);
  const [environment, setEnvironment] = useState<'development' | 'staging' | 'production'>(env.APP_ENV);
  const [platformMode, setPlatformMode] = useState<PlatformMode>(env.PLATFORM_MODE);
  const [branchId, setBranchId] = useState<string>(env.DEFAULT_BRANCH);
  const [adapterId, setAdapterId] = useState<AdapterId>(env.DATA_ADAPTER);
  const [fieldMappings, setFieldMappings] = useState<FieldMappingTable>(DEFAULT_FIELD_MAPPINGS);
  const [featureFlags, setFeatureFlags] = useState<FeatureFlags>(DEFAULT_FEATURE_FLAGS);
  const [cacheVersion, setCacheVersion] = useState(1);
  const [domainVersions, setDomainVersions] = useState<Partial<Record<DomainRepoKey, number>>>({});
  const [health, setHealth] = useState<AdapterHealth | null>(null);
  const [isOnline, setIsOnline] = useState(true);
  const queueRef = useRef<OfflineMutationQueue | null>(null);
  const queryCacheRef = useRef<Map<string, CacheEntry>>(new Map());
  const inFlightRef = useRef<Map<string, Promise<{ items: unknown[]; total: number }>>>(new Map());
  const [offlineQueue, setOfflineQueue] = useState<QueuedMutation[]>([]);
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [readIdsList, setReadIdsList] = useState<string[]>([]);

  useEffect(() => {
    queueRef.current = new OfflineMutationQueue();
    const list = queueRef.current.list();
    queueMicrotask(() => {
      setOfflineQueue(list);
      if (typeof window !== 'undefined') {
        setIsOnline(navigator.onLine);
        try {
          const raw = localStorage.getItem('valmont_read_notifs');
          if (raw) {
            const parsed = JSON.parse(raw) as unknown;
            if (Array.isArray(parsed)) {
              setReadIdsList(parsed.filter((v): v is string => typeof v === 'string').slice(-100));
            }
          }
        } catch {
          // Ignore malformed storage
        }
      }
    });
    if (typeof window !== 'undefined') {
      const on = () => setIsOnline(true);
      const off = () => setIsOnline(false);
      window.addEventListener('online', on);
      window.addEventListener('offline', off);
      return () => {
        window.removeEventListener('online', on);
        window.removeEventListener('offline', off);
      };
    }
  }, []);

  const provider = useMemo(
    () => createDataProvider(adapterId, fieldMappings),
    [adapterId, fieldMappings]
  );

  useEffect(() => {
    queryCacheRef.current.clear();
    inFlightRef.current.clear();
  }, [provider]);

  const refreshHealth = useCallback(async () => {
    const h = await provider.healthCheck();
    setHealth(h);
  }, [provider]);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    let cancelled = false;
    const run = () => {
      if (!cancelled) void refreshHealth();
    };
    const idleApi = window as Window & {
      requestIdleCallback?: (cb: () => void, opts?: { timeout: number }) => number;
      cancelIdleCallback?: (id: number) => void;
    };
    if (typeof idleApi.requestIdleCallback === 'function') {
      const id = idleApi.requestIdleCallback(run, { timeout: 2000 });
      return () => {
        cancelled = true;
        idleApi.cancelIdleCallback?.(id);
      };
    }
    const timer = window.setTimeout(run, 1200);
    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [refreshHealth]);

  const peekDomainCache = useCallback(
    <T extends { id: string }>(
      repoKey: DomainRepoKey,
      params?: QueryParams,
      staleTimeMs = getDomainStaleTimeMs(repoKey)
    ): { items: T[]; total: number; fresh: boolean } | null => {
      const key = makeCacheKey(adapterId, repoKey, params);
      const entry = queryCacheRef.current.get(key);
      if (!entry) return null;
      return {
        items: entry.items as T[],
        total: entry.total,
        fresh: Date.now() - entry.fetchedAt < staleTimeMs,
      };
    },
    [adapterId]
  );

  const seedDomainCache = useCallback(
    <T extends { id: string }>(repoKey: DomainRepoKey, items: T[], params?: QueryParams) => {
      const key = makeCacheKey(adapterId, repoKey, params);
      if (!queryCacheRef.current.has(key)) {
        queryCacheRef.current.set(key, {
          items,
          total: items.length,
          fetchedAt: Date.now(),
        });
      }
    },
    [adapterId]
  );

  const fetchDomainQuery = useCallback(
    async <T extends { id: string }>(
      repoKey: DomainRepoKey,
      params?: QueryParams,
      options?: { force?: boolean; staleTimeMs?: number }
    ): Promise<{ items: T[]; total: number }> => {
      const key = makeCacheKey(adapterId, repoKey, params);
      const staleTime = options?.staleTimeMs ?? getDomainStaleTimeMs(repoKey);

      if (!options?.force) {
        const cached = queryCacheRef.current.get(key);
        if (cached && Date.now() - cached.fetchedAt < staleTime) {
          return { items: cached.items as T[], total: cached.total };
        }
      }

      const existingFlight = inFlightRef.current.get(key);
      if (existingFlight) {
        const result = await existingFlight;
        return { items: result.items as T[], total: result.total };
      }

      const repo = provider[repoKey] as unknown as {
        list: (p?: QueryParams) => Promise<PaginatedResult<T>>;
      };

      const requestPromise = repo
        .list(params)
        .then((res) => {
          const normalized = { items: res.items, total: res.total };
          queryCacheRef.current.set(key, {
            items: res.items,
            total: res.total,
            fetchedAt: Date.now(),
          });
          return normalized;
        })
        .finally(() => {
          inFlightRef.current.delete(key);
        });

      inFlightRef.current.set(key, requestPromise);
      const settled = await requestPromise;
      return { items: settled.items as T[], total: settled.total };
    },
    [adapterId, provider]
  );

  useEffect(() => {
    let active = true;
    fetchDomainQuery<TenantSettings & { id: string }>('settings')
      .then((res) => {
        if (!active) return;
        const setting =
          res.items.find((s) => s.id === env.DEFAULT_TENANT) || res.items[0];
        if (!setting) return;
        const extended = setting as TenantSettings & {
          id: string;
          featureFlags?: Partial<FeatureFlags>;
          themeTokens?: Partial<DesignTokens>;
        };
        if (extended.platformMode) setPlatformMode(extended.platformMode);
        if (extended.featureFlags) {
          setFeatureFlags((prev) => ({ ...prev, ...extended.featureFlags }));
        }
        if (extended.themeTokens) {
          updateTokens(extended.themeTokens);
        }
      })
      .catch(() => {
        // Initial settings read skipped when unavailable
      });
    return () => {
      active = false;
    };
  }, [fetchDomainQuery, env.DEFAULT_TENANT, updateTokens]);

  const activeBranch = useMemo(() => getBranchById(branchId), [branchId]);
  const allBranches = useMemo(() => TENANTS.flatMap((t) => t.branches), []);

  const invalidateAll = useCallback(() => {
    queryCacheRef.current.clear();
    setCacheVersion((v) => v + 1);
  }, []);

  const invalidateDomains = useCallback((...domains: DomainRepoKey[]) => {
    if (domains.length === 0) return;
    const domainSet = new Set(domains);
    for (const key of Array.from(queryCacheRef.current.keys())) {
      const parts = key.split(':');
      const repoKey = parts[1] as DomainRepoKey | undefined;
      if (repoKey && domainSet.has(repoKey)) {
        queryCacheRef.current.delete(key);
      }
    }
    setDomainVersions((prev) => {
      const next = { ...prev };
      for (const domain of domains) {
        next[domain] = (next[domain] ?? 0) + 1;
      }
      return next;
    });
  }, []);

  const pushToast = useCallback((toast: Omit<ToastItem, 'id' | 'createdAt'>) => {
    const id = generateRecordId('TOAST');
    const next: ToastItem = { ...toast, id, createdAt: new Date().toISOString() };
    setToasts((prev) => [next, ...prev].slice(0, 4));
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 4500);
  }, []);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const updateFieldMapping = useCallback(
    (domain: string, domainKey: string, externalKey: string) => {
      setFieldMappings((prev) => ({
        ...prev,
        [domain]: {
          ...(prev[domain] || {}),
          [domainKey]: externalKey,
        },
      }));
      invalidateAll();
    },
    [invalidateAll]
  );

  const toggleFeatureFlag = useCallback((flag: keyof FeatureFlags) => {
    setFeatureFlags((prev) => ({ ...prev, [flag]: !prev[flag] }));
  }, []);

  const enqueueOffline = useCallback((m: Omit<QueuedMutation, 'id' | 'enqueuedAt' | 'retries'>) => {
    if (!queueRef.current) return;
    queueRef.current.enqueue(m);
    setOfflineQueue(queueRef.current.list());
  }, []);

  const flushOfflineQueue = useCallback(async () => {
    if (!queueRef.current) return { synced: 0, failed: 0 };
    const touchedDomains = new Set<DomainRepoKey>();
    const result = await queueRef.current.flush(async (mutation) => {
      const repoMap = provider as unknown as Record<
        string,
        {
          create?: (input: Record<string, unknown>) => Promise<unknown>;
          update?: (id: string, patch: Record<string, unknown>) => Promise<unknown>;
          delete?: (id: string) => Promise<void>;
        }
      >;
      const repo = repoMap[mutation.domain];
      if (!repo) {
        throw new Error(`Unknown repository domain: ${mutation.domain}`);
      }
      touchedDomains.add(mutation.domain as DomainRepoKey);
      if (mutation.action === 'create' && repo.create) {
        const payloadObj =
          typeof mutation.payload === 'object' && mutation.payload !== null
            ? (mutation.payload as Record<string, unknown>)
            : {};
        await repo.create({ ...payloadObj, idempotencyKey: mutation.idempotencyKey });
      } else if (mutation.action === 'update' && repo.update) {
        const payloadObj =
          typeof mutation.payload === 'object' && mutation.payload !== null
            ? (mutation.payload as Record<string, unknown>)
            : {};
        const targetId = String(payloadObj.id || '');
        if (!targetId) throw new Error('Missing record ID for queued update');
        await repo.update(targetId, payloadObj);
      } else if (mutation.action === 'delete' && repo.delete) {
        const payloadObj =
          typeof mutation.payload === 'object' && mutation.payload !== null
            ? (mutation.payload as Record<string, unknown>)
            : {};
        const targetId = String(payloadObj.id || '');
        if (!targetId) throw new Error('Missing record ID for queued delete');
        await repo.delete(targetId);
      }
    });
    setOfflineQueue(queueRef.current.list());
    if (touchedDomains.size > 0) {
      invalidateDomains(...Array.from(touchedDomains));
    }
    return result;
  }, [invalidateDomains, provider]);

  const readNotificationIds = useMemo(() => new Set(readIdsList), [readIdsList]);

  const setDomainNotifications = useCallback((items: NotificationItem[]) => {
    setNotifications(items);
  }, []);

  const markNotificationRead = useCallback((id: string) => {
    setReadIdsList((prev) => {
      if (prev.includes(id)) return prev;
      const next = [...prev.slice(-99), id];
      try {
        localStorage.setItem('valmont_read_notifs', JSON.stringify(next));
      } catch {}
      return next;
    });
    setNotifications((prev) => prev.map((n) => (n.id === id ? { ...n, read: true } : n)));
  }, []);

  const markAllNotificationsRead = useCallback(() => {
    setNotifications((prev) => {
      const ids = prev.map((n) => n.id);
      setReadIdsList((existing) => {
        const next = Array.from(new Set([...existing, ...ids])).slice(-100);
        try {
          localStorage.setItem('valmont_read_notifs', JSON.stringify(next));
        } catch {}
        return next;
      });
      return prev.map((n) => ({ ...n, read: true }));
    });
  }, []);

  return (
    <PlatformDataContext.Provider
      value={{
        environment,
        setEnvironment,
        platformMode,
        setPlatformMode,
        tenantId: env.DEFAULT_TENANT,
        branchId,
        setBranchId,
        activeBranch,
        allBranches,
        adapterId,
        setAdapterId,
        provider,
        health,
        refreshHealth,
        fieldMappings,
        updateFieldMapping,
        featureFlags,
        toggleFeatureFlag,
        cacheVersion,
        domainVersions,
        invalidateAll,
        invalidateDomains,
        fetchDomainQuery,
        peekDomainCache,
        seedDomainCache,
        offlineQueue,
        enqueueOffline,
        flushOfflineQueue,
        toasts,
        pushToast,
        dismissToast,
        notifications,
        setDomainNotifications,
        readNotificationIds,
        markNotificationRead,
        markAllNotificationsRead,
        isOnline,
      }}
    >
      {children}
    </PlatformDataContext.Provider>
  );
}

export function usePlatformData() {
  const ctx = useContext(PlatformDataContext);
  if (!ctx) throw new Error('usePlatformData must be used inside PlatformDataProvider');
  return ctx;
}

export function useDomainQuery<T extends { id: string }>(
  repoKey: DomainRepoKey,
  params?: QueryParams,
  options?: { initialData?: T[]; staleTimeMs?: number; enabled?: boolean }
) {
  const {
    adapterId,
    cacheVersion,
    domainVersions,
    fetchDomainQuery,
    peekDomainCache,
    seedDomainCache,
  } = usePlatformData();

  const initialData = options?.initialData;
  const staleTimeMs = options?.staleTimeMs;
  const enabled = options?.enabled;

  const serializedParams = JSON.stringify(params ?? {});
  const stableParams = useMemo(
    () => (serializedParams ? (JSON.parse(serializedParams) as QueryParams) : undefined),
    [serializedParams]
  );

  const hasInitialData = Boolean(
    initialData && initialData.length > 0 && adapterId === 'firebase'
  );

  const cachedNow = peekDomainCache<T>(repoKey, stableParams, staleTimeMs);
  const [data, setData] = useState<T[]>(() => {
    if (cachedNow) return cachedNow.items;
    if (hasInitialData && initialData) return initialData;
    return [];
  });
  const [total, setTotal] = useState<number>(() => {
    if (cachedNow) return cachedNow.total;
    if (hasInitialData && initialData) return initialData.length;
    return 0;
  });
  const [loading, setLoading] = useState<boolean>(() => {
    if (enabled === false) return false;
    if (cachedNow?.fresh) return false;
    if (hasInitialData) return false;
    return true;
  });
  const [error, setError] = useState<string | null>(null);

  const domainVersion = domainVersions[repoKey] ?? 0;

  const refetch = useCallback(
    async (forceOrEvent: boolean | unknown = true) => {
      const force = typeof forceOrEvent === 'boolean' ? forceOrEvent : true;
      setLoading((prev) => (data.length === 0 ? true : prev));
      setError(null);
      try {
        const result = await fetchDomainQuery<T>(repoKey, stableParams, {
          force,
          staleTimeMs,
        });
        setData(result.items);
        setTotal(result.total);
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Failed to load data');
      } finally {
        setLoading(false);
      }
    },
    [data.length, fetchDomainQuery, repoKey, stableParams, staleTimeMs]
  );

  useEffect(() => {
    if (enabled === false) return;
    let active = true;

    if (hasInitialData && initialData) {
      seedDomainCache<T>(repoKey, initialData, stableParams);
    }

    const forceFetch = domainVersion > 0 || cacheVersion > 1;
    const hit = !forceFetch
      ? peekDomainCache<T>(repoKey, stableParams, staleTimeMs)
      : null;

    if (hit && hit.fresh) {
      queueMicrotask(() => {
        if (!active) return;
        setData(hit.items);
        setTotal(hit.total);
        setLoading(false);
      });
      return () => {
        active = false;
      };
    }

    queueMicrotask(() => {
      if (!active) return;
      setError(null);
      void fetchDomainQuery<T>(repoKey, stableParams, {
        force: forceFetch,
        staleTimeMs,
      })
        .then((result) => {
          if (!active) return;
          setData(result.items);
          setTotal(result.total);
        })
        .catch((err) => {
          if (!active) return;
          setError(err instanceof Error ? err.message : 'Failed to load data');
        })
        .finally(() => {
          if (active) setLoading(false);
        });
    });

    return () => {
      active = false;
    };
  }, [
    cacheVersion,
    domainVersion,
    enabled,
    fetchDomainQuery,
    hasInitialData,
    initialData,
    peekDomainCache,
    repoKey,
    seedDomainCache,
    stableParams,
    staleTimeMs,
  ]);

  return { data, total, loading, error, refetch };
}
