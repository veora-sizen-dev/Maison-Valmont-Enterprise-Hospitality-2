'use client';
/*
 * Copyright (c) [YEAR] [OWNER_LEGAL_NAME]. All rights reserved.
 * Licensed under the Proprietary Commercial License (SEE LICENSE IN LICENSE).
 */

import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import {
  createUserWithEmailAndPassword,
  multiFactor,
  onAuthStateChanged,
  reload,
  sendEmailVerification,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut as firebaseSignOut,
  updateProfile,
  type User as FirebaseUser,
} from 'firebase/auth';
import { doc, getDoc, serverTimestamp, setDoc } from 'firebase/firestore';
import {
  ActionId,
  DEFAULT_ROLE_MATRIX,
  ResourceId,
  RoleDefinition,
  RoleId,
  TimeBoundGrant,
  canAccess,
} from '../rbac/rbac';
import { generateCsrfToken } from '../security/security';
import { auth, db, googleProvider } from '../../firebase/client';
import {
  clearAdminRoleCache,
  loadRbacPolicyFromFirestore,
  saveRbacPolicyToFirestore,
  saveUserPrivateSecurityFields,
} from '../adapters/firebase-adapter';
import { generateRecordId } from '../../lib/hospitality-math';

export interface ActiveSessionDevice {
  id: string;
  deviceName: string;
  location: string;
  lastActive: string;
  current: boolean;
}

export interface GdprConsent {
  essential: boolean;
  analytics: boolean;
  personalization: boolean;
  marketing: boolean;
}

export interface BootstrapStatus {
  initialized: boolean;
  loading: boolean;
  tenantId: string | null;
  setupSecretRequired: boolean;
  error?: string;
}

export interface AuthUser {
  id: string;
  email: string;
  emailVerified: boolean;
  fullName: string;
  role: RoleId;
  authMethod: 'google' | 'password' | 'oidc_pkce' | 'apple' | 'magic_link' | 'passkey' | 'staff_sso';
  mfaEnabled: boolean;
  enrolledMfaFactors: string[];
  passkeyEnrolled: boolean;
  impersonatedBy?: string;
}

interface AuthContextValue {
  user: AuthUser;
  authLoading: boolean;
  authError: string | null;
  isVerifiedAdmin: boolean;
  bootstrapStatus: BootstrapStatus;
  refreshBootstrapStatus: () => Promise<void>;
  claimInitialTenantOwner: (params?: { tenantId?: string; setupSecret?: string }) => Promise<void>;
  csrfToken: string;
  devices: ActiveSessionDevice[];
  revokeDevice: (id: string) => void;
  roleMatrix: Record<RoleId, RoleDefinition>;
  togglePermission: (role: RoleId, resource: ResourceId, action: ActionId) => void;
  grants: TimeBoundGrant[];
  addTimeBoundGrant: (grant: Omit<TimeBoundGrant, 'id'>) => void;
  switchRole: (role: RoleId) => void;
  signInWithGoogle: () => Promise<void>;
  signInWithEmail: (email: string, password: string) => Promise<void>;
  signUpWithEmail: (params: { email: string; password: string; fullName: string }) => Promise<void>;
  resendVerificationEmail: () => Promise<void>;
  sendPasswordReset: (email: string) => Promise<void>;
  refreshAuthUser: () => Promise<void>;
  signOut: () => Promise<void>;
  getIdToken: () => Promise<string | null>;
  startImpersonation: (targetEmail: string, targetName: string) => void;
  stopImpersonation: () => void;
  gdprConsent: GdprConsent;
  updateGdprConsent: (patch: Partial<GdprConsent>) => void;
  hasPermission: (resource: ResourceId, action: ActionId, branchId?: string) => boolean;
}

const AuthContext = createContext<AuthContextValue | null>(null);

const GUEST_USER: AuthUser = {
  id: 'guest',
  email: '',
  emailVerified: false,
  fullName: 'Guest Visitor',
  role: 'guest',
  authMethod: 'google',
  mfaEnabled: false,
  enrolledMfaFactors: [],
  passkeyEnrolled: false,
};

function currentBrowserDevice(): ActiveSessionDevice {
  const ua = typeof navigator !== 'undefined' ? navigator.userAgent : 'Web Session';
  const label = ua.includes('Chrome')
    ? 'Chrome · Web Session'
    : ua.includes('Safari')
      ? 'Safari · Web Session'
      : 'Desktop Browser · Web Session';
  return {
    id: 'dev-current',
    deviceName: label,
    location: 'Current Browser Session',
    lastActive: 'Active now',
    current: true,
  };
}

function mapFirebaseAuthError(err: unknown, fallback: string): string {
  const code = (err as { code?: string })?.code;
  switch (code) {
    case 'auth/popup-closed-by-user':
      return 'Sign-in popup was closed before completing authentication.';
    case 'auth/invalid-credential':
    case 'auth/wrong-password':
    case 'auth/user-not-found':
      return 'Invalid email address or password.';
    case 'auth/email-already-in-use':
      return 'An account with this email already exists. Please sign in instead.';
    case 'auth/weak-password':
      return 'Password must be at least 8 characters with strong complexity.';
    case 'auth/too-many-requests':
      return 'Too many attempts. Please wait a few minutes and try again.';
    case 'auth/operation-not-allowed':
      return 'Email/Password sign-in is not yet enabled in Firebase Authentication Console.';
    default:
      return err instanceof Error ? err.message : fallback;
  }
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<AuthUser>(GUEST_USER);
  const [verifiedStaffUser, setVerifiedStaffUser] = useState<AuthUser | null>(null);
  const [isVerifiedAdmin, setIsVerifiedAdmin] = useState(false);
  const [authLoading, setAuthLoading] = useState(true);
  const [authError, setAuthError] = useState<string | null>(null);
  const [bootstrapStatus, setBootstrapStatus] = useState<BootstrapStatus>({
    initialized: true,
    loading: true,
    tenantId: null,
    setupSecretRequired: false,
  });
  const [csrfToken, setCsrfToken] = useState('');
  const [roleMatrix, setRoleMatrix] = useState<Record<RoleId, RoleDefinition>>(DEFAULT_ROLE_MATRIX);
  const [grants, setGrants] = useState<TimeBoundGrant[]>([]);
  const [devices, setDevices] = useState<ActiveSessionDevice[]>([]);
  const [gdprConsent, setGdprConsent] = useState<GdprConsent>({
    essential: true,
    analytics: false,
    personalization: false,
    marketing: false,
  });

  const activeFirebaseUserRef = useRef<FirebaseUser | null>(null);

  const refreshBootstrapStatus = useCallback(async () => {
    try {
      const res = await fetch('/api/admin/bootstrap', { cache: 'no-store' });
      const data = (await res.json()) as {
        initialized?: boolean;
        tenantId?: string | null;
        setupSecretRequired?: boolean;
        error?: string;
      };
      setBootstrapStatus({
        initialized: Boolean(data.initialized),
        loading: false,
        tenantId: data.tenantId ?? null,
        setupSecretRequired: Boolean(data.setupSecretRequired),
        error: data.error,
      });
    } catch (err) {
      setBootstrapStatus({
        initialized: false,
        loading: false,
        tenantId: null,
        setupSecretRequired: false,
        error: err instanceof Error ? err.message : 'Unable to check bootstrap state',
      });
    }
  }, []);

  useEffect(() => {
    queueMicrotask(() => {
      setCsrfToken(generateCsrfToken());
    });
  }, []);

  const hydrateFirebaseUser = useCallback(async (fbUser: FirebaseUser | null) => {
    clearAdminRoleCache();
    activeFirebaseUserRef.current = fbUser;
    if (!fbUser) {
      setUser(GUEST_USER);
      setVerifiedStaffUser(null);
      setIsVerifiedAdmin(false);
      setDevices([]);
      setGrants([]);
      setAuthLoading(false);
      return;
    }

    setAuthLoading(true);
    setAuthError(null);
    try {
      let resolvedRole: RoleId = 'loyalty_member';
      let adminPrivileges = false;

      if (fbUser.emailVerified) {
        try {
          const adminSnap = await getDoc(doc(db, 'admins', fbUser.uid));
          if (adminSnap.exists()) {
            const adminData = adminSnap.data() as { role?: RoleId; active?: boolean };
            if (adminData.active !== false && adminData.role) {
              resolvedRole = adminData.role;
              adminPrivileges = true;
            }
          }
        } catch {
          // Non-admin user
        }
      }

      const providerId = fbUser.providerData[0]?.providerId;
      const authMethod: AuthUser['authMethod'] =
        providerId === 'password' ? 'password' : 'google';

      const safeName = (
        fbUser.displayName ||
        fbUser.email?.split('@')[0] ||
        'Authenticated Guest'
      ).slice(0, 120);
      const safeEmail = fbUser.email || '';

      let enrolledMfaFactors: string[] = [];
      try {
        enrolledMfaFactors = multiFactor(fbUser).enrolledFactors.map(
          (f) => f.displayName || f.factorId
        );
      } catch {
        enrolledMfaFactors = [];
      }
      const mfaEnabled = enrolledMfaFactors.length > 0;
      const passkeyEnrolled = false;

      let savedDevices: ActiveSessionDevice[] = [currentBrowserDevice()];
      let savedConsent: GdprConsent = {
        essential: true,
        analytics: false,
        personalization: false,
        marketing: false,
      };

      if (fbUser.emailVerified && safeEmail) {
        try {
          const pubRef = doc(db, 'users', fbUser.uid);
          const privRef = doc(db, 'users_private', fbUser.uid);
          const [pubSnap, privSnap] = await Promise.all([getDoc(pubRef), getDoc(privRef)]);

          if (!pubSnap.exists()) {
            await setDoc(pubRef, {
              id: fbUser.uid,
              tenantId: 'valmont-group',
              fullName: safeName,
              role: adminPrivileges ? resolvedRole : 'loyalty_member',
              loyaltyTier: 'Explorer',
              loyaltyPoints: 0,
              dietaryPreferences: [],
              favoriteDishIds: [],
              preferredLocale: 'en',
              stayCount: 0,
              lifetimeSpendCents: 0,
              createdAt: serverTimestamp(),
              updatedAt: serverTimestamp(),
            });
          } else if (!adminPrivileges) {
            const pubData = pubSnap.data() as { role?: RoleId };
            if (pubData.role === 'customer' || pubData.role === 'loyalty_member') {
              resolvedRole = pubData.role;
            }
          }

          if (!privSnap.exists()) {
            await setDoc(privRef, {
              id: fbUser.uid,
              email: safeEmail,
              phone: fbUser.phoneNumber || '',
              savedAddresses: [],
              savedPaymentMethods: [],
              gdprConsent: savedConsent,
              mfaEnabled,
              passkeyEnrolled,
              devices: savedDevices,
              updatedAt: serverTimestamp(),
            });
          } else {
            const privData = privSnap.data() as {
              devices?: ActiveSessionDevice[];
              gdprConsent?: GdprConsent;
            };
            if (Array.isArray(privData.devices) && privData.devices.length > 0) {
              savedDevices = privData.devices;
            }
            if (privData.gdprConsent) {
              savedConsent = { ...savedConsent, ...privData.gdprConsent, essential: true };
            }
          }
        } catch (profileErr) {
          console.warn('Could not sync Firebase user profile:', profileErr);
        }
      }

      const resolvedUser: AuthUser = {
        id: fbUser.uid,
        email: safeEmail,
        emailVerified: fbUser.emailVerified,
        fullName: safeName,
        role: fbUser.emailVerified ? resolvedRole : 'customer',
        authMethod,
        mfaEnabled,
        enrolledMfaFactors,
        passkeyEnrolled,
      };

      setIsVerifiedAdmin(adminPrivileges);
      setVerifiedStaffUser(adminPrivileges ? resolvedUser : null);
      setUser(resolvedUser);
      setDevices(savedDevices);
      setGdprConsent(savedConsent);

      if (adminPrivileges) {
        const savedRbac = await loadRbacPolicyFromFirestore();
        if (savedRbac?.matrix) setRoleMatrix(savedRbac.matrix);
        if (savedRbac?.grants) setGrants(savedRbac.grants);
      }
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'Authentication initialization failed');
    } finally {
      setAuthLoading(false);
    }
  }, []);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (fbUser) => {
      void hydrateFirebaseUser(fbUser);
    });
    return () => unsubscribe();
  }, [hydrateFirebaseUser]);

  const signInWithGoogle = useCallback(async () => {
    setAuthError(null);
    setAuthLoading(true);
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (err) {
      setAuthError(mapFirebaseAuthError(err, 'Unable to sign in with Google'));
      setAuthLoading(false);
    }
  }, []);

  const signInWithEmail = useCallback(async (email: string, password: string) => {
    setAuthError(null);
    setAuthLoading(true);
    try {
      await signInWithEmailAndPassword(auth, email.trim(), password);
    } catch (err) {
      const msg = mapFirebaseAuthError(err, 'Email sign-in failed');
      setAuthError(msg);
      setAuthLoading(false);
      throw new Error(msg);
    }
  }, []);

  const signUpWithEmail = useCallback(
    async ({ email, password, fullName }: { email: string; password: string; fullName: string }) => {
      setAuthError(null);
      setAuthLoading(true);
      try {
        const cred = await createUserWithEmailAndPassword(auth, email.trim(), password);
        if (fullName.trim()) {
          await updateProfile(cred.user, { displayName: fullName.trim().slice(0, 120) });
        }
        await sendEmailVerification(cred.user);
        await hydrateFirebaseUser(cred.user);
      } catch (err) {
        const msg = mapFirebaseAuthError(err, 'Account registration failed');
        setAuthError(msg);
        setAuthLoading(false);
        throw new Error(msg);
      }
    },
    [hydrateFirebaseUser]
  );

  const resendVerificationEmail = useCallback(async () => {
    if (!auth.currentUser) {
      throw new Error('Sign in first to resend your verification email.');
    }
    await sendEmailVerification(auth.currentUser);
  }, []);

  const sendPasswordReset = useCallback(async (email: string) => {
    setAuthError(null);
    try {
      await sendPasswordResetEmail(auth, email.trim());
    } catch (err) {
      const msg = mapFirebaseAuthError(err, 'Unable to send password reset email');
      setAuthError(msg);
      throw new Error(msg);
    }
  }, []);

  const refreshAuthUser = useCallback(async () => {
    if (!auth.currentUser) return;
    await reload(auth.currentUser);
    await auth.currentUser.getIdToken(true);
    await hydrateFirebaseUser(auth.currentUser);
  }, [hydrateFirebaseUser]);

  const claimInitialTenantOwner = useCallback(
    async (params?: { tenantId?: string; setupSecret?: string }) => {
      if (!auth.currentUser) {
        throw new Error('Please sign in first.');
      }
      if (!auth.currentUser.emailVerified) {
        throw new Error('Please verify your email address before claiming workspace ownership.');
      }
      const token = await auth.currentUser.getIdToken(true);
      const res = await fetch('/api/admin/bootstrap', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          tenantId: params?.tenantId || 'valmont-group',
          ...(params?.setupSecret ? { setupSecret: params.setupSecret } : {}),
        }),
      });
      const json = (await res.json()) as { error?: string };
      if (!res.ok) {
        throw new Error(json.error || 'Unable to claim initial tenant owner role.');
      }
      await refreshBootstrapStatus();
      await hydrateFirebaseUser(auth.currentUser);
    },
    [hydrateFirebaseUser, refreshBootstrapStatus]
  );

  const signOut = useCallback(async () => {
    try {
      clearAdminRoleCache();
      await firebaseSignOut(auth);
      setUser(GUEST_USER);
      setVerifiedStaffUser(null);
      setIsVerifiedAdmin(false);
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'Sign-out failed');
    }
  }, []);

  const getIdToken = useCallback(async (): Promise<string | null> => {
    if (!auth.currentUser) return null;
    try {
      return await auth.currentUser.getIdToken();
    } catch {
      return null;
    }
  }, []);

  const switchRole = useCallback(
    (role: RoleId) => {
      if (!isVerifiedAdmin && role !== 'customer' && role !== 'loyalty_member' && role !== 'guest') {
        return;
      }
      setUser((prev) => ({ ...prev, role }));
    },
    [isVerifiedAdmin]
  );

  const startImpersonation = useCallback(
    (targetEmail: string, targetName: string) => {
      if (!isVerifiedAdmin) return;
      setUser((prev) => ({
        ...prev,
        impersonatedBy: prev.email,
        email: targetEmail,
        fullName: targetName,
        role: 'customer',
      }));
    },
    [isVerifiedAdmin]
  );

  const stopImpersonation = useCallback(() => {
    if (verifiedStaffUser) {
      setUser(verifiedStaffUser);
    } else {
      setUser(GUEST_USER);
    }
  }, [verifiedStaffUser]);

  const revokeDevice = useCallback(
    (id: string) => {
      setDevices((prev) => {
        const next = prev.filter((d) => d.id !== id);
        if (user.id !== 'guest' && user.emailVerified && user.email) {
          void saveUserPrivateSecurityFields(user.id, user.email, { devices: next });
        }
        return next;
      });
    },
    [user.id, user.email, user.emailVerified]
  );

  const togglePermission = useCallback(
    (role: RoleId, resource: ResourceId, action: ActionId) => {
      if (!isVerifiedAdmin) return;
      setRoleMatrix((prev) => {
        const target = prev[role];
        const existing = target.permissions[resource] || [];
        const nextActions = existing.includes(action)
          ? existing.filter((a) => a !== action)
          : [...existing, action];
        const nextMatrix = {
          ...prev,
          [role]: {
            ...target,
            permissions: {
              ...target.permissions,
              [resource]: nextActions,
            },
          },
        };
        void saveRbacPolicyToFirestore(nextMatrix, grants);
        return nextMatrix;
      });
    },
    [grants, isVerifiedAdmin]
  );

  const addTimeBoundGrant = useCallback(
    (grant: Omit<TimeBoundGrant, 'id'>) => {
      if (!isVerifiedAdmin) return;
      setGrants((prev) => {
        const next = [...prev, { ...grant, id: generateRecordId('GR') }];
        void saveRbacPolicyToFirestore(roleMatrix, next);
        return next;
      });
    },
    [isVerifiedAdmin, roleMatrix]
  );

  const updateGdprConsent = useCallback(
    (patch: Partial<GdprConsent>) => {
      setGdprConsent((prev) => {
        const next = { ...prev, ...patch, essential: true };
        if (user.id !== 'guest' && user.emailVerified && user.email) {
          void saveUserPrivateSecurityFields(user.id, user.email, { gdprConsent: next });
        }
        return next;
      });
    },
    [user.id, user.email, user.emailVerified]
  );

  const hasPermission = useCallback(
    (resource: ResourceId, action: ActionId, branchId?: string) =>
      canAccess({
        role: user.role,
        resource,
        action,
        matrix: roleMatrix,
        grants,
        userEmail: user.email,
        branchId,
      }),
    [user.role, user.email, roleMatrix, grants]
  );

  return (
    <AuthContext.Provider
      value={{
        user,
        authLoading,
        authError,
        isVerifiedAdmin,
        bootstrapStatus,
        refreshBootstrapStatus,
        claimInitialTenantOwner,
        csrfToken,
        devices,
        revokeDevice,
        roleMatrix,
        togglePermission,
        grants,
        addTimeBoundGrant,
        switchRole,
        signInWithGoogle,
        signInWithEmail,
        signUpWithEmail,
        resendVerificationEmail,
        sendPasswordReset,
        refreshAuthUser,
        signOut,
        getIdToken,
        startImpersonation,
        stopImpersonation,
        gdprConsent,
        updateGdprConsent,
        hasPermission,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
