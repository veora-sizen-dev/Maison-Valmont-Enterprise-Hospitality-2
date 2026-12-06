'use client';
/*
 * Copyright (c) [YEAR] [OWNER_LEGAL_NAME]. All rights reserved.
 * Licensed under the Proprietary Commercial License (SEE LICENSE IN LICENSE).
 */

import React, { useState } from 'react';
import {
  AlertCircle,
  Award,
  CheckCircle2,
  Download,
  Fingerprint,
  KeyRound,
  LogIn,
  LogOut,
  Mail,
  MapPin,
  Plus,
  RefreshCw,
  Shield,
  Smartphone,
  Trash2,
} from 'lucide-react';
import { useAuth } from '../../shared/api/auth/AuthProvider';
import { useDomainQuery, usePlatformData } from '../../shared/api/dal/PlatformDataProvider';
import { useI18n } from '../../shared/i18n/I18nProvider';
import { useCart } from '../../shared/api/dal/CartProvider';
import { Order, RoomBooking, TableReservation, UserProfile } from '../../shared/api/contracts/schemas';

export function AccountPortal() {
  const {
    user,
    authLoading,
    authError,
    isVerifiedAdmin,
    devices,
    revokeDevice,
    signInWithGoogle,
    signInWithEmail,
    signUpWithEmail,
    resendVerificationEmail,
    sendPasswordReset,
    refreshAuthUser,
    signOut,
    getIdToken,
    gdprConsent,
    updateGdprConsent,
  } = useAuth();
  const { branchId, provider, invalidateAll, pushToast } = usePlatformData();
  const { money } = useI18n();
  const { favoriteDishIds } = useCart();

  const { data: orders, loading: ordersLoading } = useDomainQuery<Order>('orders', { branchId });
  const { data: reservations, loading: reservationsLoading } = useDomainQuery<TableReservation>('reservations', { branchId });
  const { data: bookings, loading: bookingsLoading } = useDomainQuery<RoomBooking>('bookings', { branchId });
  const { data: profiles } = useDomainQuery<UserProfile>('users');

  const profile = profiles.find((p) => p.id === user.id || p.email === user.email) ?? profiles[0];
  const [authTab, setAuthTab] = useState<'signin' | 'signup' | 'reset'>('signin');
  const [emailInput, setEmailInput] = useState('');
  const [passwordInput, setPasswordInput] = useState('');
  const [fullNameInput, setFullNameInput] = useState('');
  const [localAuthNotice, setLocalAuthNotice] = useState<string | null>(null);
  const [localAuthError, setLocalAuthError] = useState<string | null>(null);
  const [authSubmitting, setAuthSubmitting] = useState(false);

  const [deleteRequested, setDeleteRequested] = useState(false);
  const [newAddressLabel, setNewAddressLabel] = useState('');
  const [newAddressLine1, setNewAddressLine1] = useState('');
  const [newAddressCity, setNewAddressCity] = useState('');
  const [newAddressPostal, setNewAddressPostal] = useState('');
  const [savingAddress, setSavingAddress] = useState(false);

  const handleEmailAuthSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLocalAuthError(null);
    setLocalAuthNotice(null);
    setAuthSubmitting(true);
    try {
      if (authTab === 'signin') {
        await signInWithEmail(emailInput, passwordInput);
        pushToast({ title: 'Signed In', description: 'Welcome back to Maison Valmont.', tone: 'success' });
      } else if (authTab === 'signup') {
        if (!fullNameInput.trim()) {
          throw new Error('Please enter your full name to register.');
        }
        await signUpWithEmail({ email: emailInput, password: passwordInput, fullName: fullNameInput });
        setLocalAuthNotice('Account created. A verification link has been sent to your email.');
        pushToast({ title: 'Verification Email Sent', description: 'Check your inbox to verify your account.', tone: 'info' });
      } else {
        await sendPasswordReset(emailInput);
        setLocalAuthNotice('Password reset instructions sent if the email matches an existing account.');
      }
    } catch (err) {
      setLocalAuthError(err instanceof Error ? err.message : 'Authentication request failed');
    } finally {
      setAuthSubmitting(false);
    }
  };

  const exportPersonalData = async () => {
    try {
      const token = await getIdToken();
      let bundle: Record<string, unknown>;
      if (token && user.emailVerified) {
        const res = await fetch('/api/gdpr', {
          headers: { Authorization: `Bearer ${token}` },
        });
        if (!res.ok) {
          const err = (await res.json()) as { error?: string };
          throw new Error(err.error || 'Server export failed');
        }
        bundle = (await res.json()) as Record<string, unknown>;
      } else {
        bundle = {
          exportedAt: new Date().toISOString(),
          identity: user,
          gdprConsent,
        };
      }
      const blob = new Blob([JSON.stringify(bundle, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `valmont-gdpr-export-${user.id}.json`;
      a.click();
      URL.revokeObjectURL(url);
      pushToast({ title: 'GDPR Data Export Ready', description: 'Downloaded JSON archive.', tone: 'success' });
    } catch (err) {
      pushToast({
        title: 'Export Failed',
        description: err instanceof Error ? err.message : 'Unable to prepare GDPR export.',
        tone: 'error',
      });
    }
  };

  const handleAddAddress = async (e: React.FormEvent) => {
    e.preventDefault();
    if (user.id === 'guest' || !user.emailVerified || !newAddressLine1.trim() || !newAddressCity.trim()) return;
    setSavingAddress(true);
    try {
      const existing = profile?.savedAddresses ?? [];
      const next = [
        ...existing,
        {
          id: `addr-${Date.now()}`,
          label: newAddressLabel.trim() || 'Residence',
          line1: newAddressLine1.trim(),
          city: newAddressCity.trim(),
          postalCode: newAddressPostal.trim() || '00000',
        },
      ];
      await provider.users.update(user.id, { savedAddresses: next });
      setNewAddressLabel('');
      setNewAddressLine1('');
      setNewAddressCity('');
      setNewAddressPostal('');
      invalidateAll();
      pushToast({ title: 'Delivery Address Saved', tone: 'success' });
    } catch (err) {
      pushToast({
        title: 'Unable to Save Address',
        description: err instanceof Error ? err.message : 'Please try again.',
        tone: 'error',
      });
    } finally {
      setSavingAddress(false);
    }
  };

  const handleRequestErasure = async () => {
    if (user.id === 'guest' || !user.emailVerified) {
      pushToast({ title: 'Verified Sign-In Required', description: 'Verify your email and sign in to submit a GDPR erasure request.', tone: 'warning' });
      return;
    }
    try {
      const token = await getIdToken();
      if (!token) throw new Error('Authentication session expired');
      const res = await fetch('/api/gdpr', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ confirm: true }),
      });
      if (!res.ok) {
        const err = (await res.json()) as { error?: string };
        throw new Error(err.error || 'Unable to submit erasure request');
      }
      setDeleteRequested(true);
      pushToast({ title: 'Erasure Request Logged', description: 'GDPR Article 17 request recorded for DPO processing.', tone: 'warning' });
    } catch (err) {
      pushToast({
        title: 'Unable to Log Erasure Request',
        description: err instanceof Error ? err.message : 'Please try again.',
        tone: 'error',
      });
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 space-y-10">
      <div className="border-b border-stone-200 dark:border-stone-800 pb-6 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="text-xs text-stone-500">
            Session: {user.role === 'guest' ? 'UNAUTHENTICATED GUEST' : `${user.authMethod.toUpperCase()} · ${user.role}`}
          </p>
          <h1 className="font-display text-4xl font-semibold mt-1">
            {user.role === 'guest' ? 'Guest Sign-In & Portal' : `Welcome, ${user.fullName}`}
          </h1>
        </div>
        {user.role !== 'guest' && (
          <button
            type="button"
            onClick={() => void signOut()}
            className="inline-flex items-center gap-1.5 rounded-lg border border-stone-300 dark:border-stone-700 px-3.5 py-2 text-xs font-medium hover:bg-stone-100 dark:hover:bg-stone-800"
          >
            <LogOut className="w-3.5 h-3.5" aria-hidden="true" />
            Sign Out
          </button>
        )}
      </div>

      <section className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        <div className="lg:col-span-5 rounded-xl bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-800 p-6 space-y-5">
          <h2 className="font-display text-2xl font-semibold">Identity & Security</h2>

          {(authError || localAuthError) && (
            <div role="alert" className="rounded-lg bg-red-50 dark:bg-red-950/30 border border-red-200 dark:border-red-900 px-3 py-2 text-xs text-red-700 dark:text-red-300">
              {localAuthError || authError}
            </div>
          )}

          {localAuthNotice && (
            <div className="rounded-lg bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-900 px-3 py-2 text-xs text-emerald-800 dark:text-emerald-300">
              {localAuthNotice}
            </div>
          )}

          {user.role === 'guest' ? (
            <div className="space-y-4 text-xs">
              <div className="flex gap-1 p-1 rounded-lg bg-stone-100 dark:bg-stone-800">
                {(
                  [
                    { id: 'signin', label: 'Sign In' },
                    { id: 'signup', label: 'Create Account' },
                    { id: 'reset', label: 'Reset Password' },
                  ] as const
                ).map((t) => (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => {
                      setAuthTab(t.id);
                      setLocalAuthError(null);
                      setLocalAuthNotice(null);
                    }}
                    className={`flex-1 py-1.5 rounded-md font-medium ${
                      authTab === t.id ? 'bg-white dark:bg-stone-900 shadow-xs' : 'text-stone-500'
                    }`}
                  >
                    {t.label}
                  </button>
                ))}
              </div>

              <form onSubmit={handleEmailAuthSubmit} className="space-y-3">
                {authTab === 'signup' && (
                  <input
                    type="text"
                    required
                    value={fullNameInput}
                    onChange={(e) => setFullNameInput(e.target.value)}
                    placeholder="Full Name"
                    aria-label="Full Name"
                    className="w-full rounded-lg border border-stone-300 dark:border-stone-700 bg-transparent px-3 py-2"
                  />
                )}
                <input
                  type="email"
                  required
                  value={emailInput}
                  onChange={(e) => setEmailInput(e.target.value)}
                  placeholder="Email Address"
                  aria-label="Email Address"
                  className="w-full rounded-lg border border-stone-300 dark:border-stone-700 bg-transparent px-3 py-2"
                />
                {authTab !== 'reset' && (
                  <input
                    type="password"
                    required
                    minLength={8}
                    value={passwordInput}
                    onChange={(e) => setPasswordInput(e.target.value)}
                    placeholder="Password (min 8 chars)"
                    aria-label="Password"
                    className="w-full rounded-lg border border-stone-300 dark:border-stone-700 bg-transparent px-3 py-2"
                  />
                )}
                <button
                  type="submit"
                  disabled={authSubmitting || authLoading}
                  className="w-full py-2.5 px-4 rounded-lg bg-[var(--mv-accent)] text-white font-medium inline-flex items-center justify-center gap-2 hover:opacity-90 disabled:opacity-50"
                >
                  <Mail className="w-4 h-4" aria-hidden="true" />
                  {authSubmitting
                    ? 'Processing...'
                    : authTab === 'signin'
                      ? 'Sign In with Email'
                      : authTab === 'signup'
                        ? 'Register & Verify Email'
                        : 'Send Reset Link'}
                </button>
              </form>

              <div className="relative flex py-1 items-center">
                <div className="flex-grow border-t border-stone-200 dark:border-stone-800" />
                <span className="shrink mx-3 text-[11px] text-stone-400">or</span>
                <div className="flex-grow border-t border-stone-200 dark:border-stone-800" />
              </div>

              <button
                type="button"
                disabled={authLoading}
                onClick={() => void signInWithGoogle()}
                className="w-full py-2.5 px-4 rounded-lg border border-stone-300 dark:border-stone-700 font-medium inline-flex items-center justify-center gap-2 hover:bg-stone-50 dark:hover:bg-stone-800 disabled:opacity-50"
              >
                <LogIn className="w-4 h-4" aria-hidden="true" />
                {authLoading ? 'Connecting...' : 'Continue with Google'}
              </button>
            </div>
          ) : (
            <div className="space-y-3 text-xs">
              {!user.emailVerified ? (
                <div className="rounded-lg bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-900 p-4 space-y-2.5">
                  <p className="font-semibold text-amber-900 dark:text-amber-300 inline-flex items-center gap-1.5">
                    <AlertCircle className="w-4 h-4" aria-hidden="true" />
                    Email Verification Required
                  </p>
                  <p className="text-stone-600 dark:text-stone-300">
                    Click the verification link sent to <strong>{user.email}</strong> to unlock bookings, orders, and account history.
                  </p>
                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() =>
                        void resendVerificationEmail().then(() =>
                          pushToast({ title: 'Verification Email Resent', tone: 'info' })
                        )
                      }
                      className="rounded-md border border-amber-400 dark:border-amber-700 px-3 py-1.5 font-medium"
                    >
                      Resend Verification
                    </button>
                    <button
                      type="button"
                      onClick={() => void refreshAuthUser()}
                      className="inline-flex items-center gap-1 rounded-md bg-[var(--mv-accent)] text-white px-3 py-1.5 font-medium"
                    >
                      <RefreshCw className="w-3 h-3" aria-hidden="true" />
                      I Have Verified
                    </button>
                  </div>
                </div>
              ) : (
                <div className="rounded-lg bg-emerald-50/70 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-900 p-3.5 space-y-1">
                  <p className="font-semibold text-emerald-800 dark:text-emerald-300 inline-flex items-center gap-1.5">
                    <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                    Verified Identity Active
                  </p>
                  <p className="text-stone-600 dark:text-stone-300">{user.email}</p>
                  <p className="font-mono text-[11px] text-stone-500">
                    Role: {user.role} {isVerifiedAdmin ? '· Staff Verified' : ''}
                  </p>
                </div>
              )}
            </div>
          )}

          {/* Honest Firebase Multi-Factor Status */}
          <div className="border-t border-stone-200 dark:border-stone-800 pt-4 space-y-3 text-xs">
            <div className="flex items-center justify-between">
              <span className="flex items-center gap-2 font-medium">
                <KeyRound className="w-4 h-4 text-[var(--mv-accent)]" aria-hidden="true" />
                Firebase Multi-Factor Auth
              </span>
              <span className="font-mono text-[11px] px-2 py-0.5 rounded bg-stone-100 dark:bg-stone-800">
                {user.mfaEnabled ? `Enrolled (${user.enrolledMfaFactors.length})` : 'Not Enrolled'}
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span className="flex items-center gap-2 font-medium">
                <Fingerprint className="w-4 h-4 text-stone-400" aria-hidden="true" />
                WebAuthn Passkeys
              </span>
              <span className="font-mono text-[11px] text-stone-500">
                Requires Identity Platform WebAuthn RP
              </span>
            </div>
          </div>
        </div>

        {/* Loyalty, Saved Addresses & Active Devices */}
        <div className="lg:col-span-7 space-y-6">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="rounded-xl bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-800 p-5">
              <p className="text-xs text-stone-500">Loyalty Tier</p>
              <p className="font-display text-2xl font-semibold mt-1 flex items-center gap-2">
                <Award className="w-4 h-4 text-[var(--mv-accent-secondary)]" aria-hidden="true" />
                {user.id === 'guest' ? 'Guest' : (profile?.loyaltyTier || 'Explorer')}
              </p>
            </div>
            <div className="rounded-xl bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-800 p-5">
              <p className="text-xs text-stone-500">Available Points</p>
              <p className="font-mono tabular-nums text-2xl font-semibold mt-1">
                {user.id === 'guest' ? '0' : (profile?.loyaltyPoints ?? 0).toLocaleString()}
              </p>
            </div>
            <div className="rounded-xl bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-800 p-5">
              <p className="text-xs text-stone-500">Saved Favorites</p>
              <p className="font-mono tabular-nums text-2xl font-semibold mt-1">{favoriteDishIds.length} Dishes</p>
            </div>
          </div>

          <div className="rounded-xl bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-800 p-5 space-y-3">
            <h3 className="font-display text-xl font-semibold">Active Devices & Sessions</h3>
            {devices.length === 0 ? (
              <p className="text-xs text-stone-500">Sign in to inspect trusted devices linked to your profile.</p>
            ) : (
              <div className="divide-y divide-stone-100 dark:divide-stone-800 text-xs">
                {devices.map((dev) => (
                  <div key={dev.id} className="py-2.5 flex items-center justify-between">
                    <div className="flex items-center gap-2.5">
                      <Smartphone className="w-4 h-4 text-stone-400" aria-hidden="true" />
                      <div>
                        <p className="font-medium">{dev.deviceName}</p>
                        <p className="text-stone-500">{dev.location} · {dev.lastActive}</p>
                      </div>
                    </div>
                    {!dev.current ? (
                      <button type="button" onClick={() => revokeDevice(dev.id)} className="text-red-600 hover:underline">
                        Revoke
                      </button>
                    ) : (
                      <span className="text-emerald-700 dark:text-emerald-400 font-medium">Current</span>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>

          {user.id !== 'guest' && user.emailVerified && (
            <div className="rounded-xl bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-800 p-5 space-y-3 text-xs">
              <div className="flex items-center gap-2">
                <MapPin className="w-4 h-4 text-[var(--mv-accent)]" aria-hidden="true" />
                <h3 className="font-display text-xl font-semibold">Saved Delivery Addresses</h3>
              </div>
              {(profile?.savedAddresses ?? []).length === 0 ? (
                <p className="text-stone-500">No saved delivery addresses yet.</p>
              ) : (
                <div className="space-y-1.5">
                  {(profile?.savedAddresses ?? []).map((addr) => (
                    <div key={addr.id} className="flex justify-between border-b border-stone-100 dark:border-stone-800 py-1.5">
                      <span className="font-medium">{addr.label}</span>
                      <span className="text-stone-500">{addr.line1}, {addr.city} {addr.postalCode}</span>
                    </div>
                  ))}
                </div>
              )}
              <form onSubmit={handleAddAddress} className="grid grid-cols-1 sm:grid-cols-4 gap-2 pt-2">
                <input
                  type="text"
                  value={newAddressLabel}
                  onChange={(e) => setNewAddressLabel(e.target.value)}
                  placeholder="Label (e.g. Office)"
                  aria-label="Address label"
                  className="rounded-lg border border-stone-300 dark:border-stone-700 bg-transparent px-2.5 py-1.5"
                />
                <input
                  type="text"
                  required
                  value={newAddressLine1}
                  onChange={(e) => setNewAddressLine1(e.target.value)}
                  placeholder="Street address"
                  aria-label="Street address"
                  className="rounded-lg border border-stone-300 dark:border-stone-700 bg-transparent px-2.5 py-1.5"
                />
                <input
                  type="text"
                  required
                  value={newAddressCity}
                  onChange={(e) => setNewAddressCity(e.target.value)}
                  placeholder="City"
                  aria-label="City"
                  className="rounded-lg border border-stone-300 dark:border-stone-700 bg-transparent px-2.5 py-1.5"
                />
                <div className="flex gap-1.5">
                  <input
                    type="text"
                    value={newAddressPostal}
                    onChange={(e) => setNewAddressPostal(e.target.value)}
                    placeholder="Postal"
                    aria-label="Postal code"
                    className="w-20 rounded-lg border border-stone-300 dark:border-stone-700 bg-transparent px-2 py-1.5"
                  />
                  <button
                    type="submit"
                    disabled={savingAddress}
                    className="flex-1 rounded-lg bg-[var(--mv-accent)] text-white px-2.5 py-1.5 inline-flex items-center justify-center gap-1 font-medium disabled:opacity-50"
                  >
                    <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                    Save
                  </button>
                </div>
              </form>
            </div>
          )}
        </div>
      </section>

      <section className="grid grid-cols-1 md:grid-cols-3 gap-6 text-xs">
        <div className="rounded-xl bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-800 p-5 space-y-3">
          <h3 className="font-display text-lg font-semibold">Dining Orders ({orders.length})</h3>
          {ordersLoading ? (
            <p className="text-stone-400">Loading dining orders...</p>
          ) : orders.length === 0 ? (
            <p className="text-stone-500">
              {user.id === 'guest' ? 'Sign in to view dining orders linked to your profile.' : 'No dining orders recorded yet.'}
            </p>
          ) : (
            orders.map((o) => (
              <div key={o.id} className="border-t border-stone-100 dark:border-stone-800 pt-2 flex justify-between">
                <div>
                  <p className="font-medium">{o.id}</p>
                  <p className="text-stone-500 capitalize">{o.status} · {o.channel.replace('_', ' ')}</p>
                </div>
                <span className="font-mono tabular-nums font-semibold">{money(o.totalCents)}</span>
              </div>
            ))
          )}
        </div>

        <div className="rounded-xl bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-800 p-5 space-y-3">
          <h3 className="font-display text-lg font-semibold">Table Reservations ({reservations.length})</h3>
          {reservationsLoading ? (
            <p className="text-stone-400">Loading table reservations...</p>
          ) : reservations.length === 0 ? (
            <p className="text-stone-500">
              {user.id === 'guest' ? 'Sign in to view reservations linked to your account.' : 'No table reservations recorded yet.'}
            </p>
          ) : (
            reservations.map((r) => (
              <div key={r.id} className="border-t border-stone-100 dark:border-stone-800 pt-2">
                <p className="font-medium">{r.id} · {r.date} {r.timeSlot}</p>
                <p className="text-stone-500 capitalize">{r.partySize} guests · {r.seatingArea} · {r.status}</p>
              </div>
            ))
          )}
        </div>

        <div className="rounded-xl bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-800 p-5 space-y-3">
          <h3 className="font-display text-lg font-semibold">Suite Stays ({bookings.length})</h3>
          {bookingsLoading ? (
            <p className="text-stone-400">Loading suite stays...</p>
          ) : bookings.length === 0 ? (
            <p className="text-stone-500">
              {user.id === 'guest' ? 'Sign in to inspect your upcoming or past suite stays.' : 'No suite stays booked yet.'}
            </p>
          ) : (
            bookings.map((b) => (
              <div key={b.id} className="border-t border-stone-100 dark:border-stone-800 pt-2 flex justify-between">
                <div>
                  <p className="font-medium">{b.confirmationCode} · {b.roomName}</p>
                  <p className="text-stone-500">{b.checkIn} → {b.checkOut}</p>
                </div>
                <span className="font-mono tabular-nums font-semibold">{money(b.totalCents)}</span>
              </div>
            ))
          )}
        </div>
      </section>

      <section id="privacy" className="rounded-xl bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-800 p-6 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-2">
            <Shield className="w-4 h-4 text-[var(--mv-accent)]" aria-hidden="true" />
            <h2 className="font-display text-2xl font-semibold">GDPR Consent Center & Data Portability</h2>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => void exportPersonalData()}
              className="inline-flex items-center gap-1.5 rounded-lg border border-stone-300 dark:border-stone-700 px-3 py-1.5 text-xs font-medium"
            >
              <Download className="w-3.5 h-3.5" aria-hidden="true" />
              Export My Data (JSON)
            </button>
            <button
              type="button"
              disabled={deleteRequested}
              onClick={() => void handleRequestErasure()}
              className="inline-flex items-center gap-1.5 rounded-lg border border-red-300 dark:border-red-900 text-red-700 dark:text-red-400 px-3 py-1.5 text-xs font-medium disabled:opacity-50"
            >
              <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
              {deleteRequested ? 'Deletion Pending' : 'Delete Account'}
            </button>
          </div>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs">
          <label className="flex items-center justify-between rounded-lg border border-stone-200 dark:border-stone-800 p-3">
            <span>Analytics & Performance Telemetry</span>
            <input
              type="checkbox"
              checked={gdprConsent.analytics}
              onChange={(e) => updateGdprConsent({ analytics: e.target.checked })}
            />
          </label>
          <label className="flex items-center justify-between rounded-lg border border-stone-200 dark:border-stone-800 p-3">
            <span>Culinary & Stay Personalization</span>
            <input
              type="checkbox"
              checked={gdprConsent.personalization}
              onChange={(e) => updateGdprConsent({ personalization: e.target.checked })}
            />
          </label>
          <label className="flex items-center justify-between rounded-lg border border-stone-200 dark:border-stone-800 p-3">
            <span>Seasonal Dispatches & Offers</span>
            <input
              type="checkbox"
              checked={gdprConsent.marketing}
              onChange={(e) => updateGdprConsent({ marketing: e.target.checked })}
            />
          </label>
        </div>
      </section>
    </div>
  );
}
