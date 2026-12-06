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
  FileText,
  Fingerprint,
  KeyRound,
  LogIn,
  LogOut,
  Mail,
  MapPin,
  Plus,
  Printer,
  RefreshCw,
  Shield,
  Smartphone,
  Trash2,
  X,
  XCircle,
} from 'lucide-react';
import { useAuth } from '../../shared/api/auth/AuthProvider';
import { useDomainQuery, usePlatformData } from '../../shared/api/dal/PlatformDataProvider';
import { useI18n } from '../../shared/i18n/I18nProvider';
import { useCart } from '../../shared/api/dal/CartProvider';
import { Order, RoomBooking, TableReservation, UserProfile } from '../../shared/api/contracts/schemas';
import {
  buildInvoiceNumber,
  buildReservationIcs,
  buildStayIcs,
  canGuestCancelOrder,
  computeGuestLoyaltySummary,
  generateRecordId,
} from '../../shared/lib/hospitality-math';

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
  const { allBranches, branchId, activeBranch, adapterId, provider, invalidateDomains, pushToast } = usePlatformData();
  const { money, t } = useI18n();
  const { favoriteDishIds } = useCart();

  const { data: orders, loading: ordersLoading } = useDomainQuery<Order>('orders', { branchId });
  const { data: reservations, loading: reservationsLoading } = useDomainQuery<TableReservation>('reservations', { branchId });
  const { data: bookings, loading: bookingsLoading } = useDomainQuery<RoomBooking>('bookings', { branchId });
  const { data: profiles } = useDomainQuery<UserProfile>('users');

  const profile = profiles.find((p) => p.id === user.id || p.email === user.email) ?? profiles[0];
  const loyalty = computeGuestLoyaltySummary({
    orders,
    bookings,
    basePoints: user.id === 'guest' ? 0 : (profile?.loyaltyPoints ?? 0),
    fallbackTier: user.id === 'guest' ? 'Explorer' : profile?.loyaltyTier,
  });
  const [authTab, setAuthTab] = useState<'signin' | 'signup' | 'reset'>('signin');
  const [emailInput, setEmailInput] = useState('');
  const [passwordInput, setPasswordInput] = useState('');
  const [fullNameInput, setFullNameInput] = useState('');
  const [localAuthNotice, setLocalAuthNotice] = useState<string | null>(null);
  const [localAuthError, setLocalAuthError] = useState<string | null>(null);
  const [authSubmitting, setAuthSubmitting] = useState(false);

  const [deleteRequested, setDeleteRequested] = useState(false);
  const [confirmImmediateErase, setConfirmImmediateErase] = useState(false);
  const [erasureResult, setErasureResult] = useState<{
    erasedCollections: string[];
    retainedStatutoryCollections: string[];
    privacyNote: string;
  } | null>(null);
  const [newAddressLabel, setNewAddressLabel] = useState('');
  const [newAddressLine1, setNewAddressLine1] = useState('');
  const [newAddressCity, setNewAddressCity] = useState('');
  const [newAddressPostal, setNewAddressPostal] = useState('');
  const [savingAddress, setSavingAddress] = useState(false);
  const [busyRecordId, setBusyRecordId] = useState<string | null>(null);
  const [activeInvoice, setActiveInvoice] = useState<
    | { kind: 'order'; record: Order }
    | { kind: 'stay'; record: RoomBooking }
    | null
  >(null);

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
          id: generateRecordId('ADDR'),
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
      invalidateDomains('users');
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

  const handleRemoveAddress = async (addressId: string) => {
    if (user.id === 'guest' || !user.emailVerified) return;
    setBusyRecordId(addressId);
    try {
      const existing = profile?.savedAddresses ?? [];
      const next = existing.filter((addr) => addr.id !== addressId);
      await provider.users.update(user.id, { savedAddresses: next });
      invalidateDomains('users');
      pushToast({ title: 'Delivery Address Removed', tone: 'info' });
    } catch (err) {
      pushToast({
        title: 'Unable to Remove Address',
        description: err instanceof Error ? err.message : 'Please try again.',
        tone: 'error',
      });
    } finally {
      setBusyRecordId(null);
    }
  };

  const handleDownloadIcs = async (res: TableReservation) => {
    let ics = '';
    try {
      const response = await fetch('/api/reservations/ics', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          id: res.id,
          title: `Dining at ${activeBranch.name}`,
          location: activeBranch.address,
          date: res.date,
          timeSlot: res.timeSlot,
          description: `Table ${res.tableId || 'Waitlist'} for ${res.partySize} guests (${res.seatingArea})`,
        }),
      });
      if (response.ok) {
        ics = await response.text();
      }
    } catch {
      // Fallback to deterministic generator
    }
    if (!ics) {
      ics = buildReservationIcs({
        id: res.id,
        title: `Dining at ${activeBranch.name}`,
        location: activeBranch.address,
        date: res.date,
        timeSlot: res.timeSlot,
        description: `Table ${res.tableId || 'Waitlist'} for ${res.partySize} guests (${res.seatingArea})`,
      });
    }
    const blob = new Blob([ics], { type: 'text/calendar;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `valmont-${res.id}.ics`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleDownloadStayIcs = (booking: RoomBooking) => {
    const branch = allBranches.find((b) => b.id === booking.branchId) ?? activeBranch;
    const ics = buildStayIcs({
      id: booking.id,
      confirmationCode: booking.confirmationCode,
      roomName: booking.roomName,
      branchName: branch.name,
      location: branch.address,
      checkIn: booking.checkIn,
      checkOut: booking.checkOut,
      guestsCount: booking.guestsCount,
    });
    const blob = new Blob([ics], { type: 'text/calendar;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `valmont-stay-${booking.confirmationCode}.ics`;
    a.click();
    URL.revokeObjectURL(url);
    pushToast({
      title: 'Stay Calendar Invite Downloaded',
      description: `${booking.confirmationCode} (${booking.checkIn} → ${booking.checkOut})`,
      tone: 'success',
    });
  };

  const handleCancelReservation = async (reservationId: string) => {
    setBusyRecordId(reservationId);
    try {
      if (adapterId === 'firebase') {
        const token = await getIdToken();
        if (!token || !user.emailVerified) {
          throw new Error('Verified sign-in required to cancel a reservation.');
        }
        const res = await fetch(`/api/reservations/${encodeURIComponent(reservationId)}`, {
          method: 'PATCH',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({ status: 'cancelled' }),
        });
        if (!res.ok) {
          const err = (await res.json()) as { error?: string };
          throw new Error(err.error || 'Unable to cancel reservation');
        }
      } else {
        await provider.reservations.update(reservationId, { status: 'cancelled' });
      }
      invalidateDomains('reservations');
      pushToast({ title: 'Reservation Cancelled', description: `Booking ${reservationId} updated.`, tone: 'info' });
    } catch (err) {
      pushToast({
        title: 'Cancellation Failed',
        description: err instanceof Error ? err.message : 'Unable to cancel reservation.',
        tone: 'error',
      });
    } finally {
      setBusyRecordId(null);
    }
  };

  const handleCancelOrder = async (orderId: string) => {
    setBusyRecordId(orderId);
    try {
      if (adapterId === 'firebase') {
        const token = await getIdToken();
        if (!token || !user.emailVerified) {
          throw new Error('Verified sign-in required to cancel a dining order.');
        }
        const res = await fetch(`/api/orders/${encodeURIComponent(orderId)}`, {
          method: 'PATCH',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({ status: 'cancelled' }),
        });
        if (!res.ok) {
          const err = (await res.json()) as { error?: string };
          throw new Error(err.error || 'Unable to cancel dining order');
        }
      } else {
        await provider.orders.update(orderId, { status: 'cancelled' });
      }
      invalidateDomains('orders');
      pushToast({ title: 'Order Cancelled', description: `Order ${orderId} updated.`, tone: 'info' });
    } catch (err) {
      pushToast({
        title: 'Order Cancellation Failed',
        description: err instanceof Error ? err.message : 'Unable to cancel dining order.',
        tone: 'error',
      });
    } finally {
      setBusyRecordId(null);
    }
  };

  const handleCancelBooking = async (booking: RoomBooking) => {
    setBusyRecordId(booking.id);
    try {
      if (adapterId === 'firebase') {
        const token = await getIdToken();
        if (!token || !user.emailVerified) {
          throw new Error('Verified sign-in required to cancel a suite stay.');
        }
        const res = await fetch(`/api/bookings/${encodeURIComponent(booking.id)}`, {
          method: 'PATCH',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({ status: 'cancelled' }),
        });
        if (!res.ok) {
          const err = (await res.json()) as { error?: string };
          throw new Error(err.error || 'Unable to cancel suite stay');
        }
      } else {
        await provider.bookings.update(booking.id, { status: 'cancelled' });
      }
      invalidateDomains('bookings');
      pushToast({
        title: 'Suite Stay Cancelled',
        description: `${booking.confirmationCode} released and suite dates reopened.`,
        tone: 'info',
      });
    } catch (err) {
      pushToast({
        title: 'Stay Cancellation Failed',
        description: err instanceof Error ? err.message : 'Unable to cancel suite stay.',
        tone: 'error',
      });
    } finally {
      setBusyRecordId(null);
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

  const handleExecuteImmediateErasure = async () => {
    if (user.id === 'guest' || !user.emailVerified) {
      pushToast({ title: 'Verified Sign-In Required', description: 'Verify your email and sign in to execute GDPR deletion.', tone: 'warning' });
      return;
    }
    setBusyRecordId('gdpr-delete');
    try {
      const token = await getIdToken();
      if (!token) throw new Error('Authentication session expired');
      const res = await fetch('/api/gdpr', {
        method: 'DELETE',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ confirm: true }),
      });
      const json = (await res.json()) as {
        erasedCollections?: string[];
        retainedStatutoryCollections?: string[];
        privacyNote?: string;
        error?: string;
      };
      if (!res.ok) {
        throw new Error(json.error || 'Unable to execute GDPR deletion');
      }
      setErasureResult({
        erasedCollections: json.erasedCollections || [],
        retainedStatutoryCollections: json.retainedStatutoryCollections || [],
        privacyNote: json.privacyNote || 'Mutable personal records removed.',
      });
      setDeleteRequested(true);
      setConfirmImmediateErase(false);
      invalidateDomains('users', 'orders', 'reservations', 'bookings');
      pushToast({
        title: 'Mutable PII Erased (GDPR Art. 17)',
        description: 'Profile removed immediately; DPO confirmation queued.',
        tone: 'info',
      });
    } catch (err) {
      pushToast({
        title: 'Erasure Failed',
        description: err instanceof Error ? err.message : 'Unable to execute deletion.',
        tone: 'error',
      });
    } finally {
      setBusyRecordId(null);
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
                {user.id === 'guest' ? 'Guest' : loyalty.tier}
              </p>
            </div>
            <div className="rounded-xl bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-800 p-5">
              <p className="text-xs text-stone-500">Available Points</p>
              <p className="font-mono tabular-nums text-2xl font-semibold mt-1">
                {user.id === 'guest' ? '0' : loyalty.totalPoints.toLocaleString()}
              </p>
            </div>
            <div className="rounded-xl bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-800 p-5">
              <p className="text-xs text-stone-500">Saved Favorites</p>
              <p className="font-mono tabular-nums text-2xl font-semibold mt-1">{favoriteDishIds.length} Dishes</p>
            </div>
          </div>

          <div className="rounded-xl bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-800 p-5 space-y-3 text-xs">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="font-display text-xl font-semibold">
                {t('account.loyaltyProgress', 'Loyalty Tier & Privileges')}
              </h3>
              <span className="font-mono tabular-nums text-stone-500">
                {loyalty.nextTier
                  ? `${loyalty.pointsToNextTier.toLocaleString()} pts to ${loyalty.nextTier}`
                  : 'Highest House Tier Unlocked'}
              </span>
            </div>
            <div
              className="w-full h-2 rounded-full bg-stone-100 dark:bg-stone-800 overflow-hidden"
              role="progressbar"
              aria-valuenow={user.id === 'guest' ? 0 : loyalty.progressPercent}
              aria-valuemin={0}
              aria-valuemax={100}
              aria-label="Loyalty tier progression"
            >
              <div
                className="h-full bg-[var(--mv-accent)] transition-all duration-300"
                style={{ width: `${user.id === 'guest' ? 0 : loyalty.progressPercent}%` }}
              />
            </div>
            <div className="grid grid-cols-3 gap-3 pt-1 text-[11px] text-stone-500">
              <div>
                <span>Member Baseline</span>
                <p className="font-mono tabular-nums font-semibold text-stone-800 dark:text-stone-200">
                  {user.id === 'guest' ? '0' : loyalty.basePoints.toLocaleString()} pts
                </p>
              </div>
              <div>
                <span>Dining Earned</span>
                <p className="font-mono tabular-nums font-semibold text-stone-800 dark:text-stone-200">
                  {user.id === 'guest' ? '0' : loyalty.diningPoints.toLocaleString()} pts
                </p>
              </div>
              <div>
                <span>Suite Stays Earned</span>
                <p className="font-mono tabular-nums font-semibold text-stone-800 dark:text-stone-200">
                  {user.id === 'guest' ? '0' : loyalty.stayPoints.toLocaleString()} pts
                </p>
              </div>
            </div>
            <ul className="border-t border-stone-100 dark:border-stone-800 pt-2.5 space-y-1 text-stone-600 dark:text-stone-300">
              {loyalty.perks.map((perk) => (
                <li key={perk} className="flex items-center gap-2">
                  <CheckCircle2 className="w-3.5 h-3.5 text-[var(--mv-accent)] shrink-0" aria-hidden="true" />
                  <span>{perk}</span>
                </li>
              ))}
            </ul>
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
                    <div key={addr.id} className="flex items-center justify-between gap-2 border-b border-stone-100 dark:border-stone-800 py-1.5">
                      <div>
                        <span className="font-medium">{addr.label}</span>
                        <span className="text-stone-500 ms-2">{addr.line1}, {addr.city} {addr.postalCode}</span>
                      </div>
                      <button
                        type="button"
                        disabled={busyRecordId === addr.id}
                        onClick={() => void handleRemoveAddress(addr.id)}
                        aria-label={`Remove address ${addr.label}`}
                        className="text-red-600 dark:text-red-400 hover:underline disabled:opacity-40 shrink-0"
                      >
                        Remove
                      </button>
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
          <h3 className="font-display text-lg font-semibold">{t('account.ordersTitle', 'Dining Orders')} ({orders.length})</h3>
          {ordersLoading ? (
            <p className="text-stone-400">Loading dining orders...</p>
          ) : orders.length === 0 ? (
            <p className="text-stone-500">
              {user.id === 'guest' ? 'Sign in to view dining orders linked to your profile.' : 'No dining orders recorded yet.'}
            </p>
          ) : (
            orders.map((o) => {
              const cancellable = canGuestCancelOrder(o.status);
              return (
                <div key={o.id} className="border-t border-stone-100 dark:border-stone-800 pt-2.5 flex items-start justify-between gap-2">
                  <div>
                    <p className="font-medium">{o.id}</p>
                    <p className="text-stone-500 capitalize">{o.status} · {o.channel.replace('_', ' ')}</p>
                  </div>
                  <div className="flex flex-col items-end gap-1.5 shrink-0">
                    <span className="font-mono tabular-nums font-semibold">{money(o.totalCents)}</span>
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => setActiveInvoice({ kind: 'order', record: o })}
                        className="inline-flex items-center gap-1 rounded border border-stone-300 dark:border-stone-700 px-2 py-1 hover:bg-stone-100 dark:hover:bg-stone-800"
                      >
                        <FileText className="w-3 h-3" aria-hidden="true" />
                        {t('account.receipt', 'Receipt')}
                      </button>
                      {cancellable && (
                        <button
                          type="button"
                          disabled={busyRecordId === o.id}
                          onClick={() => void handleCancelOrder(o.id)}
                          className="inline-flex items-center gap-1 rounded border border-red-300 dark:border-red-900 text-red-700 dark:text-red-400 px-2 py-1 hover:bg-red-50 dark:hover:bg-red-950/30 disabled:opacity-40"
                        >
                          <XCircle className="w-3 h-3" aria-hidden="true" />
                          {busyRecordId === o.id
                            ? t('account.cancelling', 'Cancelling...')
                            : t('account.cancelOrder', 'Cancel Order')}
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </div>

        <div className="rounded-xl bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-800 p-5 space-y-3">
          <h3 className="font-display text-lg font-semibold">{t('account.reservationsTitle', 'Table Reservations')} ({reservations.length})</h3>
          {reservationsLoading ? (
            <p className="text-stone-400">Loading table reservations...</p>
          ) : reservations.length === 0 ? (
            <p className="text-stone-500">
              {user.id === 'guest' ? 'Sign in to view reservations linked to your account.' : 'No table reservations recorded yet.'}
            </p>
          ) : (
            reservations.map((r) => {
              const cancellable = r.status === 'confirmed' || r.status === 'waitlist';
              return (
                <div key={r.id} className="border-t border-stone-100 dark:border-stone-800 pt-2.5 flex items-start justify-between gap-2">
                  <div>
                    <p className="font-medium">{r.id} · {r.date} {r.timeSlot}</p>
                    <p className="text-stone-500 capitalize">{r.partySize} guests · {r.seatingArea} · {r.status}</p>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => void handleDownloadIcs(r)}
                      aria-label={`Download calendar invite for ${r.id}`}
                      className="inline-flex items-center gap-1 rounded border border-stone-300 dark:border-stone-700 px-2 py-1 hover:bg-stone-100 dark:hover:bg-stone-800"
                    >
                      <Download className="w-3 h-3" aria-hidden="true" />
                      .ICS
                    </button>
                    {cancellable && (
                      <button
                        type="button"
                        disabled={busyRecordId === r.id}
                        onClick={() => void handleCancelReservation(r.id)}
                        className="inline-flex items-center gap-1 rounded border border-red-300 dark:border-red-900 text-red-700 dark:text-red-400 px-2 py-1 hover:bg-red-50 dark:hover:bg-red-950/30 disabled:opacity-40"
                      >
                        <XCircle className="w-3 h-3" aria-hidden="true" />
                        {busyRecordId === r.id ? '...' : 'Cancel'}
                      </button>
                    )}
                  </div>
                </div>
              );
            })
          )}
        </div>

        <div className="rounded-xl bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-800 p-5 space-y-3">
          <h3 className="font-display text-lg font-semibold">{t('account.staysTitle', 'Suite Stays')} ({bookings.length})</h3>
          {bookingsLoading ? (
            <p className="text-stone-400">Loading suite stays...</p>
          ) : bookings.length === 0 ? (
            <p className="text-stone-500">
              {user.id === 'guest' ? 'Sign in to inspect your upcoming or past suite stays.' : 'No suite stays booked yet.'}
            </p>
          ) : (
            bookings.map((b) => (
              <div key={b.id} className="border-t border-stone-100 dark:border-stone-800 pt-2.5 flex items-start justify-between gap-2">
                <div>
                  <p className="font-medium">{b.confirmationCode} · {b.roomName}</p>
                  <p className="text-stone-500">
                    {b.checkIn} → {b.checkOut} · <span className="capitalize">{b.status.replace('_', ' ')}</span>
                  </p>
                </div>
                <div className="flex flex-col items-end gap-1.5 shrink-0">
                  <span className="font-mono tabular-nums font-semibold">{money(b.totalCents)}</span>
                  <div className="flex flex-wrap items-center justify-end gap-1.5">
                    <button
                      type="button"
                      onClick={() => handleDownloadStayIcs(b)}
                      aria-label={`Download stay calendar invite for ${b.confirmationCode}`}
                      className="inline-flex items-center gap-1 rounded border border-stone-300 dark:border-stone-700 px-2 py-1 hover:bg-stone-100 dark:hover:bg-stone-800"
                    >
                      <Download className="w-3 h-3" aria-hidden="true" />
                      .ICS
                    </button>
                    <button
                      type="button"
                      onClick={() => setActiveInvoice({ kind: 'stay', record: b })}
                      className="inline-flex items-center gap-1 rounded border border-stone-300 dark:border-stone-700 px-2 py-1 hover:bg-stone-100 dark:hover:bg-stone-800"
                    >
                      <FileText className="w-3 h-3" aria-hidden="true" />
                      {t('account.taxFolio', 'Tax Folio')}
                    </button>
                    {b.status === 'confirmed' && (
                      <button
                        type="button"
                        disabled={busyRecordId === b.id}
                        onClick={() => void handleCancelBooking(b)}
                        className="inline-flex items-center gap-1 rounded border border-red-300 dark:border-red-900 text-red-700 dark:text-red-400 px-2 py-1 hover:bg-red-50 dark:hover:bg-red-950/30 disabled:opacity-40"
                      >
                        <XCircle className="w-3 h-3" aria-hidden="true" />
                        {busyRecordId === b.id ? 'Cancelling...' : 'Cancel Stay'}
                      </button>
                    )}
                  </div>
                </div>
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
          <div className="flex flex-wrap items-center gap-2">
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
              className="inline-flex items-center gap-1.5 rounded-lg border border-stone-300 dark:border-stone-700 px-3 py-1.5 text-xs font-medium disabled:opacity-50"
            >
              {deleteRequested ? 'Deletion Queued' : 'Log DPO Request'}
            </button>
            <button
              type="button"
              disabled={erasureResult !== null}
              onClick={() => setConfirmImmediateErase((v) => !v)}
              className="inline-flex items-center gap-1.5 rounded-lg border border-red-300 dark:border-red-900 text-red-700 dark:text-red-400 px-3 py-1.5 text-xs font-medium disabled:opacity-50"
            >
              <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
              {erasureResult ? 'Profile Erased' : 'Erase My Data Now'}
            </button>
          </div>
        </div>
        {confirmImmediateErase && !erasureResult && (
          <div className="rounded-lg border border-red-300 dark:border-red-900 bg-red-50/60 dark:bg-red-950/30 p-4 text-xs space-y-3">
            <p className="font-semibold text-red-900 dark:text-red-200">
              Confirm Immediate GDPR Article 17 Erasure
            </p>
            <p className="text-stone-700 dark:text-stone-300 leading-relaxed">
              This immediately deletes your mutable guest profile, saved addresses, and saved bundle quotes, while retaining statutory hospitality invoices (orders, suite folios, payments) under Article 17(3)(b).
            </p>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                disabled={busyRecordId === 'gdpr-delete'}
                onClick={() => void handleExecuteImmediateErasure()}
                className="rounded-md bg-red-700 text-white px-3 py-1.5 font-medium hover:bg-red-800 disabled:opacity-50"
              >
                {busyRecordId === 'gdpr-delete' ? 'Erasing...' : 'Confirm & Erase Now'}
              </button>
              <button
                type="button"
                onClick={() => setConfirmImmediateErase(false)}
                className="rounded-md border border-stone-300 dark:border-stone-700 px-3 py-1.5 font-medium"
              >
                Cancel
              </button>
            </div>
          </div>
        )}
        {erasureResult && (
          <div className="rounded-lg border border-emerald-300 dark:border-emerald-900 bg-emerald-50/50 dark:bg-emerald-950/20 p-4 text-xs space-y-1.5">
            <p className="font-semibold text-emerald-800 dark:text-emerald-300">
              GDPR Erasure Executed ({erasureResult.erasedCollections.join(', ')})
            </p>
            <p className="text-stone-600 dark:text-stone-300">{erasureResult.privacyNote}</p>
            <p className="font-mono text-[11px] text-stone-500">
              Retained statutory collections: {erasureResult.retainedStatutoryCollections.join(', ')}
            </p>
          </div>
        )}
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

      {activeInvoice && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-xs p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Hospitality Tax Invoice and Folio"
        >
          <div className="w-full max-w-xl rounded-xl bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-800 shadow-2xl overflow-hidden text-xs">
            <div className="flex items-center justify-between px-6 py-4 border-b border-stone-200 dark:border-stone-800">
              <div>
                <p className="font-mono text-[11px] text-stone-500">
                  {buildInvoiceNumber(
                    activeInvoice.record.id,
                    activeInvoice.record.createdAt
                  )}
                </p>
                <h2 className="font-display text-2xl font-semibold">
                  {activeInvoice.kind === 'order' ? 'Dining Tax Receipt' : 'Suite Stay Tax Folio'}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setActiveInvoice(null)}
                aria-label="Close invoice"
                className="p-2 rounded-lg hover:bg-stone-100 dark:hover:bg-stone-800"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-6 space-y-5 max-h-[75vh] overflow-y-auto">
              {(() => {
                const branch =
                  allBranches.find((b) => b.id === activeInvoice.record.branchId) ?? activeBranch;
                const createdDate = activeInvoice.record.createdAt.slice(0, 10);
                if (activeInvoice.kind === 'order') {
                  const order = activeInvoice.record;
                  return (
                    <>
                      <div className="flex flex-wrap justify-between gap-4 border-b border-stone-200 dark:border-stone-800 pb-4">
                        <div>
                          <p className="font-semibold">Maison Valmont · {branch.name}</p>
                          <p className="text-stone-500">{branch.address}</p>
                          <p className="text-stone-500 font-mono">{branch.phone}</p>
                        </div>
                        <div className="text-end">
                          <p className="font-semibold">{order.customerName}</p>
                          {order.customerEmail && <p className="text-stone-500">{order.customerEmail}</p>}
                          <p className="text-stone-500 font-mono">
                            Date: {createdDate} · {order.channel.replace('_', ' ').toUpperCase()}
                          </p>
                        </div>
                      </div>

                      <div className="space-y-2">
                        <p className="font-semibold text-stone-500 uppercase tracking-wider text-[11px]">
                          Itemized Charges
                        </p>
                        {order.items.map((line, i) => (
                          <div key={`${line.menuItemId}-${i}`} className="flex justify-between gap-2 py-1 border-b border-stone-100 dark:border-stone-800">
                            <span>
                              {line.quantity}× {line.name}
                              {line.variantLabel ? ` (${line.variantLabel})` : ''}
                            </span>
                            <span className="font-mono tabular-nums">
                              {money(line.unitPriceCents * line.quantity)}
                            </span>
                          </div>
                        ))}
                      </div>

                      <div className="space-y-1.5 border-t border-stone-200 dark:border-stone-800 pt-3">
                        <div className="flex justify-between text-stone-600 dark:text-stone-400">
                          <span>Subtotal</span>
                          <span className="font-mono tabular-nums">{money(order.subtotalCents)}</span>
                        </div>
                        {order.discountCents > 0 && (
                          <div className="flex justify-between text-emerald-700 dark:text-emerald-400">
                            <span>
                              Privilege / Voucher {order.promoCode ? `(${order.promoCode})` : ''}
                            </span>
                            <span className="font-mono tabular-nums">-{money(order.discountCents)}</span>
                          </div>
                        )}
                        <div className="flex justify-between text-stone-600 dark:text-stone-400">
                          <span>Hospitality VAT</span>
                          <span className="font-mono tabular-nums">{money(order.taxCents)}</span>
                        </div>
                        {order.tipCents > 0 && (
                          <div className="flex justify-between text-stone-600 dark:text-stone-400">
                            <span>Gratuity</span>
                            <span className="font-mono tabular-nums">{money(order.tipCents)}</span>
                          </div>
                        )}
                        <div className="flex justify-between font-semibold text-sm pt-2 border-t border-stone-200 dark:border-stone-800">
                          <span>Total Settled ({order.paymentMethod.toUpperCase()})</span>
                          <span className="font-mono tabular-nums">{money(order.totalCents)}</span>
                        </div>
                      </div>
                    </>
                  );
                }

                const stay = activeInvoice.record;
                return (
                  <>
                    <div className="flex flex-wrap justify-between gap-4 border-b border-stone-200 dark:border-stone-800 pb-4">
                      <div>
                        <p className="font-semibold">Maison Valmont · {branch.name}</p>
                        <p className="text-stone-500">{branch.address}</p>
                        <p className="text-stone-500 font-mono">{branch.phone}</p>
                      </div>
                      <div className="text-end">
                        <p className="font-semibold">{stay.guestName}</p>
                        <p className="text-stone-500">{stay.guestEmail}</p>
                        <p className="text-stone-500 font-mono">
                          Ref: {stay.confirmationCode} · {stay.checkIn} → {stay.checkOut}
                        </p>
                      </div>
                    </div>

                    <div className="space-y-2">
                      <p className="font-semibold text-stone-500 uppercase tracking-wider text-[11px]">
                        Folio Breakdown ({stay.roomName})
                      </p>
                      {stay.folio.length > 0 ? (
                        stay.folio.map((entry) => (
                          <div key={entry.id} className="flex justify-between gap-2 py-1 border-b border-stone-100 dark:border-stone-800">
                            <span>
                              {entry.description}{' '}
                              <span className="text-stone-400 font-mono">({entry.date})</span>
                            </span>
                            <span className="font-mono tabular-nums">{money(entry.amountCents)}</span>
                          </div>
                        ))
                      ) : (
                        <div className="flex justify-between gap-2 py-1 border-b border-stone-100 dark:border-stone-800">
                          <span>{stay.roomName} ({stay.guestsCount} guests)</span>
                          <span className="font-mono tabular-nums">{money(stay.subtotalCents)}</span>
                        </div>
                      )}
                    </div>

                    <div className="space-y-1.5 border-t border-stone-200 dark:border-stone-800 pt-3">
                      <div className="flex justify-between text-stone-600 dark:text-stone-400">
                        <span>Net Stay &amp; Extras</span>
                        <span className="font-mono tabular-nums">{money(stay.subtotalCents)}</span>
                      </div>
                      <div className="flex justify-between text-stone-600 dark:text-stone-400">
                        <span>City &amp; Hospitality VAT</span>
                        <span className="font-mono tabular-nums">{money(stay.taxesCents)}</span>
                      </div>
                      <div className="flex justify-between font-semibold text-sm pt-2 border-t border-stone-200 dark:border-stone-800">
                        <span>Folio Total</span>
                        <span className="font-mono tabular-nums">{money(stay.totalCents)}</span>
                      </div>
                    </div>
                  </>
                );
              })()}
            </div>

            <div className="px-6 py-4 border-t border-stone-200 dark:border-stone-800 bg-stone-50 dark:bg-stone-950/60 flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => window.print()}
                className="inline-flex items-center gap-1.5 rounded-lg bg-[var(--mv-accent)] text-white px-3.5 py-2 font-medium hover:opacity-90"
              >
                <Printer className="w-3.5 h-3.5" aria-hidden="true" />
                Print / Save PDF
              </button>
              <button
                type="button"
                onClick={() => setActiveInvoice(null)}
                className="rounded-lg border border-stone-300 dark:border-stone-700 px-3.5 py-2 font-medium"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
