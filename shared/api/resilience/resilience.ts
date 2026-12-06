/*
 * Copyright (c) [YEAR] [OWNER_LEGAL_NAME]. All rights reserved.
 * Licensed under the Proprietary Commercial License (SEE LICENSE IN LICENSE).
 */
export type ErrorCategory =
  | 'NETWORK'
  | 'TIMEOUT'
  | 'VALIDATION'
  | 'AUTH'
  | 'PERMISSION'
  | 'CONFLICT'
  | 'RATE_LIMIT'
  | 'CIRCUIT_OPEN'
  | 'NOT_FOUND'
  | 'UNKNOWN';

export class AppError extends Error {
  readonly category: ErrorCategory;
  readonly statusCode: number;
  readonly retryable: boolean;
  readonly correlationId: string;
  readonly details?: unknown;

  constructor(params: {
    message: string;
    category: ErrorCategory;
    statusCode?: number;
    retryable?: boolean;
    details?: unknown;
  }) {
    super(params.message);
    this.name = 'AppError';
    this.category = params.category;
    this.statusCode = params.statusCode ?? 500;
    this.retryable = params.retryable ?? false;
    this.correlationId = `cor_${Math.random().toString(36).slice(2, 10)}`;
    this.details = params.details;
  }
}

export type CircuitState = 'CLOSED' | 'OPEN' | 'HALF_OPEN';

export class CircuitBreaker {
  private state: CircuitState = 'CLOSED';
  private failureCount = 0;
  private lastFailureAt = 0;

  constructor(
    private readonly failureThreshold = 5,
    private readonly resetTimeoutMs = 15_000
  ) {}

  getState(): CircuitState {
    if (this.state === 'OPEN' && Date.now() - this.lastFailureAt >= this.resetTimeoutMs) {
      this.state = 'HALF_OPEN';
    }
    return this.state;
  }

  async execute<T>(fn: () => Promise<T>): Promise<T> {
    const current = this.getState();
    if (current === 'OPEN') {
      throw new AppError({
        message: 'Backend circuit breaker is OPEN due to repeated upstream failures.',
        category: 'CIRCUIT_OPEN',
        statusCode: 503,
        retryable: true,
      });
    }

    try {
      const result = await fn();
      this.onSuccess();
      return result;
    } catch (err) {
      this.onFailure();
      throw err;
    }
  }

  private onSuccess() {
    this.failureCount = 0;
    this.state = 'CLOSED';
  }

  private onFailure() {
    this.failureCount += 1;
    this.lastFailureAt = Date.now();
    if (this.failureCount >= this.failureThreshold) {
      this.state = 'OPEN';
    }
  }

  reset() {
    this.failureCount = 0;
    this.state = 'CLOSED';
  }
}

export interface RetryOptions {
  maxRetries?: number;
  baseDelayMs?: number;
  timeoutMs?: number;
}

export async function withResilience<T>(
  operation: (signal: AbortSignal) => Promise<T>,
  options: RetryOptions = {}
): Promise<T> {
  const maxRetries = options.maxRetries ?? 2;
  const baseDelayMs = options.baseDelayMs ?? 120;
  const timeoutMs = options.timeoutMs ?? 8000;

  let lastError: unknown;
  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);
    try {
      const res = await operation(controller.signal);
      clearTimeout(timer);
      return res;
    } catch (err) {
      clearTimeout(timer);
      lastError = err;
      const isAbort = err instanceof Error && err.name === 'AbortError';
      const isRetryable = err instanceof AppError ? err.retryable : isAbort;
      if (attempt < maxRetries && isRetryable) {
        const jitter = Math.floor(Math.random() * 40);
        const delay = baseDelayMs * Math.pow(2, attempt) + jitter;
        await new Promise((r) => setTimeout(r, delay));
        continue;
      }
      break;
    }
  }

  if (lastError instanceof AppError) throw lastError;
  if (lastError instanceof Error && lastError.name === 'AbortError') {
    throw new AppError({
      message: 'Upstream request timed out.',
      category: 'TIMEOUT',
      statusCode: 504,
      retryable: true,
    });
  }
  throw new AppError({
    message: lastError instanceof Error ? lastError.message : 'Unexpected network error',
    category: 'UNKNOWN',
    statusCode: 500,
    retryable: false,
  });
}

// In-flight request deduplication
const inFlightRequests = new Map<string, Promise<unknown>>();

export function deduplicateRequest<T>(key: string, fn: () => Promise<T>): Promise<T> {
  const existing = inFlightRequests.get(key);
  if (existing) {
    return existing as Promise<T>;
  }
  const promise = fn().finally(() => {
    inFlightRequests.delete(key);
  });
  inFlightRequests.set(key, promise);
  return promise;
}

export function generateIdempotencyKey(prefix = 'idem'): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `${prefix}_${crypto.randomUUID()}`;
  }
  return `${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`;
}

export interface QueuedMutation {
  id: string;
  domain: string;
  action: 'create' | 'update' | 'delete';
  payload: unknown;
  idempotencyKey: string;
  enqueuedAt: string;
  retries: number;
}

const OFFLINE_QUEUE_KEY = 'valmont_offline_mutation_queue';

export class OfflineMutationQueue {
  private queue: QueuedMutation[] = [];

  constructor() {
    if (typeof window !== 'undefined') {
      try {
        const raw = localStorage.getItem(OFFLINE_QUEUE_KEY);
        if (raw) this.queue = JSON.parse(raw);
      } catch {
        this.queue = [];
      }
    }
  }

  enqueue(item: Omit<QueuedMutation, 'id' | 'enqueuedAt' | 'retries'>): QueuedMutation {
    const entry: QueuedMutation = {
      ...item,
      id: `q_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
      enqueuedAt: new Date().toISOString(),
      retries: 0,
    };
    this.queue.push(entry);
    this.persist();
    return entry;
  }

  list(): QueuedMutation[] {
    return [...this.queue];
  }

  clear() {
    this.queue = [];
    this.persist();
  }

  async flush(executor: (m: QueuedMutation) => Promise<void>): Promise<{ synced: number; failed: number }> {
    let synced = 0;
    let failed = 0;
    const remaining: QueuedMutation[] = [];

    for (const item of this.queue) {
      try {
        await executor(item);
        synced += 1;
      } catch {
        item.retries += 1;
        failed += 1;
        remaining.push(item);
      }
    }

    this.queue = remaining;
    this.persist();
    return { synced, failed };
  }

  private persist() {
    if (typeof window !== 'undefined') {
      try {
        localStorage.setItem(OFFLINE_QUEUE_KEY, JSON.stringify(this.queue));
      } catch {
        // Ignore storage quota issues
      }
    }
  }
}

export const etagStore = new Map<string, { etag: string; payload: unknown }>();
