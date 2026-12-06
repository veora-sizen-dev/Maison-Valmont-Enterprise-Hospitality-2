/*
 * Copyright (c) [YEAR] [OWNER_LEGAL_NAME]. All rights reserved.
 * Licensed under the Proprietary Commercial License (SEE LICENSE IN LICENSE).
 */
import firebaseConfig from '../../firebase-applet-config.json';

const PROJECT_ID =
  process.env.FIREBASE_PROJECT_ID ||
  process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID ||
  firebaseConfig.projectId;
const DATABASE_ID =
  process.env.FIRESTORE_DATABASE_ID ||
  process.env.NEXT_PUBLIC_FIRESTORE_DATABASE_ID ||
  firebaseConfig.firestoreDatabaseId ||
  '(default)';
const API_KEY =
  process.env.FIREBASE_API_KEY ||
  process.env.NEXT_PUBLIC_FIREBASE_API_KEY ||
  firebaseConfig.apiKey;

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

export async function firestoreGetDoc<T = Record<string, unknown>>(
  path: string,
  idToken?: string
): Promise<(T & { id: string }) | null> {
  const clean = path.replace(/^\/+/, '');
  const url = withApiKey(`${baseDbUrl()}/documents/${clean}`, idToken);
  const res = await fetch(url, {
    method: 'GET',
    headers: buildHeaders(idToken),
    cache: 'no-store',
  });
  if (res.status === 404) return null;
  if (!res.ok) throw await parseError(res);
  const raw = (await res.json()) as FirestoreDocumentRaw;
  return decodeDocument<T>(raw);
}

export async function firestoreListCollection<T = Record<string, unknown>>(
  collectionPath: string,
  options?: { idToken?: string; pageSize?: number }
): Promise<Array<T & { id: string }>> {
  const clean = collectionPath.replace(/^\/+/, '');
  const pageSize = options?.pageSize ?? 200;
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
  return (data.documents || []).map((d) => decodeDocument<T>(d));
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
    await firestoreCommitWrites(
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
    const created = await firestoreGetDoc<T>(fullPath, idToken);
    if (created) return created;
    return { ...(regularFields as T), id: docId };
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
    await firestoreCommitWrites(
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
    const updated = await firestoreGetDoc<T>(clean, idToken);
    if (updated) return updated;
    const parts = clean.split('/');
    return { ...(regularFields as T), id: parts[parts.length - 1] || '' };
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
): Promise<void> {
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
