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

export interface ToastItem {
  id: string;
  title: string;
  description?: string;
  tone: 'info' | 'success' | 'warning' | 'error';
  createdAt: string;
}

export interface NotificationItem {
  id: string;
  title: string;
  message: string;
  category: 'order' | 'booking' | 'system' | 'loyalty';
  read: boolean;
  timestamp: string;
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
  invalidateAll: () => void;
  offlineQueue: QueuedMutation[];
  enqueueOffline: (m: Omit<QueuedMutation, 'id' | 'enqueuedAt' | 'retries'>) => void;
  flushOfflineQueue: () => Promise<{ synced: number; failed: number }>;
  toasts: ToastItem[];
  pushToast: (toast: Omit<ToastItem, 'id' | 'createdAt'>) => void;
  dismissToast: (id: string) => void;
  notifications: NotificationItem[];
  markNotificationRead: (id: string) => void;
  markAllNotificationsRead: () => void;
  isOnline: boolean;
}

const PlatformDataContext = createContext<PlatformDataContextValue | null>(null);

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
  const [health, setHealth] = useState<AdapterHealth | null>(null);
  const [isOnline, setIsOnline] = useState(true);
  const queueRef = useRef<OfflineMutationQueue | null>(null);
  const [offlineQueue, setOfflineQueue] = useState<QueuedMutation[]>([]);
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);

  useEffect(() => {
    queueRef.current = new OfflineMutationQueue();
    const list = queueRef.current.list();
    queueMicrotask(() => {
      setOfflineQueue(list);
      if (typeof window !== 'undefined') {
        setIsOnline(navigator.onLine);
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

  const refreshHealth = useCallback(async () => {
    const h = await provider.healthCheck();
    setHealth(h);
  }, [provider]);

  useEffect(() => {
    queueMicrotask(() => {
      void refreshHealth();
    });
  }, [refreshHealth]);

  useEffect(() => {
    let active = true;
    provider.settings
      .getById(env.DEFAULT_TENANT)
      .then((setting) => {
        if (!active || !setting) return;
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
  }, [provider, env.DEFAULT_TENANT, updateTokens]);

  const activeBranch = useMemo(() => getBranchById(branchId), [branchId]);
  const allBranches = useMemo(() => TENANTS.flatMap((t) => t.branches), []);

  const invalidateAll = useCallback(() => {
    setCacheVersion((v) => v + 1);
  }, []);

  const pushToast = useCallback((toast: Omit<ToastItem, 'id' | 'createdAt'>) => {
    const id = `toast_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
    const next: ToastItem = { ...toast, id, createdAt: new Date().toISOString() };
    setToasts((prev) => [next, ...prev].slice(0, 4));
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 4500);
  }, []);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const updateFieldMapping = useCallback((domain: string, domainKey: string, externalKey: string) => {
    setFieldMappings((prev) => ({
      ...prev,
      [domain]: {
        ...(prev[domain] || {}),
        [domainKey]: externalKey,
      },
    }));
    invalidateAll();
  }, [invalidateAll]);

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
    invalidateAll();
    return result;
  }, [invalidateAll, provider]);

  const markNotificationRead = useCallback((id: string) => {
    setNotifications((prev) => prev.map((n) => (n.id === id ? { ...n, read: true } : n)));
  }, []);

  const markAllNotificationsRead = useCallback(() => {
    setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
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
        invalidateAll,
        offlineQueue,
        enqueueOffline,
        flushOfflineQueue,
        toasts,
        pushToast,
        dismissToast,
        notifications,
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
  repoKey: keyof Omit<IDataProvider, 'id' | 'label' | 'transport' | 'healthCheck'>,
  params?: QueryParams
) {
  const { provider, cacheVersion } = usePlatformData();
  const [data, setData] = useState<T[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const serializedParams = JSON.stringify(params ?? {});

  const refetch = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const repo = provider[repoKey] as unknown as {
        list: (p?: QueryParams) => Promise<PaginatedResult<T>>;
      };
      const parsed = serializedParams ? (JSON.parse(serializedParams) as QueryParams) : undefined;
      const result = await repo.list(parsed);
      setData(result.items);
      setTotal(result.total);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load data');
    } finally {
      setLoading(false);
    }
  }, [provider, repoKey, serializedParams]);

  useEffect(() => {
    queueMicrotask(() => {
      void refetch();
    });
  }, [refetch, cacheVersion]);

  return { data, total, loading, error, refetch };
}
