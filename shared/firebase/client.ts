/*
 * Copyright (c) [YEAR] [OWNER_LEGAL_NAME]. All rights reserved.
 * Licensed under the Proprietary Commercial License (SEE LICENSE IN LICENSE).
 */
import { getApp, getApps, initializeApp } from 'firebase/app';
import { GoogleAuthProvider, getAuth } from 'firebase/auth';
import { doc, getDocFromServer, getFirestore } from 'firebase/firestore';
import firebaseConfig from '../../firebase-applet-config.json';

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId: string | undefined;
    email: string | null | undefined;
    emailVerified: boolean | undefined;
    isAnonymous: boolean | undefined;
    tenantId: string | null | undefined;
    providerInfo: {
      providerId: string;
      displayName: string | null;
      email: string | null;
      photoUrl: string | null;
    }[];
  };
}

const isPlaceholderFirebaseVal = (v?: string) => {
  const trimmed = v?.trim() || '';
  return (
    !trimmed ||
    trimmed === 'your-firebase-project-id' ||
    trimmed === 'remixed-project-id' ||
    trimmed === 'your-firebase-web-api-key'
  );
};

const pickConfigVal = (envVal?: string, cfgVal?: string, fallback = '') => {
  if (!isPlaceholderFirebaseVal(envVal)) return envVal!.trim();
  if (!isPlaceholderFirebaseVal(cfgVal)) return cfgVal!.trim();
  return fallback;
};

const envDbId = process.env.NEXT_PUBLIC_FIRESTORE_DATABASE_ID?.trim();
const cfgDbId = firebaseConfig.firestoreDatabaseId?.trim();

const resolvedFirebaseConfig = {
  ...firebaseConfig,
  projectId: pickConfigVal(process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID, firebaseConfig.projectId),
  apiKey: pickConfigVal(process.env.NEXT_PUBLIC_FIREBASE_API_KEY, firebaseConfig.apiKey),
  authDomain: pickConfigVal(process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN, firebaseConfig.authDomain),
  appId: pickConfigVal(process.env.NEXT_PUBLIC_FIREBASE_APP_ID, firebaseConfig.appId),
  storageBucket: pickConfigVal(
    process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET,
    firebaseConfig.storageBucket
  ),
  messagingSenderId: pickConfigVal(
    process.env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID,
    firebaseConfig.messagingSenderId
  ),
  firestoreDatabaseId:
    (envDbId && envDbId !== '(default)' ? envDbId : '') ||
    (cfgDbId && cfgDbId !== '(default)' ? cfgDbId : '') ||
    envDbId ||
    cfgDbId ||
    '(default)',
};

const app = getApps().length > 0 ? getApp() : initializeApp(resolvedFirebaseConfig);

export const db = getFirestore(app, resolvedFirebaseConfig.firestoreDatabaseId);
export const auth = getAuth(app);
export const googleProvider = new GoogleAuthProvider();
googleProvider.setCustomParameters({ prompt: 'select_account' });

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null
): never {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo:
        auth.currentUser?.providerData.map((provider) => ({
          providerId: provider.providerId,
          displayName: provider.displayName,
          email: provider.email,
          photoUrl: provider.photoURL,
        })) || [],
    },
    operationType,
    path,
  };
  const serialized = JSON.stringify(errInfo);
  console.error('Firestore Error: ', serialized);
  throw new Error(serialized);
}

let connectionTested = false;

export async function testConnection(): Promise<boolean> {
  if (connectionTested || typeof window === 'undefined') return true;
  connectionTested = true;
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
    return true;
  } catch (error) {
    if (error instanceof Error && error.message.includes('the client is offline')) {
      console.warn('Firestore client is offline or unable to reach backend.');
    }
    return false;
  }
}

export const FIREBASE_PROJECT_ID = resolvedFirebaseConfig.projectId;
export const FIRESTORE_DATABASE_ID = resolvedFirebaseConfig.firestoreDatabaseId;
