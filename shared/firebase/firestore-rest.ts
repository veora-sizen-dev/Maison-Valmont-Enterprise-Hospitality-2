/*
 * Copyright (c) [YEAR] [OWNER_LEGAL_NAME]. All rights reserved.
 * Licensed under the Proprietary Commercial License (SEE LICENSE IN LICENSE).
 */
import firebaseConfig from '../../firebase-applet-config.json';

const isPlaceholderFirebaseVal = (v?: string) => {
  const trimmed = v?.trim() || '';
  return (
    !trimmed ||
    trimmed === 'your-firebase-project-id' ||
    trimmed === 'remixed-project-id' ||
    trimmed === 'your-firebase-web-api-key'
  );
};

const pickFirebaseEnvOrConfig = (...candidates: Array<string | undefined>): string => {
  for (const c of candidates) {
    if (!isPlaceholderFirebaseVal(c)) return c!.trim();
  }
  return '';
};

const PROJECT_ID = pickFirebaseEnvOrConfig(
  process.env.FIREBASE_PROJECT_ID,
  process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID,
  firebaseConfig.projectId
);

const envRestDbId =
  process.env.FIRESTORE_DATABASE_ID?.trim() ||
  process.env.NEXT_PUBLIC_FIRESTORE_DATABASE_ID?.trim() ||
  '';
const cfgRestDbId = firebaseConfig.firestoreDatabaseId?.trim() || '';

const DATABASE_ID =
  (envRestDbId && envRestDbId !== '(default)' ? envRestDbId : '') ||
  (cfgRestDbId && cfgRestDbId !== '(default)' ? cfgRestDbId : '') ||
  envRestDbId ||
  cfgRestDbId ||
  '(default)';

const API_KEY = pickFirebaseEnvOrConfig(
  process.env.FIREBASE_API_KEY,
  process.env.NEXT_PUBLIC_FIREBASE_API_KEY,
  firebaseConfig.apiKey
);

function baseDbUrl(): string {
  return `https://firestore.googleapis.com/v1/projects/${encodeURIComponent(PROJECT_ID)}/databases/${encodeURIComponent(DATABASE_ID)}`;
}

export function docResourceName(path: string): string {
  const clean = path.replace(/^\/+/, '');
  return `projects/${PROJECT_ID}/databases/${DATABASE_ID}/documents/${clean}`;
}

export interface FirestoreValue {
  nullValue?: null;
  booleanValue?: boolean;
  integerValue?: string;
  doubleValue?: number;
  timestampValue?: string;
  stringValue?: string;
  arrayValue?: { values?: FirestoreValue[] };
  mapValue?: { fields?: Record<string, FirestoreValue> };
}

interface FirestoreDocumentRaw {
  name: string;
  fields?: Record<string, FirestoreValue>;
  createTime?: string;
  updateTime?: string;
}

export function fromFirestoreValue(val: FirestoreValue | undefined): unknown {
  if (!val) return undefined;
  if ('nullValue' in val) return null;
  if ('booleanValue' in val) return val.booleanValue;
  if ('integerValue' in val) return Number(val.integerValue);
  if ('doubleValue' in val) return val.doubleValue;
  if ('timestampValue' in val) return val.timestampValue;
  if ('stringValue' in val) return val.stringValue;
  if ('arrayValue' in val) {
    return (val.arrayValue?.values || []).map((v) => fromFirestoreValue(v));
  }
  if ('mapValue' in val) {
    const out: Record<string, unknown> = {};
    const fields = val.mapValue?.fields || {};
    for (const [k, v] of Object.entries(fields)) {
      out[k] = fromFirestoreValue(v);
    }
    return out;
  }
  return undefined;
}

export function toFirestoreValue(input: unknown): FirestoreValue {
  if (input === null || input === undefined) return { nullValue: null };
  if (typeof input === 'boolean') return { booleanValue: input };
  if (typeof input === 'number') {
    if (Number.isInteger(input)) return { integerValue: String(input) };
    return { doubleValue: input };
  }
  if (input instanceof Date) return { timestampValue: input.toISOString() };
  if (typeof input === 'string') return { stringValue: input };
  if (Array.isArray(input)) {
    return {
      arrayValue: {
        values: input.filter((x) => x !== undefined).map((x) => toFirestoreValue(x)),
      },
    };
  }
  if (typeof input === 'object') {
    const fields: Record<string, FirestoreValue> = {};
    for (const [k, v] of Object.entries(input as Record<string, unknown>)) {
      if (v !== undefined) {
        fields[k] = toFirestoreValue(v);
      }
    }
    return { mapValue: { fields } };
  }
  return { stringValue: String(input) };
}

export function decodeDocument<T = Record<string, unknown>>(docRaw: FirestoreDocumentRaw): T & { id: string } {
  const parts = docRaw.name.split('/');
  const id = parts[parts.length - 1] || '';
  const data: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(docRaw.fields || {})) {
    data[k] = fromFirestoreValue(v);
  }
  return { ...data, id } as T & { id: string };
}

export function encodeFields(obj: Record<string, unknown>): Record<string, FirestoreValue> {
  const fields: Record<string, FirestoreValue> = {};
  for (const [k, v] of Object.entries(obj)) {
    if (v !== undefined) {
      fields[k] = toFirestoreValue(v);
    }
  }
  return fields;
}

function buildHeaders(idToken?: string): Record<string, string> {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
  };
  if (idToken) {
    headers['Authorization'] = `Bearer ${idToken}`;
  }
  return headers;
}

function withApiKey(url: string, idToken?: string): string {
  if (idToken) return url;
  const sep = url.includes('?') ? '&' : '?';
  return `${url}${sep}key=${encodeURIComponent(API_KEY)}`;
}

export class FirestoreRestError extends Error {
  status: number;
  code: string;
  constructor(status: number, code: string, message: string) {
    super(message);
    this.name = 'FirestoreRestError';
    this.status = status;
    this.code = code;
  }
}

async function parseError(res: Response): Promise<FirestoreRestError> {
  let msg = `Firestore REST error (${res.status})`;
  let code = 'FIRESTORE_ERROR';
  try {
    const body = (await res.json()) as { error?: { message?: string; status?: string } };
    if (body?.error?.message) msg = body.error.message;
    if (body?.error?.status) code = body.error.status;
  } catch {
    // ignore json error
  }
  return new FirestoreRestError(res.status, code, msg);
}

const serverCatalogCache = new Map<string, { expiresAt: number; data: unknown }>();
const MAX_SERVER_CACHE_ENTRIES = 200;

function readServerCatalogCache<T>(key: string): T | undefined {
  const entry = serverCatalogCache.get(key);
  if (!entry) return undefined;
  if (entry.expiresAt <= Date.now()) {
    serverCatalogCache.delete(key);
    return undefined;
  }
  return entry.data as T;
}

function writeServerCatalogCache(key: string, data: unknown, ttlMs: number): void {
  if (ttlMs <= 0) return;
  if (serverCatalogCache.size >= MAX_SERVER_CACHE_ENTRIES) {
    const firstKey = serverCatalogCache.keys().next().value;
    if (firstKey) serverCatalogCache.delete(firstKey);
  }
  serverCatalogCache.set(key, { expiresAt: Date.now() + ttlMs, data });
}

export function clearServerCatalogCache(prefix?: string): void {
  if (!prefix) {
    serverCatalogCache.clear();
    return;
  }
  for (const key of serverCatalogCache.keys()) {
    if (key.startsWith(prefix)) serverCatalogCache.delete(key);
  }
}

export async function firestoreGetDoc<T = Record<string, unknown>>(
  path: string,
  idToken?: string,
  options?: { revalidateMs?: number }
): Promise<(T & { id: string }) | null> {
  const clean = path.replace(/^\/+/, '');
  const revalidateMs = !idToken ? (options?.revalidateMs ?? 0) : 0;
  const cacheKey = `doc:${clean}`;
  if (revalidateMs > 0) {
    const cached = readServerCatalogCache<(T & { id: string }) | null>(cacheKey);
    if (cached !== undefined) return cached;
  }

  const url = withApiKey(`${baseDbUrl()}/documents/${clean}`, idToken);
  const res = await fetch(url, {
    method: 'GET',
    headers: buildHeaders(idToken),
    cache: 'no-store',
  });
  if (res.status === 404) {
    if (revalidateMs > 0) writeServerCatalogCache(cacheKey, null, revalidateMs);
    return null;
  }
  if (!res.ok) throw await parseError(res);
  const raw = (await res.json()) as FirestoreDocumentRaw;
  const decoded = decodeDocument<T>(raw);
  if (revalidateMs > 0) writeServerCatalogCache(cacheKey, decoded, revalidateMs);
  return decoded;
}

export async function firestoreBatchGetDocs<T = Record<string, unknown>>(
  paths: string[],
  idToken?: string
): Promise<Array<(T & { id: string }) | null>> {
  if (paths.length === 0) return [];
  const normalizedPaths = paths.map((p) => p.replace(/^\/+/, ''));
  const resourceNames = normalizedPaths.map((p) => docResourceName(p));
  const foundByResourceName = new Map<string, T & { id: string }>();

  // Firestore :batchGet accepts up to 100 documents per request
  for (let i = 0; i < resourceNames.length; i += 100) {
    const chunk = resourceNames.slice(i, i + 100);
    const url = withApiKey(`${baseDbUrl()}/documents:batchGet`, idToken);
    const res = await fetch(url, {
      method: 'POST',
      headers: buildHeaders(idToken),
      cache: 'no-store',
      body: JSON.stringify({ documents: chunk }),
    });
    if (!res.ok) throw await parseError(res);
    const rows = (await res.json()) as Array<{ found?: FirestoreDocumentRaw; missing?: string }>;
    for (const row of rows) {
      if (row.found?.name) {
        foundByResourceName.set(row.found.name, decodeDocument<T>(row.found));
      }
    }
  }

  return resourceNames.map((name) => foundByResourceName.get(name) ?? null);
}

export async function firestoreListCollection<T = Record<string, unknown>>(
  collectionPath: string,
  options?: { idToken?: string; pageSize?: number; revalidateMs?: number }
): Promise<Array<T & { id: string }>> {
  const clean = collectionPath.replace(/^\/+/, '');
  const pageSize = options?.pageSize ?? 200;
  const revalidateMs = !options?.idToken ? (options?.revalidateMs ?? 0) : 0;
  const cacheKey = `col:${clean}:${pageSize}`;
  if (revalidateMs > 0) {
    const cached = readServerCatalogCache<Array<T & { id: string }>>(cacheKey);
    if (cached !== undefined) return cached;
  }

  const url = withApiKey(
    `${baseDbUrl()}/documents/${clean}?pageSize=${pageSize}`,
    options?.idToken
  );
  const res = await fetch(url, {
    method: 'GET',
    headers: buildHeaders(options?.idToken),
    cache: 'no-store',
  });
  if (res.status === 404) return [];
  if (!res.ok) throw await parseError(res);
  const data = (await res.json()) as { documents?: FirestoreDocumentRaw[] };
  const decoded = (data.documents || []).map((d) => decodeDocument<T>(d));
  if (revalidateMs > 0) writeServerCatalogCache(cacheKey, decoded, revalidateMs);
  return decoded;
}

export interface FirestoreCompoundFilter {
  field: string;
  op:
    | 'EQUAL'
    | 'NOT_EQUAL'
    | 'LESS_THAN'
    | 'LESS_THAN_OR_EQUAL'
    | 'GREATER_THAN'
    | 'GREATER_THAN_OR_EQUAL'
    | 'ARRAY_CONTAINS';
  value: string | number | boolean;
}

export async function firestoreQueryCompound<T = Record<string, unknown>>(
  collectionId: string,
  filters: FirestoreCompoundFilter[],
  options?: {
    idToken?: string;
    limitCount?: number;
    orderBy?: { field: string; direction?: 'ASCENDING' | 'DESCENDING' };
  }
): Promise<Array<T & { id: string }>> {
  const cleanCol = collectionId.replace(/^\/+/, '');
  const url = withApiKey(`${baseDbUrl()}/documents:runQuery`, options?.idToken);
  const fieldFilters = filters.map((f) => ({
    fieldFilter: {
      field: { fieldPath: f.field },
      op: f.op,
      value: toFirestoreValue(f.value),
    },
  }));

  const structuredQuery: Record<string, unknown> = {
    from: [{ collectionId: cleanCol }],
    limit: options?.limitCount ?? 200,
  };
  if (fieldFilters.length === 1) {
    structuredQuery.where = fieldFilters[0];
  } else if (fieldFilters.length > 1) {
    structuredQuery.where = {
      compositeFilter: {
        op: 'AND',
        filters: fieldFilters,
      },
    };
  }
  if (options?.orderBy) {
    structuredQuery.orderBy = [
      {
        field: { fieldPath: options.orderBy.field },
        direction: options.orderBy.direction || 'ASCENDING',
      },
    ];
  }

  const res = await fetch(url, {
    method: 'POST',
    headers: buildHeaders(options?.idToken),
    cache: 'no-store',
    body: JSON.stringify({ structuredQuery }),
  });
  if (res.status === 404) return [];
  if (!res.ok) throw await parseError(res);
  const rows = (await res.json()) as Array<{ document?: FirestoreDocumentRaw }>;
  return rows.filter((row) => Boolean(row.document)).map((row) => decodeDocument<T>(row.document!));
}

export async function firestoreQueryByField<T = Record<string, unknown>>(
  collectionId: string,
  fieldPath: string,
  value: string,
  options?: { idToken?: string; limitCount?: number; revalidateMs?: number }
): Promise<Array<T & { id: string }>> {
  const cleanCol = collectionId.replace(/^\/+/, '');
  const limitCount = options?.limitCount ?? 200;
  const revalidateMs = !options?.idToken ? (options?.revalidateMs ?? 0) : 0;
  const cacheKey = `q:${cleanCol}:${fieldPath}=${value}:${limitCount}`;
  if (revalidateMs > 0) {
    const cached = readServerCatalogCache<Array<T & { id: string }>>(cacheKey);
    if (cached !== undefined) return cached;
  }

  const url = withApiKey(`${baseDbUrl()}/documents:runQuery`, options?.idToken);
  const res = await fetch(url, {
    method: 'POST',
    headers: buildHeaders(options?.idToken),
    cache: 'no-store',
    body: JSON.stringify({
      structuredQuery: {
        from: [{ collectionId: cleanCol }],
        where: {
          fieldFilter: {
            field: { fieldPath },
            op: 'EQUAL',
            value: { stringValue: value },
          },
        },
        limit: limitCount,
      },
    }),
  });
  if (res.status === 404) return [];
  if (!res.ok) throw await parseError(res);
  const rows = (await res.json()) as Array<{ document?: FirestoreDocumentRaw }>;
  const decoded = rows.filter((row) => Boolean(row.document)).map((row) => decodeDocument<T>(row.document!));
  if (revalidateMs > 0) writeServerCatalogCache(cacheKey, decoded, revalidateMs);
  return decoded;
}

export const FIRESTORE_SERVER_TIMESTAMP = Symbol('FIRESTORE_SERVER_TIMESTAMP');

function splitServerTimestamps(obj: Record<string, unknown>): {
  regularFields: Record<string, unknown>;
  serverTimestampPaths: string[];
} {
  const regularFields: Record<string, unknown> = {};
  const serverTimestampPaths: string[] = [];
  for (const [k, v] of Object.entries(obj)) {
    if (v === FIRESTORE_SERVER_TIMESTAMP) {
      serverTimestampPaths.push(k);
    } else if (v !== undefined) {
      regularFields[k] = v;
    }
  }
  return { regularFields, serverTimestampPaths };
}

export async function firestoreCreateDoc<T = Record<string, unknown>>(
  collectionPath: string,
  docId: string,
  data: Record<string, unknown>,
  idToken: string
): Promise<T & { id: string }> {
  const clean = collectionPath.replace(/^\/+/, '');
  const fullPath = `${clean}/${docId}`;
  const { regularFields, serverTimestampPaths } = splitServerTimestamps(data);

  if (serverTimestampPaths.length > 0) {
    const commitTime = await firestoreCommitWrites(
      [
        {
          type: 'create',
          path: fullPath,
          data,
          existsPrecondition: false,
        },
      ],
      idToken
    );
    const resolvedTs = commitTime || new Date().toISOString();
    const tsFields: Record<string, string> = {};
    for (const p of serverTimestampPaths) {
      tsFields[p] = resolvedTs;
    }
    return { ...(regularFields as T), ...tsFields, id: docId };
  }

  const url = `${baseDbUrl()}/documents/${clean}?documentId=${encodeURIComponent(docId)}`;
  const res = await fetch(url, {
    method: 'POST',
    headers: buildHeaders(idToken),
    body: JSON.stringify({ fields: encodeFields(regularFields) }),
  });
  if (!res.ok) throw await parseError(res);
  const raw = (await res.json()) as FirestoreDocumentRaw;
  return decodeDocument<T>(raw);
}

export async function firestorePatchDoc<T = Record<string, unknown>>(
  docPath: string,
  data: Record<string, unknown>,
  idToken: string,
  updateMask?: string[]
): Promise<T & { id: string }> {
  const clean = docPath.replace(/^\/+/, '');
  const { regularFields, serverTimestampPaths } = splitServerTimestamps(data);

  if (serverTimestampPaths.length > 0) {
    const regularKeys = (updateMask || Object.keys(data)).filter(
      (k) => !serverTimestampPaths.includes(k)
    );
    const commitTime = await firestoreCommitWrites(
      [
        {
          type: 'update',
          path: clean,
          data,
          updateMask: regularKeys,
          existsPrecondition: true,
        },
      ],
      idToken
    );
    const resolvedTs = commitTime || new Date().toISOString();
    const tsFields: Record<string, string> = {};
    for (const p of serverTimestampPaths) {
      tsFields[p] = resolvedTs;
    }
    const parts = clean.split('/');
    return { ...(regularFields as T), ...tsFields, id: parts[parts.length - 1] || '' };
  }

  const keys = updateMask || Object.keys(regularFields);
  const maskQuery = keys
    .map((k) => `updateMask.fieldPaths=${encodeURIComponent(k)}`)
    .join('&');
  const url = `${baseDbUrl()}/documents/${clean}${maskQuery ? `?${maskQuery}` : ''}`;
  const res = await fetch(url, {
    method: 'PATCH',
    headers: buildHeaders(idToken),
    body: JSON.stringify({ fields: encodeFields(regularFields) }),
  });
  if (!res.ok) throw await parseError(res);
  const raw = (await res.json()) as FirestoreDocumentRaw;
  return decodeDocument<T>(raw);
}

export async function firestoreDeleteDoc(docPath: string, idToken: string): Promise<void> {
  const clean = docPath.replace(/^\/+/, '');
  const url = `${baseDbUrl()}/documents/${clean}`;
  const res = await fetch(url, {
    method: 'DELETE',
    headers: buildHeaders(idToken),
  });
  if (res.status === 404) return;
  if (!res.ok) throw await parseError(res);
}

export interface CommitWriteOp {
  type: 'create' | 'update' | 'delete';
  path: string;
  data?: Record<string, unknown>;
  updateMask?: string[];
  existsPrecondition?: boolean;
}

export async function firestoreCommitWrites(
  ops: CommitWriteOp[],
  idToken: string
): Promise<string | undefined> {
  const writes = ops.map((op) => {
    const name = docResourceName(op.path);
    const currentDocument =
      op.existsPrecondition !== undefined
        ? { exists: op.existsPrecondition }
        : op.type === 'create'
          ? { exists: false }
          : undefined;

    if (op.type === 'delete') {
      return {
        delete: name,
        ...(currentDocument ? { currentDocument } : {}),
      };
    }

    const { regularFields, serverTimestampPaths } = splitServerTimestamps(op.data || {});
    const updateTransforms = serverTimestampPaths.map((fieldPath) => ({
      fieldPath,
      setToServerValue: 'REQUEST_TIME',
    }));

    return {
      update: {
        name,
        fields: encodeFields(regularFields),
      },
      ...(op.updateMask && op.updateMask.length > 0
        ? { updateMask: { fieldPaths: op.updateMask } }
        : {}),
      ...(updateTransforms.length > 0 ? { updateTransforms } : {}),
      ...(currentDocument ? { currentDocument } : {}),
    };
  });

  const url = `${baseDbUrl()}/documents:commit`;
  const res = await fetch(url, {
    method: 'POST',
    headers: buildHeaders(idToken),
    body: JSON.stringify({ writes }),
  });
  if (!res.ok) throw await parseError(res);
  try {
    const body = (await res.json()) as { writeResults?: Array<{ updateTime?: string }> };
    return body.writeResults?.[0]?.updateTime;
  } catch {
    return undefined;
  }
}

export async function getAdminRoleFromFirestore(
  uid: string,
  idToken: string
): Promise<string | null> {
  try {
    const adminDoc = await firestoreGetDoc<{ role?: string; active?: boolean }>(
      `admins/${uid}`,
      idToken
    );
    if (!adminDoc || adminDoc.active === false) return null;
    return typeof adminDoc.role === 'string' ? adminDoc.role : null;
  } catch (err) {
    if (err instanceof FirestoreRestError && (err.status === 403 || err.status === 404)) {
      return null;
    }
    throw err;
  }
}

export async function checkFirestoreHealth(): Promise<{ reachable: boolean; latencyMs: number; error?: string }> {
  const started = Date.now();
  try {
    const url = withApiKey(`${baseDbUrl()}/documents/settings?pageSize=1`);
    const res = await fetch(url, { method: 'GET', cache: 'no-store' });
    const latencyMs = Date.now() - started;
    if (res.ok || res.status === 404) {
      return { reachable: true, latencyMs };
    }
    return { reachable: false, latencyMs, error: `HTTP ${res.status}` };
  } catch (err) {
    return {
      reachable: false,
      latencyMs: Date.now() - started,
      error: err instanceof Error ? err.message : 'Network error',
    };
  }
}
