'use client';
/*
 * Copyright (c) [YEAR] [OWNER_LEGAL_NAME]. All rights reserved.
 * Licensed under the Proprietary Commercial License (SEE LICENSE IN LICENSE).
 */

import React, { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import {
  CheckCircle2,
  CreditCard,
  Minus,
  Plus,
  Printer,
  ShieldCheck,
  ShoppingBag,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react';
import { useCart } from '../../shared/api/dal/CartProvider';
import { useDomainQuery, usePlatformData } from '../../shared/api/dal/PlatformDataProvider';
import { useI18n } from '../../shared/i18n/I18nProvider';
import { useAuth } from '../../shared/api/auth/AuthProvider';
import {
  Offer,
  Order,
  OrderChannel,
  TenantSettings,
} from '../../shared/api/contracts/schemas';
import {
  PAYMENT_PROVIDERS,
  PaymentProviderId,
  calculateOrderTotals,
} from '../../shared/api/payments/payments';
import { evaluateOfferDiscount } from '../../shared/lib/hospitality-math';
import { generateIdempotencyKey } from '../../shared/api/resilience/resilience';

const DELIVERY_ZONES = [
  { id: 'zone-1', label: '1st & 8th Arr. Express (25 min)', feeCents: 0 },
  { id: 'zone-2', label: 'Left Bank & Marais (35 min)', feeCents: 800 },
  { id: 'zone-3', label: 'Greater Metro Courier (50 min)', feeCents: 1500 },
];

export function CartCheckoutDrawer() {
  const {
    items,
    isCartOpen,
    setCartOpen,
    updateQuantity,
    removeItem,
    clearCart,
    subtotalCents,
  } = useCart();
  const { branchId, tenantId, adapterId, provider, invalidateAll, pushToast, isOnline, enqueueOffline } =
    usePlatformData();
  const { money, currency } = useI18n();
  const { user, signInWithGoogle, getIdToken } = useAuth();
  const { data: offers } = useDomainQuery<Offer>('offers');
  const { data: orders } = useDomainQuery<Order>('orders', { branchId });
  const { data: settingsList } = useDomainQuery<TenantSettings & { id: string }>('settings');
  const activeSettings = settingsList[0];

  const [step, setStep] = useState<'cart' | 'checkout' | 'three_ds' | 'confirmed'>('cart');
  const [channel, setChannel] = useState<OrderChannel>('dine_in');
  const [tableOrRoom, setTableOrRoom] = useState('Table T-03');
  const [deliveryZone, setDeliveryZone] = useState(DELIVERY_ZONES[0].id);
  const [scheduledFor, setScheduledFor] = useState('ASAP (25–35 min)');
  const [promoInput, setPromoInput] = useState('');
  const [appliedPromo, setAppliedPromo] = useState<Offer | undefined>(undefined);
  const [tipPercent, setTipPercent] = useState(12);
  const [splitWays, setSplitWays] = useState(1);
  const [paymentProvider, setPaymentProvider] = useState<PaymentProviderId>('stripe');
  const [customerNameDraft, setCustomerNameDraft] = useState<string | null>(null);
  const [customerEmailDraft, setCustomerEmailDraft] = useState<string | null>(null);
  const [cardLast4, setCardLast4] = useState('4242');
  const [submitting, setSubmitting] = useState(false);
  const [confirmedOrder, setConfirmedOrder] = useState<Order | null>(null);
  const [formError, setFormError] = useState<string | null>(null);

  const customerName = customerNameDraft ?? (user.id !== 'guest' ? user.fullName : '');
  const customerEmail = customerEmailDraft ?? (user.id !== 'guest' ? user.email : '');

  const discountCents = useMemo(
    () => evaluateOfferDiscount(appliedPromo, subtotalCents),
    [appliedPromo, subtotalCents]
  );
  const tipCents = Math.round((subtotalCents * tipPercent) / 100);
  const vatRatePercent = activeSettings?.taxRatePercent ?? 10;
  const baseServiceRate = activeSettings?.serviceChargePercent ?? 5;
  const breakdown = calculateOrderTotals({
    subtotalCents,
    discountCents,
    vatRatePercent,
    serviceChargePercent: channel === 'dine_in' ? baseServiceRate : 0,
    tipCents,
    splitWays,
  });

  if (!isCartOpen) return null;

  const handleApplyPromo = () => {
    const code = promoInput.trim().toUpperCase();
    const match = offers.find((o) => o.code.toUpperCase() === code && o.active);
    if (!match) {
      pushToast({ title: 'Promo code not recognized', description: 'Try AUTUMN10 or THERMAL50.', tone: 'warning' });
      return;
    }
    setAppliedPromo(match);
    pushToast({ title: `Applied ${match.code}`, description: match.title, tone: 'success' });
  };

  const handleCheckoutSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    if (!customerName.trim() || !customerEmail.includes('@')) {
      setFormError('Please provide a valid guest name and email address.');
      return;
    }
    if (adapterId !== 'mock' && (user.id === 'guest' || !user.emailVerified)) {
      setFormError('Please sign in with a verified account before completing live checkout.');
      return;
    }
    setStep('three_ds');
  };

  const finalizeOrderAfter3DS = async () => {
    setSubmitting(true);
    setFormError(null);
    try {
      const idempotencyKey = generateIdempotencyKey('ord');
      let verifiedTotals = breakdown;

      if (adapterId !== 'mock') {
        const token = await getIdToken();
        if (!token || user.id === 'guest' || !user.emailVerified) {
          throw new Error('Verified guest session required to authorize payment and persist your order.');
        }

        const intentRes = await fetch('/api/payments/intent', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({
            domain: 'dining',
            currency,
            provider: paymentProvider,
            promoCode: appliedPromo?.code,
            tipCents: breakdown.tipCents,
            splitWays,
            vatRatePercent,
            serviceChargePercent: channel === 'dine_in' ? baseServiceRate : 0,
            items: items.map((i) => ({
              menuItemId: i.menuItem.id,
              quantity: i.quantity,
              modifierIds: [],
            })),
          }),
        });

        const intentData = (await intentRes.json()) as {
          intentId?: string;
          breakdown?: typeof breakdown;
          error?: string;
        };
        if (!intentRes.ok || !intentData.intentId) {
          throw new Error(intentData.error || 'Payment authorization failed');
        }
        verifiedTotals = intentData.breakdown ?? breakdown;
      }
      const payload: Omit<Order, 'id'> = {
        tenantId,
        branchId,
        customerName: customerName.trim(),
        customerEmail: customerEmail.trim(),
        channel,
        status: 'received',
        deliveryZone: channel === 'delivery' ? deliveryZone : undefined,
        tableOrRoomNumber: channel === 'dine_in' || channel === 'room_service' ? tableOrRoom : undefined,
        scheduledFor,
        promoCode: appliedPromo?.code,
        items: items.map((i) => ({
          menuItemId: i.menuItem.id,
          name: i.menuItem.name,
          quantity: i.quantity,
          unitPriceCents: i.unitPriceCents,
          variantLabel: i.variantLabel,
          modifiers: i.modifiers,
          specialInstructions: i.specialInstructions,
        })),
        subtotalCents: verifiedTotals.subtotalCents,
        discountCents: verifiedTotals.discountCents,
        taxCents: verifiedTotals.vatCents,
        tipCents: verifiedTotals.tipCents,
        totalCents: verifiedTotals.totalCents,
        currency,
        paymentMethod: paymentProvider,
        idempotencyKey,
        createdAt: new Date().toISOString(),
      };

      if (!isOnline) {
        enqueueOffline({ domain: 'orders', action: 'create', payload, idempotencyKey });
        pushToast({ title: 'Saved to Offline Queue', description: 'Order will sync automatically once online.', tone: 'warning' });
        clearCart();
        setCartOpen(false);
        return;
      }

      const created = await provider.orders.create(payload);
      await provider.payments.create({
        referenceId: created.id,
        provider: paymentProvider,
        type: splitWays > 1 ? 'split_bill' : 'charge',
        amountCents: verifiedTotals.totalCents,
        currency,
        status: 'succeeded',
        threeDsVerified: true,
        vatCents: verifiedTotals.vatCents,
        createdAt: new Date().toISOString(),
      });
      if (user.id !== 'guest') {
        await provider.auditLogs.create({
          actorEmail: customerEmail.trim(),
          actorRole: user.role,
          action: 'ORDER_PLACED',
          resource: `orders:${created.id}`,
          branchId,
          timestamp: new Date().toISOString(),
        });
      }

      setConfirmedOrder(created);
      clearCart();
      invalidateAll();
      setStep('confirmed');
      pushToast({ title: `Order ${created.id} Confirmed`, description: 'Verified & sent to the kitchen brigade.', tone: 'success' });
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Unable to place order');
      setStep('checkout');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-black/45 backdrop-blur-xs" role="dialog" aria-modal="true" aria-label="Dining Bag & Checkout">
      <div className="w-full max-w-lg bg-white dark:bg-stone-900 text-stone-900 dark:text-stone-100 h-full flex flex-col border-l border-stone-200 dark:border-stone-800 shadow-2xl">
        <div className="flex items-center justify-between px-6 py-4 border-b border-stone-200 dark:border-stone-800">
          <div className="flex items-center gap-2.5">
            <ShoppingBag className="w-4 h-4 text-[var(--mv-accent)]" aria-hidden="true" />
            <h2 className="font-display text-xl font-semibold">
              {step === 'cart' && 'Your Dining Bag'}
              {step === 'checkout' && 'Checkout & Payment'}
              {step === 'three_ds' && '3-D Secure Verification'}
              {step === 'confirmed' && 'Order Confirmed'}
            </h2>
          </div>
          <button
            type="button"
            onClick={() => {
              setCartOpen(false);
              if (step === 'confirmed') setStep('cart');
            }}
            aria-label="Close dining bag"
            className="p-2 rounded-lg hover:bg-stone-100 dark:hover:bg-stone-800"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-6 space-y-6">
          {step === 'cart' && (
            <>
              <div className="grid grid-cols-4 gap-1 p-1 rounded-lg bg-stone-100 dark:bg-stone-800 text-xs">
                {(
                  [
                    { id: 'dine_in', label: 'Dine-In' },
                    { id: 'pickup', label: 'Pickup' },
                    { id: 'delivery', label: 'Delivery' },
                    { id: 'room_service', label: 'Suite' },
                  ] as const
                ).map((ch) => (
                  <button
                    key={ch.id}
                    type="button"
                    onClick={() => setChannel(ch.id)}
                    className={`py-2 px-2 rounded-md font-medium transition-colors whitespace-nowrap ${
                      channel === ch.id
                        ? 'bg-white dark:bg-stone-900 text-stone-900 dark:text-stone-100 shadow-xs'
                        : 'text-stone-600 dark:text-stone-400 hover:text-stone-900 dark:hover:text-stone-200'
                    }`}
                  >
                    {ch.label}
                  </button>
                ))}
              </div>

              {(channel === 'dine_in' || channel === 'room_service') && (
                <div>
                  <label htmlFor="table-room-input" className="block text-xs font-medium text-stone-600 dark:text-stone-400 mb-1.5">
                    {channel === 'dine_in' ? 'Table Number' : 'Suite / Room Number'}
                  </label>
                  <input
                    id="table-room-input"
                    type="text"
                    value={tableOrRoom}
                    onChange={(e) => setTableOrRoom(e.target.value)}
                    className="w-full rounded-lg border border-stone-300 dark:border-stone-700 bg-transparent px-3 py-2 text-sm"
                  />
                </div>
              )}

              {channel === 'delivery' && (
                <div>
                  <label htmlFor="delivery-zone-select" className="block text-xs font-medium text-stone-600 dark:text-stone-400 mb-1.5">
                    Delivery Zone
                  </label>
                  <select
                    id="delivery-zone-select"
                    value={deliveryZone}
                    onChange={(e) => setDeliveryZone(e.target.value)}
                    className="w-full rounded-lg border border-stone-300 dark:border-stone-700 bg-white dark:bg-stone-900 px-3 py-2 text-sm"
                  >
                    {DELIVERY_ZONES.map((z) => (
                      <option key={z.id} value={z.id}>
                        {z.label}
                      </option>
                    ))}
                  </select>
                </div>
              )}

              {items.length === 0 ? (
                <div className="py-10 text-center space-y-4">
                  <p className="text-sm text-stone-500 dark:text-stone-400">
                    Your dining bag is empty. Select plates from our seasonal menu or reorder a past favorite below.
                  </p>
                  {orders.length > 0 && (
                    <div className="text-left border-t border-stone-200 dark:border-stone-800 pt-4 space-y-2">
                      <p className="text-xs font-semibold text-stone-500 dark:text-stone-400">Recent Branch Orders</p>
                      {orders.slice(0, 2).map((o) => (
                        <div key={o.id} className="flex items-center justify-between py-2 border-b border-stone-100 dark:border-stone-800 text-xs">
                          <div>
                            <p className="font-medium">{o.id} · {o.customerName}</p>
                            <p className="text-stone-500 dark:text-stone-400">
                              {o.items.map((it) => `${it.quantity}× ${it.name}`).join(', ')}
                            </p>
                          </div>
                          <span className="font-mono tabular-nums font-medium">{money(o.totalCents)}</span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              ) : (
                <div className="space-y-4">
                  {items.map((item) => (
                    <div key={item.key} className="flex gap-3 pb-4 border-b border-stone-200 dark:border-stone-800">
                      <div className="flex-1 min-w-0">
                        <p className="font-medium text-sm truncate">{item.menuItem.name}</p>
                        <p className="text-xs text-stone-500 dark:text-stone-400">
                          {[item.variantLabel, ...item.modifiers].filter(Boolean).join(' · ') || 'Standard'}
                        </p>
                        {item.specialInstructions && (
                          <p className="text-xs text-stone-500 italic mt-0.5">Note: {item.specialInstructions}</p>
                        )}
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        <button
                          type="button"
                          onClick={() => updateQuantity(item.key, item.quantity - 1)}
                          aria-label={`Decrease quantity of ${item.menuItem.name}`}
                          className="w-7 h-7 rounded border border-stone-300 dark:border-stone-700 flex items-center justify-center hover:bg-stone-100 dark:hover:bg-stone-800"
                        >
                          <Minus className="w-3 h-3" />
                        </button>
                        <span className="font-mono tabular-nums text-xs w-5 text-center">{item.quantity}</span>
                        <button
                          type="button"
                          onClick={() => updateQuantity(item.key, item.quantity + 1)}
                          aria-label={`Increase quantity of ${item.menuItem.name}`}
                          className="w-7 h-7 rounded border border-stone-300 dark:border-stone-700 flex items-center justify-center hover:bg-stone-100 dark:hover:bg-stone-800"
                        >
                          <Plus className="w-3 h-3" />
                        </button>
                        <span className="font-mono tabular-nums text-sm font-medium w-16 text-right">
                          {money(item.unitPriceCents * item.quantity)}
                        </span>
                        <button
                          type="button"
                          onClick={() => removeItem(item.key)}
                          aria-label={`Remove ${item.menuItem.name}`}
                          className="p-1 text-stone-400 hover:text-red-600"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  ))}

                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={promoInput}
                      onChange={(e) => setPromoInput(e.target.value)}
                      placeholder="Promo code (e.g. AUTUMN10)"
                      aria-label="Promo code"
                      className="flex-1 rounded-lg border border-stone-300 dark:border-stone-700 bg-transparent px-3 py-2 text-sm"
                    />
                    <button
                      type="button"
                      onClick={handleApplyPromo}
                      className="rounded-lg border border-stone-300 dark:border-stone-700 px-4 py-2 text-xs font-medium hover:bg-stone-100 dark:hover:bg-stone-800 whitespace-nowrap"
                    >
                      Apply
                    </button>
                  </div>

                  <div>
                    <div className="flex items-center justify-between text-xs mb-1.5">
                      <span className="text-stone-600 dark:text-stone-400">Hospitality Gratuity</span>
                      <span className="font-mono tabular-nums">{tipPercent}%</span>
                    </div>
                    <div className="grid grid-cols-4 gap-2">
                      {[0, 10, 12, 18].map((pct) => (
                        <button
                          key={pct}
                          type="button"
                          onClick={() => setTipPercent(pct)}
                          className={`py-1.5 rounded-md text-xs font-mono tabular-nums border transition-colors ${
                            tipPercent === pct
                              ? 'border-[var(--mv-accent)] bg-[var(--mv-accent)] text-white'
                              : 'border-stone-300 dark:border-stone-700 hover:bg-stone-100 dark:hover:bg-stone-800'
                          }`}
                        >
                          {pct}%
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="border-t border-stone-200 dark:border-stone-800 pt-4 space-y-1.5 text-sm">
                    <div className="flex justify-between text-stone-600 dark:text-stone-400">
                      <span>Subtotal</span>
                      <span className="font-mono tabular-nums">{money(breakdown.subtotalCents)}</span>
                    </div>
                    {breakdown.discountCents > 0 && (
                      <div className="flex justify-between text-emerald-700 dark:text-emerald-400">
                        <span>Promotion ({appliedPromo?.code})</span>
                        <span className="font-mono tabular-nums">-{money(breakdown.discountCents)}</span>
                      </div>
                    )}
                    <div className="flex justify-between text-stone-600 dark:text-stone-400">
                      <span>VAT ({vatRatePercent}%)</span>
                      <span className="font-mono tabular-nums">{money(breakdown.vatCents)}</span>
                    </div>
                    {breakdown.serviceChargeCents > 0 && (
                      <div className="flex justify-between text-stone-600 dark:text-stone-400">
                        <span>Table Service ({baseServiceRate}%)</span>
                        <span className="font-mono tabular-nums">{money(breakdown.serviceChargeCents)}</span>
                      </div>
                    )}
                    <div className="flex justify-between text-stone-600 dark:text-stone-400">
                      <span>Gratuity</span>
                      <span className="font-mono tabular-nums">{money(breakdown.tipCents)}</span>
                    </div>
                    <div className="flex justify-between font-semibold text-base pt-2 border-t border-stone-200 dark:border-stone-800">
                      <span>Total</span>
                      <span className="font-mono tabular-nums">{money(breakdown.totalCents)}</span>
                    </div>
                  </div>
                </div>
              )}
            </>
          )}

          {step === 'checkout' && (
            <form id="checkout-order-form" onSubmit={handleCheckoutSubmit} className="space-y-4">
              {adapterId !== 'mock' && (user.id === 'guest' || !user.emailVerified) && (
                <div className="rounded-lg border border-amber-300 dark:border-amber-800 bg-amber-50/70 dark:bg-amber-950/30 p-3 text-xs space-y-2">
                  <p className="font-medium text-amber-900 dark:text-amber-200">
                    {user.id === 'guest'
                      ? 'Verified account sign-in is required to submit live dining orders.'
                      : 'Please verify your email address in My Account before placing a live order.'}
                  </p>
                  <div className="flex flex-wrap gap-2">
                    {user.id === 'guest' && (
                      <button
                        type="button"
                        onClick={() => void signInWithGoogle()}
                        className="rounded border border-stone-300 dark:border-stone-700 bg-white dark:bg-stone-900 px-2.5 py-1 font-medium"
                      >
                        Sign in with Google
                      </button>
                    )}
                    <Link
                      href="/account"
                      onClick={() => setCartOpen(false)}
                      className="rounded border border-stone-300 dark:border-stone-700 bg-white dark:bg-stone-900 px-2.5 py-1 font-medium"
                    >
                      Open Account Portal
                    </Link>
                  </div>
                </div>
              )}
              {formError && (
                <p role="alert" className="rounded-lg bg-red-50 dark:bg-red-950/40 text-red-700 dark:text-red-300 px-3 py-2 text-xs">
                  {formError}
                </p>
              )}
              <div>
                <label htmlFor="chk-name" className="block text-xs font-medium mb-1">Guest Full Name</label>
                <input
                  id="chk-name"
                  type="text"
                  required
                  value={customerName}
                  onChange={(e) => setCustomerNameDraft(e.target.value)}
                  className="w-full rounded-lg border border-stone-300 dark:border-stone-700 bg-transparent px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label htmlFor="chk-email" className="block text-xs font-medium mb-1">Receipt Email</label>
                <input
                  id="chk-email"
                  type="email"
                  required
                  value={customerEmail}
                  onChange={(e) => setCustomerEmailDraft(e.target.value)}
                  className="w-full rounded-lg border border-stone-300 dark:border-stone-700 bg-transparent px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label htmlFor="chk-schedule" className="block text-xs font-medium mb-1">Service Timing</label>
                <select
                  id="chk-schedule"
                  value={scheduledFor}
                  onChange={(e) => setScheduledFor(e.target.value)}
                  className="w-full rounded-lg border border-stone-300 dark:border-stone-700 bg-white dark:bg-stone-900 px-3 py-2 text-sm"
                >
                  <option>ASAP (25–35 min)</option>
                  <option>Today · 19:30</option>
                  <option>Today · 20:30</option>
                  <option>Tomorrow · 12:30</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-medium mb-1.5">Payment Gateway (Hosted Fields)</label>
                <div className="grid grid-cols-1 gap-2">
                  {PAYMENT_PROVIDERS.map((p) => (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() => setPaymentProvider(p.id)}
                      className={`flex items-center justify-between px-3 py-2.5 rounded-lg border text-left text-xs transition-colors ${
                        paymentProvider === p.id
                          ? 'border-[var(--mv-accent)] bg-stone-50 dark:bg-stone-800'
                          : 'border-stone-200 dark:border-stone-800'
                      }`}
                    >
                      <span className="flex items-center gap-2 font-medium">
                        <CreditCard className="w-3.5 h-3.5" aria-hidden="true" />
                        {p.name}
                      </span>
                      <span className="text-stone-500">3DS Ready</span>
                    </button>
                  ))}
                </div>
              </div>

              <div className="rounded-lg border border-stone-200 dark:border-stone-800 p-3 space-y-2">
                <p className="text-xs font-medium text-stone-600 dark:text-stone-400">Tokenized Card Preview</p>
                <div className="flex items-center justify-between text-xs font-mono">
                  <span>•••• •••• •••• {cardLast4}</span>
                  <input
                    type="text"
                    maxLength={4}
                    aria-label="Card last 4 digits"
                    value={cardLast4}
                    onChange={(e) => setCardLast4(e.target.value.replace(/\D/g, '').slice(0, 4))}
                    className="w-16 rounded border border-stone-300 dark:border-stone-700 bg-transparent px-2 py-1 text-center"
                  />
                </div>
              </div>

              <div className="flex items-center justify-between rounded-lg border border-stone-200 dark:border-stone-800 p-3 text-xs">
                <span>Split Bill Equally</span>
                <div className="flex items-center gap-2">
                  <button type="button" onClick={() => setSplitWays((w) => Math.max(1, w - 1))} className="px-2 py-1 border rounded">-</button>
                  <span className="font-mono tabular-nums">{splitWays} guest(s)</span>
                  <button type="button" onClick={() => setSplitWays((w) => Math.min(8, w + 1))} className="px-2 py-1 border rounded">+</button>
                </div>
              </div>
              {splitWays > 1 && (
                <p className="text-xs text-stone-600 dark:text-stone-400 font-mono tabular-nums">
                  Share per guest: {money(breakdown.perGuestCents)}
                </p>
              )}
            </form>
          )}

          {step === 'three_ds' && (
            <div className="rounded-xl border border-stone-200 dark:border-stone-800 p-5 space-y-4">
              <div className="flex items-center gap-2 text-[var(--mv-accent)]">
                <ShieldCheck className="w-5 h-5" aria-hidden="true" />
                <span className="font-semibold text-sm">3-D Secure Challenge · PSD2 SCA</span>
              </div>
              <p className="text-sm text-stone-600 dark:text-stone-300">
                Authorizing <span className="font-mono tabular-nums font-semibold">{money(breakdown.totalCents)}</span> via {paymentProvider.toUpperCase()} for Maison Valmont.
              </p>
              <button
                type="button"
                disabled={submitting}
                onClick={finalizeOrderAfter3DS}
                className="w-full py-2.5 px-4 rounded-lg bg-[var(--mv-accent)] text-white text-sm font-medium hover:opacity-90 disabled:opacity-50"
              >
                {submitting ? 'Authorizing...' : 'Approve Strong Customer Authentication'}
              </button>
            </div>
          )}

          {step === 'confirmed' && confirmedOrder && (
            <div className="space-y-5">
              <div className="rounded-xl border border-emerald-200 dark:border-emerald-900 bg-emerald-50/60 dark:bg-emerald-950/30 p-4 space-y-2">
                <div className="flex items-center gap-2 text-emerald-800 dark:text-emerald-300 font-semibold text-sm">
                  <CheckCircle2 className="w-4 h-4" aria-hidden="true" />
                  <span>Order {confirmedOrder.id} Confirmed</span>
                </div>
                <p className="text-xs text-stone-600 dark:text-stone-300">
                  Live Status: <strong className="uppercase">{confirmedOrder.status}</strong> · {confirmedOrder.scheduledFor}
                </p>
              </div>

              <div className="space-y-2">
                <p className="text-xs font-semibold text-stone-500">Live Preparation Timeline</p>
                {(['received', 'preparing', 'ready', 'completed'] as const).map((st, idx) => (
                  <div key={st} className="flex items-center gap-3 text-xs">
                    <span className={`w-5 h-5 rounded-full flex items-center justify-center font-mono ${idx === 0 ? 'bg-[var(--mv-accent)] text-white' : 'border border-stone-300 dark:border-stone-700'}`}>
                      {idx + 1}
                    </span>
                    <span className="capitalize">{st}</span>
                  </div>
                ))}
              </div>

              <div className="border-t border-stone-200 dark:border-stone-800 pt-4 space-y-2 text-xs">
                <div className="flex justify-between font-semibold text-sm">
                  <span>Receipt Total (incl. VAT)</span>
                  <span className="font-mono tabular-nums">{money(confirmedOrder.totalCents)}</span>
                </div>
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="mt-2 inline-flex items-center gap-2 rounded-lg border border-stone-300 dark:border-stone-700 px-3 py-2 text-xs font-medium hover:bg-stone-100 dark:hover:bg-stone-800"
                >
                  <Printer className="w-3.5 h-3.5" aria-hidden="true" />
                  Print Receipt
                </button>
              </div>
            </div>
          )}
        </div>

        <div className="p-6 border-t border-stone-200 dark:border-stone-800 bg-stone-50 dark:bg-stone-950/60">
          {step === 'cart' && items.length > 0 && (
            <button
              type="button"
              onClick={() => setStep('checkout')}
              className="w-full py-3 px-4 rounded-lg bg-[var(--mv-accent)] text-white text-sm font-medium hover:opacity-90 transition-opacity flex items-center justify-between"
            >
              <span>Proceed to Checkout</span>
              <span className="font-mono tabular-nums">{money(breakdown.totalCents)}</span>
            </button>
          )}
          {step === 'checkout' && (
            <div className="flex gap-3">
              <button
                type="button"
                onClick={() => setStep('cart')}
                className="px-4 py-2.5 rounded-lg border border-stone-300 dark:border-stone-700 text-sm font-medium"
              >
                Back
              </button>
              <button
                type="submit"
                form="checkout-order-form"
                className="flex-1 py-2.5 px-4 rounded-lg bg-[var(--mv-accent)] text-white text-sm font-medium hover:opacity-90 flex items-center justify-center gap-2"
              >
                <Sparkles className="w-4 h-4" aria-hidden="true" />
                Pay {money(breakdown.totalCents)}
              </button>
            </div>
          )}
          {step === 'confirmed' && (
            <button
              type="button"
              onClick={() => {
                setStep('cart');
                setCartOpen(false);
              }}
              className="w-full py-2.5 px-4 rounded-lg bg-stone-900 dark:bg-stone-100 text-white dark:text-stone-900 text-sm font-medium"
            >
              Done
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
