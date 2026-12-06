'use client';
/*
 * Copyright (c) [YEAR] [OWNER_LEGAL_NAME]. All rights reserved.
 * Licensed under the Proprietary Commercial License (SEE LICENSE IN LICENSE).
 */

import React, { useEffect, useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { Award, Check, Copy, Gift, Search, Share2, Sparkles } from 'lucide-react';
import { useDomainQuery, usePlatformData } from '../../shared/api/dal/PlatformDataProvider';
import { useI18n } from '../../shared/i18n/I18nProvider';
import { useAuth } from '../../shared/api/auth/AuthProvider';
import { Offer } from '../../shared/api/contracts/schemas';
import {
  BundleQuoteRecord,
  GiftVoucherRecord,
  listOwnedCollection,
} from '../../shared/api/adapters/firebase-adapter';

import {
  BUNDLE_EXPERIENCES,
  calculateBundleQuoteTotals,
  generateRecordId,
} from '../../shared/lib/hospitality-math';

export interface OffersLoyaltyExperienceProps {
  initialOffers?: Offer[];
}

export function OffersLoyaltyExperience({ initialOffers }: OffersLoyaltyExperienceProps = {}) {
  const { data: offers, loading: offersLoading } = useDomainQuery<Offer>('offers', undefined, {
    initialData: initialOffers,
  });
  const { adapterId, pushToast } = usePlatformData();
  const { currency, money } = useI18n();
  const { user, signInWithGoogle, getIdToken } = useAuth();

  const [copiedCode, setCopiedCode] = useState<string | null>(null);
  const [countdownSec, setCountdownSec] = useState(14_820);
  const [giftAmountCents, setGiftAmountCents] = useState(25000);
  const [giftRecipient, setGiftRecipient] = useState('');
  const [giftMessage, setGiftMessage] = useState('An evening of gastronomy & thermal sanctuary.');
  const [giftStyle, setGiftStyle] = useState<'emerald' | 'obsidian' | 'travertine'>('emerald');
  const [bundleItems, setBundleItems] = useState<string[]>(['Suite Stay', 'Tasting Menu']);

  const [issuedVouchers, setIssuedVouchers] = useState<GiftVoucherRecord[]>([]);
  const [savedQuotes, setSavedQuotes] = useState<BundleQuoteRecord[]>([]);
  const [submittingVoucher, setSubmittingVoucher] = useState(false);
  const [submittingBundle, setSubmittingBundle] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [lookupCode, setLookupCode] = useState('');
  const [lookupBusy, setLookupBusy] = useState(false);
  const [lookupResult, setLookupResult] = useState<{
    code: string;
    amountCents: number;
    currency: string;
    recipientName: string;
    status: 'issued' | 'redeemed';
    redeemable: boolean;
  } | null>(null);
  const [lookupError, setLookupError] = useState<string | null>(null);

  useEffect(() => {
    const id = setInterval(() => setCountdownSec((s) => (s > 0 ? s - 1 : 0)), 1000);
    return () => clearInterval(id);
  }, []);

  useEffect(() => {
    let active = true;
    if (user.id === 'guest') {
      queueMicrotask(() => {
        if (active) {
          setIssuedVouchers([]);
          setSavedQuotes([]);
        }
      });
      return () => {
        active = false;
      };
    }
    void Promise.all([
      listOwnedCollection<GiftVoucherRecord>('gift_vouchers'),
      listOwnedCollection<BundleQuoteRecord>('bundle_quotes'),
    ]).then(([vouchers, quotes]) => {
      if (!active) return;
      setIssuedVouchers(vouchers);
      setSavedQuotes(quotes);
    });
    return () => {
      active = false;
    };
  }, [user.id]);

  const hours = String(Math.floor(countdownSec / 3600)).padStart(2, '0');
  const mins = String(Math.floor((countdownSec % 3600) / 60)).padStart(2, '0');
  const secs = String(countdownSec % 60).padStart(2, '0');

  const { discountPercent: bundleDiscountPercent, totalCents: bundleTotalCents } =
    calculateBundleQuoteTotals(bundleItems);

  const copyCode = async (code: string) => {
    try {
      await navigator.clipboard.writeText(code);
    } catch {
      // Fallback handled visually
    }
    setCopiedCode(code);
    pushToast({ title: `Copied ${code}`, description: 'Apply this code in your dining bag or suite checkout.', tone: 'success' });
    setTimeout(() => setCopiedCode(null), 2000);
  };

  const handleIssueVoucher = async () => {
    setFormError(null);
    if (!giftRecipient.trim()) {
      setFormError('Please specify a recipient name for the voucher.');
      return;
    }
    setSubmittingVoucher(true);
    try {
      let record: GiftVoucherRecord;
      if (adapterId === 'mock') {
        const mockId = generateRecordId('VCH');
        record = {
          id: mockId,
          ownerUid: user.id,
          code: `MV-GIFT-${mockId.slice(-6)}`,
          amountCents: giftAmountCents,
          currency,
          recipientName: giftRecipient.trim(),
          message: giftMessage.trim(),
          style: giftStyle,
          status: 'issued',
          createdAt: new Date().toISOString(),
        };
      } else {
        const token = await getIdToken();
        if (!token || user.id === 'guest' || !user.emailVerified) {
          throw new Error('Verified guest authentication required to issue and store gift vouchers.');
        }
        const res = await fetch('/api/inquiries', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({
            kind: 'gift_voucher',
            amountCents: giftAmountCents,
            currency,
            recipientName: giftRecipient.trim(),
            message: giftMessage.trim() || undefined,
            style: giftStyle,
          }),
        });
        if (!res.ok) {
          const err = (await res.json()) as { error?: string };
          throw new Error(err.error || 'Unable to issue voucher');
        }
        const issued = (await res.json()) as { id: string; code: string; createdAt: string };
        record = {
          id: issued.id,
          ownerUid: user.id,
          code: issued.code,
          amountCents: giftAmountCents,
          currency,
          recipientName: giftRecipient.trim(),
          message: giftMessage.trim(),
          style: giftStyle,
          status: 'issued',
          createdAt: issued.createdAt,
        };
      }
      setIssuedVouchers((prev) => [record, ...prev]);
      pushToast({
        title: `Voucher ${record.code} Issued`,
        description: `${money(giftAmountCents)} voucher prepared for ${giftRecipient.trim()}.`,
        tone: 'success',
      });
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Unable to issue gift voucher');
    } finally {
      setSubmittingVoucher(false);
    }
  };

  const handleLookupVoucher = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanCode = lookupCode.trim().toUpperCase();
    setLookupError(null);
    setLookupResult(null);
    if (!cleanCode) {
      setLookupError('Enter a voucher code such as MV-GIFT-XXXXXX.');
      return;
    }
    setLookupBusy(true);
    try {
      if (adapterId === 'mock') {
        const localMatch = issuedVouchers.find((v) => v.code.toUpperCase() === cleanCode);
        if (!localMatch) {
          throw new Error(`Voucher ${cleanCode} not found in this browser session.`);
        }
        setLookupResult({
          code: localMatch.code,
          amountCents: localMatch.amountCents,
          currency: localMatch.currency,
          recipientName: localMatch.recipientName,
          status: localMatch.status,
          redeemable: localMatch.status === 'issued',
        });
      } else {
        const token = await getIdToken();
        if (!token || user.id === 'guest' || !user.emailVerified) {
          throw new Error('Verified sign-in required to check voucher balance and redemption status.');
        }
        const res = await fetch(`/api/vouchers?code=${encodeURIComponent(cleanCode)}`, {
          headers: { Authorization: `Bearer ${token}` },
        });
        const json = (await res.json()) as {
          voucher?: {
            code: string;
            amountCents: number;
            currency: string;
            recipientName: string;
            status: 'issued' | 'redeemed';
            redeemable: boolean;
          };
          error?: string;
        };
        if (!res.ok || !json.voucher) {
          throw new Error(json.error || `Voucher ${cleanCode} not found.`);
        }
        setLookupResult(json.voucher);
      }
    } catch (err) {
      setLookupError(err instanceof Error ? err.message : 'Unable to verify voucher.');
    } finally {
      setLookupBusy(false);
    }
  };

  const handleSaveBundle = async () => {
    setFormError(null);
    if (bundleItems.length === 0) {
      setFormError('Select at least one house experience to save a package quote.');
      return;
    }
    setSubmittingBundle(true);
    try {
      let record: BundleQuoteRecord;
      if (adapterId === 'mock') {
        const breakdown = calculateBundleQuoteTotals(bundleItems);
        record = {
          id: generateRecordId('BND'),
          ownerUid: user.id,
          items: breakdown.items,
          discountPercent: breakdown.discountPercent,
          totalCents: breakdown.totalCents,
          status: 'saved',
          createdAt: new Date().toISOString(),
        };
      } else {
        const token = await getIdToken();
        if (!token || user.id === 'guest' || !user.emailVerified) {
          throw new Error('Verified guest authentication required to save package quotes.');
        }
        const res = await fetch('/api/inquiries', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({
            kind: 'bundle_quote',
            items: bundleItems,
          }),
        });
        if (!res.ok) {
          const err = (await res.json()) as { error?: string };
          throw new Error(err.error || 'Unable to save package quote');
        }
        const createdApi = (await res.json()) as {
          id: string;
          items: string[];
          discountPercent: number;
          totalCents: number;
          createdAt: string;
        };
        record = {
          id: createdApi.id,
          ownerUid: user.id,
          items: createdApi.items,
          discountPercent: createdApi.discountPercent,
          totalCents: createdApi.totalCents,
          status: 'saved',
          createdAt: createdApi.createdAt,
        };
      }
      setSavedQuotes((prev) => [record, ...prev]);
      pushToast({
        title: 'Bundle Quote Saved',
        description: `${record.items.length} experiences bundled (${money(record.totalCents)}).`,
        tone: 'success',
      });
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Unable to save bundle quote');
    } finally {
      setSubmittingBundle(false);
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 space-y-14">
      <div className="border-b border-stone-200 dark:border-stone-800 pb-6 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div className="space-y-2">
          <p className="text-xs text-stone-500">Seasonal Privileges & Memberships</p>
          <h1 className="font-display text-4xl font-semibold">Offers, Gift Cards & Loyalty Tiers</h1>
        </div>
        <div className="rounded-lg border border-stone-200 dark:border-stone-800 bg-white dark:bg-stone-900 px-4 py-2 text-xs font-mono tabular-nums">
          Winter Sanctuary Window: {hours}:{mins}:{secs}
        </div>
      </div>

      {/* Offers Grid */}
      {offersLoading ? (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {[1, 2, 3].map((n) => (
            <div key={n} className="h-72 rounded-xl bg-stone-100 dark:bg-stone-900 animate-pulse" />
          ))}
        </div>
      ) : offers.length === 0 ? (
        <div className="rounded-xl border border-stone-200 dark:border-stone-800 p-8 text-center text-xs text-stone-500">
          No seasonal offers are currently active. Check back for our upcoming cellar allocation releases.
        </div>
      ) : (
        <section className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {offers.map((offer) => (
            <article key={offer.id} className="rounded-xl bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-800 overflow-hidden flex flex-col">
              <div className="relative aspect-[16/9]">
                <Image
                  src={offer.image}
                  alt={offer.title}
                  fill
                  referrerPolicy="no-referrer"
                  className="object-cover"
                  sizes="400px"
                />
              </div>
              <div className="p-5 flex-1 flex flex-col justify-between space-y-4">
                <div className="space-y-1.5">
                  <p className="text-xs text-stone-500 capitalize">
                    {offer.domain} · {offer.isFlashSale ? 'Limited Allocation' : 'Seasonal Privilege'}
                  </p>
                  <h2 className="font-display text-2xl font-semibold">{offer.title}</h2>
                  <p className="text-xs text-stone-600 dark:text-stone-400">{offer.subtitle}</p>
                </div>
                <div className="flex items-center justify-between pt-3 border-t border-stone-100 dark:border-stone-800">
                  <code className="font-mono text-xs font-semibold">{offer.code}</code>
                  <button
                    type="button"
                    onClick={() => copyCode(offer.code)}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-stone-300 dark:border-stone-700 px-3 py-1.5 text-xs font-medium hover:bg-stone-100 dark:hover:bg-stone-800"
                  >
                    {copiedCode === offer.code ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                    {copiedCode === offer.code ? 'Copied' : 'Copy Code'}
                  </button>
                </div>
              </div>
            </article>
          ))}
        </section>
      )}

      {adapterId !== 'mock' && (user.id === 'guest' || !user.emailVerified) && (
        <div className="rounded-xl border border-amber-300 dark:border-amber-800 bg-amber-50/70 dark:bg-amber-950/30 px-4 py-3 text-xs flex flex-wrap items-center justify-between gap-2">
          <span className="text-amber-900 dark:text-amber-200">
            Sign in with a verified account to issue digital vouchers or save package quotes to your profile.
          </span>
          <div className="flex items-center gap-2">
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
              className="rounded border border-stone-300 dark:border-stone-700 bg-white dark:bg-stone-900 px-2.5 py-1 font-medium"
            >
              Account Portal
            </Link>
          </div>
        </div>
      )}

      {formError && (
        <div role="alert" className="rounded-xl border border-red-200 dark:border-red-900 bg-red-50 dark:bg-red-950/30 px-4 py-3 text-xs text-red-700 dark:text-red-300">
          {formError}
        </div>
      )}

      {/* Bundle Builder & Gift Card Designer */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* Interactive Gift Card Designer */}
        <div className="lg:col-span-7 rounded-xl bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-800 p-6 space-y-5">
          <div className="flex items-center gap-2">
            <Gift className="w-4 h-4 text-[var(--mv-accent)]" aria-hidden="true" />
            <h2 className="font-display text-2xl font-semibold">Bespoke Gift Voucher Designer</h2>
          </div>

          <div
            className={`rounded-xl p-6 text-white flex flex-col justify-between h-48 border transition-colors ${
              giftStyle === 'emerald'
                ? 'bg-[#1B4D3E] border-[#C5A26D]/40'
                : giftStyle === 'obsidian'
                ? 'bg-[#161514] border-stone-700'
                : 'bg-[#63584A] border-stone-400/40'
            }`}
          >
            <div className="flex items-center justify-between">
              <span className="font-display text-xl font-semibold">Maison Valmont</span>
              <span className="font-mono tabular-nums text-lg font-semibold">{money(giftAmountCents)}</span>
            </div>
            <div>
              <p className="text-xs opacity-80">Presented to {giftRecipient || 'Your Guest'}</p>
              <p className="text-sm italic mt-1">“{giftMessage}”</p>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
            <div>
              <label htmlFor="gc-amount" className="block font-medium mb-1">Value</label>
              <select
                id="gc-amount"
                value={giftAmountCents}
                onChange={(e) => setGiftAmountCents(Number(e.target.value))}
                className="w-full rounded-lg border border-stone-300 dark:border-stone-700 bg-white dark:bg-stone-900 px-3 py-2 font-mono"
              >
                <option value={15000}>{money(15000)}</option>
                <option value={25000}>{money(25000)}</option>
                <option value={50000}>{money(50000)}</option>
                <option value={100000}>{money(100000)}</option>
              </select>
            </div>
            <div>
              <label htmlFor="gc-recipient" className="block font-medium mb-1">Recipient</label>
              <input
                id="gc-recipient"
                type="text"
                value={giftRecipient}
                onChange={(e) => setGiftRecipient(e.target.value)}
                className="w-full rounded-lg border border-stone-300 dark:border-stone-700 bg-transparent px-3 py-2"
              />
            </div>
            <div>
              <label htmlFor="gc-style" className="block font-medium mb-1">Foil Edition</label>
              <select
                id="gc-style"
                value={giftStyle}
                onChange={(e) => setGiftStyle(e.target.value as 'emerald' | 'obsidian' | 'travertine')}
                className="w-full rounded-lg border border-stone-300 dark:border-stone-700 bg-white dark:bg-stone-900 px-3 py-2"
              >
                <option value="emerald">Emerald & Brass</option>
                <option value="obsidian">Obsidian Noir</option>
                <option value="travertine">Warm Travertine</option>
              </select>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <input
              type="text"
              value={giftMessage}
              onChange={(e) => setGiftMessage(e.target.value)}
              aria-label="Gift card personal message"
              className="flex-1 rounded-lg border border-stone-300 dark:border-stone-700 bg-transparent px-3 py-2 text-xs"
            />
            <button
              type="button"
              onClick={() => void handleIssueVoucher()}
              disabled={submittingVoucher}
              className="rounded-lg bg-[var(--mv-accent)] text-white px-4 py-2 text-xs font-medium whitespace-nowrap disabled:opacity-50"
            >
              {submittingVoucher ? 'Issuing...' : 'Issue Voucher'}
            </button>
          </div>

          {issuedVouchers.length > 0 && (
            <div className="pt-4 border-t border-stone-200 dark:border-stone-800 space-y-2 text-xs">
              <p className="font-semibold">Issued Digital Vouchers ({issuedVouchers.length})</p>
              {issuedVouchers.slice(0, 4).map((v) => (
                <div key={v.id} className="flex items-center justify-between py-1.5 border-b border-stone-100 dark:border-stone-800 last:border-b-0">
                  <span>
                    <code className="font-mono font-semibold">{v.code}</code> · {v.recipientName}
                  </span>
                  <div className="flex items-center gap-2">
                    <span className="font-mono tabular-nums">{money(v.amountCents)}</span>
                    <button
                      type="button"
                      onClick={() => void copyCode(v.code)}
                      className="rounded border border-stone-300 dark:border-stone-700 px-2 py-0.5 text-[11px] hover:bg-stone-100 dark:hover:bg-stone-800"
                    >
                      {copiedCode === v.code ? 'Copied' : 'Copy'}
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}

          <div className="pt-4 border-t border-stone-200 dark:border-stone-800 space-y-3 text-xs">
            <p className="font-semibold">Verify Voucher Balance &amp; Redemption Status</p>
            <form onSubmit={handleLookupVoucher} className="flex gap-2">
              <input
                type="text"
                value={lookupCode}
                onChange={(e) => setLookupCode(e.target.value)}
                placeholder="Enter MV-GIFT-XXXXXX"
                aria-label="Gift voucher lookup code"
                className="flex-1 rounded-lg border border-stone-300 dark:border-stone-700 bg-transparent px-3 py-2 font-mono text-xs"
              />
              <button
                type="submit"
                disabled={lookupBusy}
                className="inline-flex items-center gap-1.5 rounded-lg border border-stone-300 dark:border-stone-700 px-3 py-2 font-medium hover:bg-stone-100 dark:hover:bg-stone-800 disabled:opacity-50"
              >
                <Search className="w-3.5 h-3.5" aria-hidden="true" />
                {lookupBusy ? 'Checking...' : 'Check Status'}
              </button>
            </form>
            {lookupError && (
              <p className="text-red-600 dark:text-red-400">{lookupError}</p>
            )}
            {lookupResult && (
              <div className="rounded-lg border border-stone-200 dark:border-stone-700 bg-stone-50 dark:bg-stone-950/60 p-3 flex flex-wrap items-center justify-between gap-2">
                <div>
                  <p className="font-mono font-semibold">
                    {lookupResult.code} · {money(lookupResult.amountCents)}
                  </p>
                  <p className="text-stone-500">
                    For {lookupResult.recipientName} ·{' '}
                    <strong className={lookupResult.redeemable ? 'text-emerald-700 dark:text-emerald-400' : 'text-amber-700 dark:text-amber-400'}>
                      {lookupResult.redeemable ? 'Ready to Redeem at Bag Checkout' : 'Already Redeemed'}
                    </strong>
                  </p>
                </div>
                {lookupResult.redeemable && (
                  <button
                    type="button"
                    onClick={() => void copyCode(lookupResult.code)}
                    className="rounded border border-stone-300 dark:border-stone-700 px-2.5 py-1 font-medium hover:bg-stone-100 dark:hover:bg-stone-800"
                  >
                    Copy to Redeem
                  </button>
                )}
              </div>
            )}
          </div>
        </div>

        {/* Custom Stay + Dining Bundle Builder */}
        <div className="lg:col-span-5 rounded-xl bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-800 p-6 space-y-5">
          <div className="flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-[var(--mv-accent)]" aria-hidden="true" />
            <h2 className="font-display text-2xl font-semibold">Custom Package Builder</h2>
          </div>
          <p className="text-xs text-stone-500">Combine 2 or more house experiences to unlock an automatic 15% privilege.</p>
          <div className="space-y-2 text-xs">
            {BUNDLE_EXPERIENCES.map((exp) => {
              const active = bundleItems.includes(exp.name);
              return (
                <label key={exp.id} className="flex items-center justify-between rounded-lg border border-stone-200 dark:border-stone-800 p-3 cursor-pointer">
                  <span className="flex items-center gap-2">
                    <input
                      type="checkbox"
                      checked={active}
                      onChange={() =>
                        setBundleItems((prev) =>
                          active ? prev.filter((x) => x !== exp.name) : [...prev, exp.name]
                        )
                      }
                    />
                    {exp.name}
                  </span>
                  <span className="font-mono tabular-nums">{money(exp.priceCents)}</span>
                </label>
              );
            })}
          </div>
          <div className="border-t border-stone-200 dark:border-stone-800 pt-3 flex items-center justify-between text-sm font-semibold">
            <span>Bundle Total ({bundleDiscountPercent > 0 ? `${bundleDiscountPercent}% off` : 'Standard'})</span>
            <span className="font-mono tabular-nums">{money(bundleTotalCents)}</span>
          </div>
          <button
            type="button"
            onClick={() => void handleSaveBundle()}
            disabled={submittingBundle || bundleItems.length === 0}
            className="w-full py-2.5 rounded-lg bg-[var(--mv-accent)] text-white text-xs font-medium disabled:opacity-50"
          >
            {submittingBundle ? 'Saving Quote...' : 'Reserve Custom Bundle'}
          </button>

          {savedQuotes.length > 0 && (
            <div className="pt-3 border-t border-stone-200 dark:border-stone-800 space-y-2 text-xs">
              <p className="font-semibold">Saved Package Quotes ({savedQuotes.length})</p>
              {savedQuotes.slice(0, 3).map((q) => (
                <div key={q.id} className="flex items-center justify-between py-1 border-b border-stone-100 dark:border-stone-800 last:border-b-0">
                  <span className="truncate pe-2">{q.items.join(' + ')}</span>
                  <span className="font-mono tabular-nums font-medium">{money(q.totalCents)}</span>
                </div>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* Loyalty Tiers & Referral */}
      <section className="rounded-xl bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-800 p-6 space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Award className="w-4 h-4 text-[var(--mv-accent-secondary)]" aria-hidden="true" />
            <h2 className="font-display text-2xl font-semibold">Valmont Circle Membership Tiers</h2>
          </div>
          <button
            type="button"
            onClick={() => copyCode(user.id === 'guest' ? 'VALMONT-CIRCLE-INVITE' : `VALMONT-${user.id.slice(0, 8).toUpperCase()}`)}
            className="inline-flex items-center gap-1.5 text-xs font-medium text-[var(--mv-accent)] hover:underline"
          >
            <Share2 className="w-3.5 h-3.5" aria-hidden="true" />
            Copy Referral Invite (+1,500 pts)
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 text-xs">
          {[
            { tier: 'Explorer', req: '0 – 2,999 pts', perks: 'Member direct rates, birthday dessert flight, Wi-Fi priority.' },
            { tier: 'Connoisseur', req: '3,000 – 9,999 pts', perks: 'Early 11:00 check-in, complimentary thermal spa access, sommelier table holds.' },
            { tier: 'Ambassador', req: '10,000+ pts', perks: 'Guaranteed suite upgrade, private chauffeur transfer, dedicated concierge line.' },
          ].map((t) => (
            <div key={t.tier} className="rounded-lg border border-stone-200 dark:border-stone-800 p-4 space-y-2">
              <div className="flex items-center justify-between">
                <p className="font-display text-xl font-semibold">{t.tier}</p>
                <span className="font-mono text-stone-500">{t.req}</span>
              </div>
              <p className="text-stone-600 dark:text-stone-400 leading-relaxed">{t.perks}</p>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
