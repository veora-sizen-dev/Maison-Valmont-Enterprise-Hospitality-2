/*
 * Copyright (c) [YEAR] [OWNER_LEGAL_NAME]. All rights reserved.
 * Licensed under the Proprietary Commercial License (SEE LICENSE IN LICENSE).
 */

type LogLevel = 'info' | 'warn' | 'error';

const REDACTED_KEYS = new Set([
  'password',
  'secret',
  'token',
  'idtoken',
  'authorization',
  'cookie',
  'apikey',
  'api_key',
  'stripe_secret_key',
  'clientsecret',
  'client_secret',
  'privatekey',
  'private_key',
]);

function redactValue(value: unknown, depth = 0): unknown {
  if (depth > 4 || value === null || value === undefined) return value;
  if (typeof value === 'string') {
    if (/^(Bearer\s+|AIza|sk_live_|sk_test_|whsec_|re_)/i.test(value)) {
      return '[REDACTED]';
    }
    return value.length > 400 ? `${value.slice(0, 400)}…` : value;
  }
  if (Array.isArray(value)) {
    return value.slice(0, 20).map((item) => redactValue(item, depth + 1));
  }
  if (typeof value === 'object') {
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
      if (REDACTED_KEYS.has(k.toLowerCase())) {
        out[k] = '[REDACTED]';
      } else {
        out[k] = redactValue(v, depth + 1);
      }
    }
    return out;
  }
  return value;
}

export function emitStructuredLog(
  level: LogLevel,
  event: string,
  meta: Record<string, unknown> = {}
): void {
  const payload = {
    timestamp: new Date().toISOString(),
    level,
    event,
    ...(redactValue(meta) as Record<string, unknown>),
  };
  const serialized = JSON.stringify(payload);
  if (level === 'error') {
    console.error(serialized);
  } else if (level === 'warn') {
    console.warn(serialized);
  } else {
    console.info(serialized);
  }
}

export const logInfo = (event: string, meta?: Record<string, unknown>) =>
  emitStructuredLog('info', event, meta);

export const logWarn = (event: string, meta?: Record<string, unknown>) =>
  emitStructuredLog('warn', event, meta);

export const logError = (event: string, meta?: Record<string, unknown>) =>
  emitStructuredLog('error', event, meta);
