'use client';
/*
 * Copyright (c) [YEAR] [OWNER_LEGAL_NAME]. All rights reserved.
 * Licensed under the Proprietary Commercial License (SEE LICENSE IN LICENSE).
 */

import React, { useEffect, useState } from 'react';
import { Printer } from 'lucide-react';
import { useDomainQuery, usePlatformData } from '../../shared/api/dal/PlatformDataProvider';
import { useI18n } from '../../shared/i18n/I18nProvider';
import { useAuth } from '../../shared/api/auth/AuthProvider';
import { Room, RoomBooking, TenantSettings, UserProfile } from '../../shared/api/contracts/schemas';
import { maskEmail, maskPhone } from '../../shared/api/security/security';
import {
  applyFolioCharge,
  generateRecordId,
  type FolioEntryCategory,
} from '../../shared/lib/hospitality-math';

export function HotelOperationsPanel() {
  const { branchId, tenantId, adapterId, provider, invalidateDomains, pushToast } = usePlatformData();
  const { currency, money, t } = useI18n();
  const { user, hasPermission, startImpersonation, getIdToken } = useAuth();

  const { data: rooms, loading: roomsLoading } = useDomainQuery<Room>('rooms', { branchId });
  const { data: bookings, loading: bookingsLoading } = useDomainQuery<RoomBooking>('bookings', { branchId });
  const { data: users, loading: usersLoading } = useDomainQuery<UserProfile>('users');
  const { data: settingsList } = useDomainQuery<TenantSettings & { id: string; channelSync?: Record<string, boolean> }>('settings');

  const [subTab, setSubTab] = useState<'rack' | 'frontdesk' | 'housekeeping' | 'rates' | 'crm'>('rack');
  const [selectedFolioId, setSelectedFolioId] = useState<string | null>(null);
  const [refundPaymentIntentId, setRefundPaymentIntentId] = useState('');
  const [refundSubmitting, setRefundSubmitting] = useState(false);
  const [bookingBusyId, setBookingBusyId] = useState<string | null>(null);
  const [chargeCategory, setChargeCategory] = useState<FolioEntryCategory>('dining');
  const [chargeDescription, setChargeDescription] = useState('');
  const [chargeAmount, setChargeAmount] = useState('45');
  const [postingCharge, setPostingCharge] = useState(false);
  const [channelSync, setChannelSync] = useState({
    bookingCom: true,
    expedia: true,
    airbnbLuxe: false,
  });

  const savedChannelSync = settingsList.find((s) => s.id === tenantId || s.tenantId === tenantId)?.channelSync;
  useEffect(() => {
    if (!savedChannelSync) return;
    queueMicrotask(() => {
      setChannelSync((prev) => ({
        bookingCom: typeof savedChannelSync.bookingCom === 'boolean' ? savedChannelSync.bookingCom : prev.bookingCom,
        expedia: typeof savedChannelSync.expedia === 'boolean' ? savedChannelSync.expedia : prev.expedia,
        airbnbLuxe: typeof savedChannelSync.airbnbLuxe === 'boolean' ? savedChannelSync.airbnbLuxe : prev.airbnbLuxe,
      }));
    });
  }, [savedChannelSync]);

  const selectedFolio = selectedFolioId ? bookings.find((b) => b.id === selectedFolioId) ?? null : null;

  const canUnmaskPii = hasPermission('crm', 'pii_unmasked', branchId);
  const canWriteRooms = hasPermission('rooms', 'write', branchId);

  const logAdminAction = (action: string, resource: string) => {
    if (user.id === 'guest') return;
    void provider.auditLogs.create({
      actorEmail: user.email,
      actorRole: user.role,
      action,
      resource,
      branchId,
      timestamp: new Date().toISOString(),
    });
  };

  const handleChannelSyncChange = async (ch: 'bookingCom' | 'expedia' | 'airbnbLuxe', checked: boolean) => {
    const next = { ...channelSync, [ch]: checked };
    setChannelSync(next);
    try {
      await provider.settings.update(tenantId, { channelSync: next } as Partial<TenantSettings & { id: string }>);
      logAdminAction('OTA_CHANNEL_UPDATE', `channel:${ch}=${checked}`);
      invalidateDomains('settings');
      pushToast({ title: 'Channel Sync Saved', description: `${ch} ${checked ? 'enabled' : 'paused'}.`, tone: 'success' });
    } catch (err) {
      pushToast({ title: 'Failed to Update Channel', description: err instanceof Error ? err.message : 'Error', tone: 'error' });
    }
  };

  const handleBookingStatusTransition = async (
    booking: RoomBooking,
    nextStatus: 'checked_in' | 'checked_out' | 'cancelled'
  ) => {
    setBookingBusyId(booking.id);
    try {
      if (adapterId === 'firebase') {
        const token = await getIdToken();
        if (!token) {
          throw new Error('Verified staff session required to update booking status.');
        }
        const res = await fetch(`/api/bookings/${encodeURIComponent(booking.id)}`, {
          method: 'PATCH',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({ status: nextStatus }),
        });
        if (!res.ok) {
          const err = (await res.json()) as { error?: string };
          throw new Error(err.error || 'Unable to update booking status');
        }
      } else {
        await provider.bookings.update(booking.id, { status: nextStatus });
      }
      logAdminAction(
        nextStatus === 'cancelled' ? 'BOOKING_CANCELLED' : 'BOOKING_STATUS_UPDATE',
        `${booking.confirmationCode}:${nextStatus}`
      );
      invalidateDomains('bookings');
      pushToast({
        title: `${booking.confirmationCode} → ${nextStatus.replace('_', ' ')}`,
        tone: nextStatus === 'cancelled' ? 'info' : 'success',
      });
    } catch (err) {
      pushToast({
        title: 'Booking Update Failed',
        description: err instanceof Error ? err.message : 'Unable to update booking status',
        tone: 'error',
      });
    } finally {
      setBookingBusyId(null);
    }
  };

  const handlePartialRefund = async () => {
    if (!selectedFolio) return;
    const refundCents = Math.min(selectedFolio.totalCents, Math.max(5000, Math.round(selectedFolio.totalCents * 0.2)));
    if (refundCents <= 0) {
      pushToast({ title: 'No Refundable Balance', tone: 'warning' });
      return;
    }

    const pi = refundPaymentIntentId.trim();
    if (adapterId !== 'mock' && !/^pi_[a-zA-Z0-9_]+$/.test(pi)) {
      pushToast({
        title: 'PaymentIntent ID Required',
        description: 'Enter the Stripe PaymentIntent ID (starting with pi_) to refund via Stripe.',
        tone: 'warning',
      });
      return;
    }

    setRefundSubmitting(true);
    try {
      let refundId = generateRecordId('REF');
      let serverPersisted = false;

      if (adapterId !== 'mock') {
        const token = await getIdToken();
        if (!token) throw new Error('Verified staff session required to issue refunds.');
        const res = await fetch('/api/payments/refund', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({
            referenceId: selectedFolio.confirmationCode,
            branchId,
            amountCents: refundCents,
            currency,
            reason: `Guest folio partial adjustment (${selectedFolio.confirmationCode})`,
            paymentIntentId: pi,
          }),
        });
        if (!res.ok) {
          const err = (await res.json()) as { error?: string };
          throw new Error(err.error || 'Refund API rejected request');
        }
        const refundData = (await res.json()) as { refundId?: string; persistedPaymentId?: string | null };
        refundId = refundData.refundId || refundId;
        serverPersisted = Boolean(refundData.persistedPaymentId);
      }

      const applied = applyFolioCharge(selectedFolio.folio, selectedFolio.totalCents, {
        description: 'Partial Refund Adjustment',
        amountCents: -refundCents,
        category: 'payment',
        date: new Date().toISOString().slice(0, 10),
      });

      const persistFolioUpdate = async () => {
        if (adapterId === 'firebase') {
          const token = await getIdToken();
          if (!token) throw new Error('Verified staff session required to update booking folio.');
          const res = await fetch(`/api/bookings/${encodeURIComponent(selectedFolio.id)}`, {
            method: 'PATCH',
            headers: {
              'Content-Type': 'application/json',
              Authorization: `Bearer ${token}`,
            },
            body: JSON.stringify({
              addCharge: {
                description: `Partial Refund Adjustment (${refundId})`,
                amountCents: -refundCents,
                category: 'payment',
              },
            }),
          });
          if (!res.ok) {
            const err = (await res.json()) as { error?: string };
            throw new Error(err.error || 'Unable to update guest folio');
          }
          return;
        }
        await provider.bookings.update(selectedFolio.id, {
          totalCents: applied.nextTotalCents,
          folio: applied.nextFolio,
        });
      };

      await Promise.all([
        ...(serverPersisted
          ? []
          : [
              provider.payments.create({
                referenceId: selectedFolio.confirmationCode,
                provider: 'stripe',
                type: 'refund',
                amountCents: refundCents,
                currency,
                status: 'refunded',
                threeDsVerified: true,
                vatCents: 0,
                createdAt: new Date().toISOString(),
              }),
            ]),
        persistFolioUpdate(),
      ]);
      logAdminAction('FOLIO_PARTIAL_REFUND', `${selectedFolio.confirmationCode}:${refundCents}`);
      setRefundPaymentIntentId('');
      invalidateDomains('bookings', 'payments');
      pushToast({
        title: 'Partial Refund Processed',
        description: `${money(refundCents)} refunded on ${selectedFolio.confirmationCode}.`,
        tone: 'success',
      });
    } catch (err) {
      pushToast({
        title: 'Refund Failed',
        description: err instanceof Error ? err.message : 'Unable to process refund',
        tone: 'error',
      });
    } finally {
      setRefundSubmitting(false);
    }
  };

  const handlePostFolioCharge = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedFolio) return;
    const rawAmount = Number(chargeAmount);
    const amountCents = Math.round(rawAmount * 100);
    if (!chargeDescription.trim() || !Number.isFinite(amountCents) || amountCents === 0) {
      pushToast({
        title: 'Invalid Charge',
        description: 'Enter a description and non-zero amount.',
        tone: 'warning',
      });
      return;
    }

    const signedAmountCents = chargeCategory === 'payment' ? -Math.abs(amountCents) : Math.abs(amountCents);
    setPostingCharge(true);
    try {
      if (adapterId === 'firebase') {
        const token = await getIdToken();
        if (!token) throw new Error('Verified staff session required to post folio charges.');
        const res = await fetch(`/api/bookings/${encodeURIComponent(selectedFolio.id)}`, {
          method: 'PATCH',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({
            addCharge: {
              description: chargeDescription.trim(),
              amountCents: signedAmountCents,
              category: chargeCategory,
            },
          }),
        });
        if (!res.ok) {
          const err = (await res.json()) as { error?: string };
          throw new Error(err.error || 'Unable to post folio charge');
        }
      } else {
        const applied = applyFolioCharge(selectedFolio.folio, selectedFolio.totalCents, {
          description: chargeDescription.trim(),
          amountCents: signedAmountCents,
          category: chargeCategory,
        });
        await provider.bookings.update(selectedFolio.id, {
          totalCents: applied.nextTotalCents,
          folio: applied.nextFolio,
        });
      }
      logAdminAction(
        'FOLIO_CHARGE_POSTED',
        `${selectedFolio.confirmationCode}:${chargeCategory}:${signedAmountCents}`
      );
      setChargeDescription('');
      invalidateDomains('bookings');
      pushToast({
        title: 'Folio Entry Posted',
        description: `${chargeDescription.trim()} (${money(signedAmountCents)})`,
        tone: 'success',
      });
    } catch (err) {
      pushToast({
        title: 'Folio Posting Failed',
        description: err instanceof Error ? err.message : 'Unable to post charge',
        tone: 'error',
      });
    } finally {
      setPostingCharge(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="font-display text-2xl font-semibold">Hotel Operations, PMS & Revenue Yield</h2>
        <div className="flex flex-wrap gap-1 p-1 rounded-lg bg-stone-100 dark:bg-stone-800 text-xs">
          {(
            [
              { id: 'rack', label: 'Room Rack' },
              { id: 'frontdesk', label: 'Front Desk & Folios' },
              { id: 'housekeeping', label: 'Housekeeping' },
              { id: 'rates', label: 'Rates & Channels' },
              { id: 'crm', label: 'Guest CRM' },
            ] as const
          ).map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setSubTab(t.id)}
              className={`px-3 py-1.5 rounded-md font-medium whitespace-nowrap ${
                subTab === t.id ? 'bg-white dark:bg-stone-900 shadow-xs' : 'text-stone-500'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>
      </div>

      {/* Room-Rack Timeline Calendar */}
      {subTab === 'rack' && (
        <div className="rounded-xl bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-800 overflow-x-auto">
          {roomsLoading ? (
            <div className="p-6 text-xs text-stone-400">Loading room rack...</div>
          ) : rooms.length === 0 ? (
            <div className="p-6 text-xs text-stone-500">No rooms configured for this branch.</div>
          ) : (
            <table className="w-full text-xs text-start">
              <thead className="border-b border-stone-200 dark:border-stone-800 text-stone-500">
                <tr>
                  <th className="py-3 px-4">Suite / Room</th>
                  <th className="py-3 px-3">Dec 01–04</th>
                  <th className="py-3 px-3">Dec 05–08</th>
                  <th className="py-3 px-3">Dec 09–12</th>
                  <th className="py-3 px-4 text-end">Housekeeping</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-100 dark:divide-stone-800">
                {rooms.map((room) => {
                  const stay = bookings.find((b) => b.roomId === room.id && b.status !== 'cancelled');
                  return (
                    <tr key={room.id}>
                      <td className="py-3 px-4 font-medium">
                        #{room.roomNumber} · {room.name}
                      </td>
                      <td className="py-3 px-3">
                        {stay && stay.checkIn <= '2026-12-04' ? (
                          <span className="inline-block rounded bg-[var(--mv-accent)] text-white px-2 py-0.5 font-mono">
                            {stay.guestName} ({stay.status})
                          </span>
                        ) : (
                          <span className="text-stone-400">Open</span>
                        )}
                      </td>
                      <td className="py-3 px-3">
                        {stay && stay.checkIn >= '2026-12-05' && stay.checkIn <= '2026-12-08' ? (
                          <span className="inline-block rounded bg-[var(--mv-accent-secondary)] text-white px-2 py-0.5 font-mono">
                            {stay.guestName}
                          </span>
                        ) : (
                          <span className="text-stone-400">Open</span>
                        )}
                      </td>
                      <td className="py-3 px-3">
                        {stay && stay.checkIn >= '2026-12-09' ? (
                          <span className="inline-block rounded bg-stone-700 text-white px-2 py-0.5 font-mono">
                            {stay.guestName}
                          </span>
                        ) : (
                          <span className="text-stone-400">Open</span>
                        )}
                      </td>
                      <td className="py-3 px-4 text-end capitalize font-mono">{room.housekeepingStatus}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </div>
      )}

      {/* Front Desk Check-In / Check-Out & Folio Viewer */}
      {subTab === 'frontdesk' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 text-xs">
          <div className="lg:col-span-7 rounded-xl bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-800 p-4 space-y-3">
            <h3 className="font-semibold text-sm">Arrivals, In-House & Group Bookings</h3>
            {bookingsLoading ? (
              <p className="text-stone-400">Loading bookings...</p>
            ) : bookings.length === 0 ? (
              <p className="text-stone-500">No suite bookings recorded for this branch.</p>
            ) : (
              bookings.map((b) => {
                const isTerminal = b.status === 'checked_out' || b.status === 'cancelled';
                const isBusy = bookingBusyId === b.id;
                return (
                  <div key={b.id} className="border-t border-stone-100 dark:border-stone-800 pt-3 flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <p className="font-semibold">{b.confirmationCode} · {b.guestName}</p>
                      <p className="text-stone-500">
                        {b.roomName} · {b.checkIn} → {b.checkOut} ·{' '}
                        <span className="capitalize">{b.status.replace('_', ' ')}</span>
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => setSelectedFolioId(b.id)}
                        className="rounded border border-stone-300 dark:border-stone-700 px-2.5 py-1 hover:bg-stone-100 dark:hover:bg-stone-800"
                      >
                        Folio
                      </button>
                      {b.status === 'confirmed' && (
                        <>
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => void handleBookingStatusTransition(b, 'checked_in')}
                            className="rounded bg-[var(--mv-accent)] text-white px-2.5 py-1 font-medium disabled:opacity-40"
                          >
                            {isBusy ? 'Updating...' : 'Check In'}
                          </button>
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => void handleBookingStatusTransition(b, 'cancelled')}
                            className="rounded border border-red-300 dark:border-red-900 text-red-700 dark:text-red-400 px-2.5 py-1 hover:bg-red-50 dark:hover:bg-red-950/30 disabled:opacity-40"
                          >
                            Cancel Stay
                          </button>
                        </>
                      )}
                      {b.status === 'checked_in' && (
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => void handleBookingStatusTransition(b, 'checked_out')}
                          className="rounded bg-[var(--mv-accent)] text-white px-2.5 py-1 font-medium disabled:opacity-40"
                        >
                          {isBusy ? 'Updating...' : 'Check Out'}
                        </button>
                      )}
                      {isTerminal && (
                        <span className="font-mono text-[11px] uppercase tracking-wide px-2.5 py-1 rounded bg-stone-100 dark:bg-stone-800 text-stone-500">
                          {b.status.replace('_', ' ')}
                        </span>
                      )}
                    </div>
                  </div>
                );
              })
            )}
          </div>

          <div className="lg:col-span-5 rounded-xl bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-800 p-4 space-y-4">
            <div className="flex items-center justify-between gap-2">
              <h3 className="font-semibold text-sm">Guest Folio & VAT Invoice</h3>
              {selectedFolio && (
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="inline-flex items-center gap-1.5 rounded border border-stone-300 dark:border-stone-700 px-2.5 py-1 text-xs hover:bg-stone-100 dark:hover:bg-stone-800"
                >
                  <Printer className="w-3.5 h-3.5" aria-hidden="true" />
                  {t('admin.printFolio', 'Print Folio')}
                </button>
              )}
            </div>
            {selectedFolio ? (
              <div className="space-y-3">
                <p className="font-mono text-stone-500">{selectedFolio.confirmationCode} · {selectedFolio.guestName}</p>
                <div className="divide-y divide-stone-100 dark:divide-stone-800">
                  {selectedFolio.folio.map((line) => (
                    <div key={line.id} className="py-2 flex justify-between gap-3">
                      <span className="min-w-0 truncate">
                        {line.description}
                        <span className="ms-1.5 text-[10px] uppercase text-stone-400 font-mono">
                          {line.category}
                        </span>
                      </span>
                      <span className="font-mono tabular-nums shrink-0">{money(line.amountCents)}</span>
                    </div>
                  ))}
                </div>
                <div className="border-t border-stone-200 dark:border-stone-800 pt-2 flex justify-between font-semibold text-sm">
                  <span>Balance Total</span>
                  <span className="font-mono tabular-nums">{money(selectedFolio.totalCents)}</span>
                </div>

                {selectedFolio.status !== 'cancelled' && (
                  <form
                    onSubmit={handlePostFolioCharge}
                    className="border-t border-stone-200 dark:border-stone-800 pt-3 space-y-2"
                  >
                    <p className="text-[11px] font-semibold text-stone-500 uppercase tracking-wide">
                      {t('admin.postCharge', 'Post Incidental Charge or Credit')}
                    </p>
                    <div className="grid grid-cols-3 gap-2">
                      <select
                        value={chargeCategory}
                        onChange={(e) => setChargeCategory(e.target.value as FolioEntryCategory)}
                        aria-label="Charge category"
                        className="rounded-lg border border-stone-300 dark:border-stone-700 bg-white dark:bg-stone-900 px-2 py-1.5 text-xs"
                      >
                        <option value="dining">Dining</option>
                        <option value="spa">Spa / Ritual</option>
                        <option value="room">Suite Upgrade</option>
                        <option value="tax">City Levy</option>
                        <option value="payment">Settlement (-)</option>
                      </select>
                      <input
                        type="number"
                        step="0.01"
                        min="1"
                        required
                        value={chargeAmount}
                        onChange={(e) => setChargeAmount(e.target.value)}
                        aria-label="Charge amount USD"
                        className="rounded-lg border border-stone-300 dark:border-stone-700 bg-transparent px-2.5 py-1.5 font-mono text-xs tabular-nums"
                      />
                      <button
                        type="submit"
                        disabled={postingCharge}
                        className="rounded-lg bg-[var(--mv-accent)] text-white px-2.5 py-1.5 text-xs font-medium disabled:opacity-40"
                      >
                        {postingCharge ? 'Posting...' : 'Post Line'}
                      </button>
                    </div>
                    <input
                      type="text"
                      required
                      value={chargeDescription}
                      onChange={(e) => setChargeDescription(e.target.value)}
                      placeholder="e.g. Private Botanical Tea Service or Late Spa Access"
                      aria-label="Folio charge description"
                      className="w-full rounded-lg border border-stone-300 dark:border-stone-700 bg-transparent px-2.5 py-1.5 text-xs"
                    />
                  </form>
                )}

                {adapterId !== 'mock' && (
                  <div>
                    <label htmlFor="folio-pi-id" className="block text-[11px] text-stone-500 mb-1">
                      Stripe PaymentIntent ID
                    </label>
                    <input
                      id="folio-pi-id"
                      type="text"
                      value={refundPaymentIntentId}
                      onChange={(e) => setRefundPaymentIntentId(e.target.value)}
                      placeholder="pi_..."
                      className="w-full rounded-lg border border-stone-300 dark:border-stone-700 bg-transparent px-2.5 py-1.5 font-mono text-xs"
                    />
                  </div>
                )}
                <button
                  type="button"
                  disabled={refundSubmitting || selectedFolio.totalCents <= 0}
                  onClick={() => void handlePartialRefund()}
                  className="rounded border border-stone-300 dark:border-stone-700 px-3 py-1.5 hover:bg-stone-100 dark:hover:bg-stone-800 disabled:opacity-40"
                >
                  {refundSubmitting ? 'Processing Refund...' : 'Issue Partial Refund'}
                </button>
              </div>
            ) : (
              <p className="text-stone-400">Select a booking folio to inspect charges and VAT ledger.</p>
            )}
          </div>
        </div>
      )}

      {/* Housekeeping & Maintenance Board */}
      {subTab === 'housekeeping' && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 text-xs">
          {rooms.map((room) => (
            <div key={room.id} className="rounded-xl bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-800 p-4 space-y-3">
              <div className="flex justify-between font-semibold">
                <span>Suite #{room.roomNumber}</span>
                <span className="capitalize text-stone-500">{room.housekeepingStatus}</span>
              </div>
              <p className="text-stone-500">{room.name}</p>
              <select
                value={room.housekeepingStatus}
                disabled={!canWriteRooms}
                onChange={async (e) => {
                  const status = e.target.value as Room['housekeepingStatus'];
                  await provider.rooms.update(room.id, { housekeepingStatus: status });
                  logAdminAction('HOUSEKEEPING_UPDATE', `room:${room.roomNumber}=${status}`);
                  invalidateDomains('rooms');
                  pushToast({ title: `Suite #${room.roomNumber} marked ${status}`, tone: 'info' });
                }}
                aria-label={`Housekeeping status for suite ${room.roomNumber}`}
                className="w-full rounded-lg border border-stone-300 dark:border-stone-700 bg-white dark:bg-stone-900 px-2.5 py-1.5"
              >
                <option value="inspected">Inspected</option>
                <option value="clean">Clean</option>
                <option value="dirty">Dirty (Turndown)</option>
                <option value="maintenance">Maintenance Hold</option>
              </select>
            </div>
          ))}
        </div>
      )}

      {/* Rate Yield & OTA Channel Mapping */}
      {subTab === 'rates' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 text-xs">
          <div className="lg:col-span-7 rounded-xl bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-800 p-4 space-y-3">
            <h3 className="font-semibold text-sm">Seasonal Rate & Yield Overrides</h3>
            {rooms.map((r) => (
              <div key={r.id} className="border-t border-stone-100 dark:border-stone-800 pt-2.5 flex items-center justify-between">
                <span>{r.name}</span>
                <div className="flex items-center gap-2">
                  <span className="font-mono tabular-nums font-semibold">{money(r.baseRateCents)}</span>
                  <button
                    type="button"
                    disabled={!canWriteRooms}
                    onClick={async () => {
                      const nextRate = r.baseRateCents + 5000;
                      await provider.rooms.update(r.id, { baseRateCents: nextRate });
                      logAdminAction('RATE_YIELD_UPDATE', `room:${r.roomNumber}=${nextRate}`);
                      invalidateDomains('rooms');
                    }}
                    className="rounded border border-stone-300 dark:border-stone-700 px-2 py-1 disabled:opacity-40"
                  >
                    +50 Yield
                  </button>
                </div>
              </div>
            ))}
          </div>

          <div className="lg:col-span-5 rounded-xl bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-800 p-4 space-y-3">
            <h3 className="font-semibold text-sm">OTA Channel Mapping</h3>
            {(['bookingCom', 'expedia', 'airbnbLuxe'] as const).map((ch) => (
              <label key={ch} className="flex items-center justify-between border-t border-stone-100 dark:border-stone-800 pt-2.5 cursor-pointer">
                <span className="capitalize">{ch.replace(/([A-Z])/g, ' $1')}</span>
                <input
                  type="checkbox"
                  checked={channelSync[ch]}
                  onChange={(e) => void handleChannelSyncChange(ch, e.target.checked)}
                />
              </label>
            ))}
          </div>
        </div>
      )}

      {/* Guest CRM with Field-Level PII Masking & Impersonation */}
      {subTab === 'crm' && (
        <div className="rounded-xl bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-800 overflow-x-auto">
          {usersLoading ? (
            <div className="p-6 text-xs text-stone-400">Loading guest CRM profiles...</div>
          ) : users.length === 0 ? (
            <div className="p-6 text-xs text-stone-500">No guest CRM profiles found.</div>
          ) : (
            <table className="w-full text-xs text-start">
              <thead className="border-b border-stone-200 dark:border-stone-800 text-stone-500">
                <tr>
                  <th className="py-3 px-4">Guest</th>
                  <th className="py-3 px-3">Email ({canUnmaskPii ? 'Unmasked' : 'Masked'})</th>
                  <th className="py-3 px-3">Phone</th>
                  <th className="py-3 px-3">Tier</th>
                  <th className="py-3 px-4 text-end">Support Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-100 dark:divide-stone-800">
                {users.map((u) => (
                  <tr key={u.id}>
                    <td className="py-3 px-4 font-medium">{u.fullName}</td>
                    <td className="py-3 px-3 font-mono">{canUnmaskPii ? u.email : maskEmail(u.email)}</td>
                    <td className="py-3 px-3 font-mono">{canUnmaskPii ? u.phone : maskPhone(u.phone)}</td>
                    <td className="py-3 px-3">{u.loyaltyTier}</td>
                    <td className="py-3 px-4 text-end">
                      <button
                        type="button"
                        onClick={() => {
                          startImpersonation(u.email, u.fullName);
                          pushToast({ title: `Impersonating ${u.fullName}`, tone: 'warning' });
                        }}
                        className="rounded border border-stone-300 dark:border-stone-700 px-2.5 py-1 hover:bg-stone-100 dark:hover:bg-stone-800"
                      >
                        Impersonate
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      )}
    </div>
  );
}
