'use client';
/*
 * Copyright (c) [YEAR] [OWNER_LEGAL_NAME]. All rights reserved.
 * Licensed under the Proprietary Commercial License (SEE LICENSE IN LICENSE).
 */

import React, { useState } from 'react';
import Link from 'next/link';
import { CheckCircle2, Clock, Mail, MapPin, Phone, Send, ShieldCheck } from 'lucide-react';
import { useAuth } from '../../shared/api/auth/AuthProvider';
import { TENANTS } from '../../shared/config/tenants';
import { generateRecordId } from '../../shared/lib/hospitality-math';
import { getPublicLicensingDisplay } from '../../shared/lib/licensing-public';

const licensingInfo = getPublicLicensingDisplay();
const branches = TENANTS.flatMap((tenant) => tenant.branches);

export function SupportPortalExperience() {
  const { user, signInWithGoogle, getIdToken } = useAuth();
  const [branchId, setBranchId] = useState(branches[0]?.id ?? 'paris-flagship');
  const [subject, setSubject] = useState('Reservation & Platform Assistance');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [message, setMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [submittedRef, setSubmittedRef] = useState<{ id: string; emailStatus?: string } | null>(null);

  const canSubmitPersistentTicket = Boolean(user.id && user.id !== 'guest' && user.emailVerified);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setErrorMsg(null);
    setSubmittedRef(null);

    if (!name.trim() || !email.trim() || !message.trim()) {
      setErrorMsg('Please complete your name, email address, and message before submitting.');
      return;
    }

    if (!canSubmitPersistentTicket) {
      setErrorMsg(
        'Please sign in with a verified account to log a tracked database support ticket, or use the direct email channel below.'
      );
      return;
    }

    setSubmitting(true);
    try {
      const token = await getIdToken();
      if (!token) {
        setErrorMsg('Your authentication token could not be verified. Please sign in again.');
        return;
      }

      const res = await fetch('/api/inquiries', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          kind: 'contact_inquiry',
          branchId,
          subject: subject.trim(),
          name: name.trim(),
          email: email.trim(),
          message: message.trim(),
        }),
      });

      const data = (await res.json()) as { id?: string; emailStatus?: string; error?: string };
      if (!res.ok) {
        setErrorMsg(data.error || 'Unable to submit support inquiry right now.');
        return;
      }

      setSubmittedRef({ id: data.id || generateRecordId('INQ'), emailStatus: data.emailStatus });
      setMessage('');
    } catch {
      setErrorMsg('Network error while contacting support API. Please retry or email directly.');
    } finally {
      setSubmitting(false);
    }
  }

  const mailtoHref = `mailto:${licensingInfo.contactEmail}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(
    message || `Inquiry for branch: ${branchId}`
  )}`;

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-10 space-y-10">
      <header className="border-b border-stone-200 dark:border-stone-800 pb-6 space-y-2">
        <p className="text-xs font-mono uppercase tracking-wider text-stone-500">
          Guest Desk &amp; Commercial Licensing Support
        </p>
        <h1 className="font-display text-4xl font-semibold">
          Support, Concierge &amp; Acquisition Desk
        </h1>
        <p className="text-sm text-stone-600 dark:text-stone-400 max-w-3xl">
          Reach branch concierge desks, request billing or refund assistance, submit GDPR requests, or coordinate commercial asset due diligence with {licensingInfo.owner}.
        </p>
      </header>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        <section className="lg:col-span-7 rounded-xl bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-800 p-6 space-y-5">
          <div className="space-y-1">
            <h2 className="font-display text-2xl font-semibold">Submit Tracked Support Inquiry</h2>
            <p className="text-xs text-stone-500 dark:text-stone-400">
              Verified account inquiries persist directly to Firestore (<code className="font-mono">contact_inquiries</code>) and dispatch confirmation via configured transactional email.
            </p>
          </div>

          {!canSubmitPersistentTicket && (
            <div className="rounded-lg border border-amber-200 dark:border-amber-900/50 bg-amber-50/70 dark:bg-amber-950/30 p-3.5 text-xs flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="space-y-0.5">
                <p className="font-semibold text-stone-900 dark:text-stone-100">
                  Verified Sign-In Required for Database Ticket Persistence
                </p>
                <p className="text-stone-600 dark:text-stone-400">
                  Zero-trust rules require verified authentication to store inquiry records. Guests can sign in below or send a direct email.
                </p>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => void signInWithGoogle()}
                  className="rounded-lg bg-[var(--mv-accent)] text-white px-3 py-1.5 font-medium whitespace-nowrap hover:opacity-90"
                >
                  Sign In
                </button>
                <Link
                  href="/account"
                  className="rounded-lg border border-stone-300 dark:border-stone-700 px-3 py-1.5 font-medium whitespace-nowrap"
                >
                  Account Portal
                </Link>
              </div>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4 text-xs">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1">
                <label htmlFor="support-branch" className="block font-medium text-stone-700 dark:text-stone-300">
                  Property / Desk
                </label>
                <select
                  id="support-branch"
                  value={branchId}
                  onChange={(e) => setBranchId(e.target.value)}
                  className="w-full rounded-lg border border-stone-300 dark:border-stone-700 bg-transparent px-3 py-2"
                >
                  {branches.map((branch) => (
                    <option key={branch.id} value={branch.id} className="bg-white dark:bg-stone-900">
                      {branch.name} ({branch.city})
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-1">
                <label htmlFor="support-subject" className="block font-medium text-stone-700 dark:text-stone-300">
                  Topic / Subject
                </label>
                <input
                  id="support-subject"
                  type="text"
                  value={subject}
                  onChange={(e) => setSubject(e.target.value)}
                  maxLength={140}
                  required
                  className="w-full rounded-lg border border-stone-300 dark:border-stone-700 bg-transparent px-3 py-2"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1">
                <label htmlFor="support-name" className="block font-medium text-stone-700 dark:text-stone-300">
                  Full Name
                </label>
                <input
                  id="support-name"
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Guest or Buyer Name"
                  maxLength={120}
                  required
                  className="w-full rounded-lg border border-stone-300 dark:border-stone-700 bg-transparent px-3 py-2"
                />
              </div>

              <div className="space-y-1">
                <label htmlFor="support-email" className="block font-medium text-stone-700 dark:text-stone-300">
                  Email Address
                </label>
                <input
                  id="support-email"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="guest@example.com"
                  maxLength={180}
                  required
                  className="w-full rounded-lg border border-stone-300 dark:border-stone-700 bg-transparent px-3 py-2"
                />
              </div>
            </div>

            <div className="space-y-1">
              <label htmlFor="support-message" className="block font-medium text-stone-700 dark:text-stone-300">
                Message &amp; Reference Details
              </label>
              <textarea
                id="support-message"
                rows={4}
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                placeholder="Include booking ID, refund request details, or commercial platform acquisition questions..."
                maxLength={2000}
                required
                className="w-full rounded-lg border border-stone-300 dark:border-stone-700 bg-transparent px-3 py-2"
              />
            </div>

            {errorMsg && (
              <p role="alert" className="text-red-700 dark:text-red-400 font-medium">
                {errorMsg}
              </p>
            )}

            {submittedRef && (
              <div role="status" className="rounded-lg border border-emerald-200 dark:border-emerald-900 bg-emerald-50 dark:bg-emerald-950/30 p-3 flex items-center gap-2 text-emerald-800 dark:text-emerald-300">
                <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>
                  Inquiry saved cleanly under reference <strong className="font-mono">{submittedRef.id}</strong>.
                </span>
              </div>
            )}

            <div className="flex flex-wrap items-center gap-3 pt-1">
              <button
                type="submit"
                disabled={submitting}
                className="inline-flex items-center gap-1.5 rounded-lg bg-[var(--mv-accent)] text-white px-4 py-2 font-medium hover:opacity-90 disabled:opacity-50"
              >
                <Send className="w-3.5 h-3.5" aria-hidden="true" />
                {submitting ? 'Submitting Ticket…' : 'Submit Support Ticket'}
              </button>
              <a
                href={mailtoHref}
                className="inline-flex items-center gap-1.5 rounded-lg border border-stone-300 dark:border-stone-700 px-4 py-2 font-medium hover:bg-stone-100 dark:hover:bg-stone-800"
              >
                <Mail className="w-3.5 h-3.5" aria-hidden="true" />
                Email Desk Directly
              </a>
            </div>
          </form>
        </section>

        <aside className="lg:col-span-5 space-y-5 text-xs">
          <div className="rounded-xl bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-800 p-6 space-y-4">
            <div className="flex items-center gap-2 font-semibold text-sm">
              <ShieldCheck className="w-4 h-4 text-[var(--mv-accent)]" aria-hidden="true" />
              <h2>Commercial, Legal &amp; Security Channel</h2>
            </div>
            <p className="text-stone-600 dark:text-stone-400 leading-relaxed">
              For security disclosures, software licensing verification, due-diligence inquiries, or abuse reports, write directly to:
            </p>
            <p className="font-mono font-semibold text-stone-900 dark:text-stone-100">
              {licensingInfo.contactEmail}
            </p>
            <div className="flex flex-wrap gap-2 pt-1">
              <Link href="/buy" className="rounded-lg bg-stone-900 dark:bg-stone-100 text-white dark:text-stone-900 px-3 py-1.5 font-medium">
                Acquisition Overview
              </Link>
              <Link href="/refund-policy" className="rounded-lg border border-stone-300 dark:border-stone-700 px-3 py-1.5 font-medium">
                Refund Policy
              </Link>
              <Link href="/legal" className="rounded-lg border border-stone-300 dark:border-stone-700 px-3 py-1.5 font-medium">
                Legal &amp; Security
              </Link>
            </div>
          </div>

          <div className="rounded-xl bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-800 p-6 space-y-3">
            <h2 className="font-semibold text-sm">Flagship Property Concierge Desks</h2>
            <div className="space-y-3 divide-y divide-stone-100 dark:divide-stone-800">
              {branches.map((branch) => (
                <div key={branch.id} className="pt-3 first:pt-0 space-y-1">
                  <p className="font-semibold text-stone-900 dark:text-stone-100">{branch.name}</p>
                  <p className="text-stone-500 dark:text-stone-400 flex items-center gap-1.5">
                    <MapPin className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                    {branch.address}
                  </p>
                  <p className="text-stone-500 dark:text-stone-400 flex items-center gap-1.5">
                    <Phone className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                    {branch.phone} · {branch.email}
                  </p>
                  <p className="text-stone-500 dark:text-stone-400 flex items-center gap-1.5">
                    <Clock className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                    Dining {branch.hours.dining} · Spa {branch.hours.spa}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}
