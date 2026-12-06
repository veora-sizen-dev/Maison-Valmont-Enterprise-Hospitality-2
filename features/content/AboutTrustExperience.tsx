'use client';
/*
 * Copyright (c) [YEAR] [OWNER_LEGAL_NAME]. All rights reserved.
 * Licensed under the Proprietary Commercial License (SEE LICENSE IN LICENSE).
 */

import React, { useMemo, useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { Award, Download, Leaf, Newspaper, Scale, Send, Star } from 'lucide-react';
import { useDomainQuery, usePlatformData } from '../../shared/api/dal/PlatformDataProvider';
import { useAuth } from '../../shared/api/auth/AuthProvider';
import { ContentItem, Review } from '../../shared/api/contracts/schemas';

export interface AboutTrustExperienceProps {
  initialReviews?: Review[];
  initialContent?: ContentItem[];
}

export function AboutTrustExperience({
  initialReviews,
  initialContent,
}: AboutTrustExperienceProps = {}) {
  const { branchId, tenantId, adapterId, provider, invalidateDomains, pushToast } = usePlatformData();
  const { user, signInWithGoogle, getIdToken } = useAuth();
  const { data: reviews, loading: reviewsLoading } = useDomainQuery<Review>(
    'reviews',
    { branchId },
    { initialData: branchId === 'paris-flagship' ? initialReviews : undefined }
  );
  const { data: content, loading: contentLoading } = useDomainQuery<ContentItem>('content', undefined, {
    initialData: initialContent,
  });

  const [reviewDomain, setReviewDomain] = useState<'all' | 'dining' | 'hotel' | 'spa'>('all');
  const [reviewSort, setReviewSort] = useState<'newest' | 'highest'>('newest');
  const [newRevAuthor, setNewRevAuthor] = useState('');
  const [newRevRating, setNewRevRating] = useState(5);
  const [newRevDomain, setNewRevDomain] = useState<'dining' | 'hotel' | 'spa'>('dining');
  const [newRevTitle, setNewRevTitle] = useState('');
  const [newRevComment, setNewRevComment] = useState('');
  const [reviewError, setReviewError] = useState<string | null>(null);
  const [reviewSubmitting, setReviewSubmitting] = useState(false);

  const [openFaqId, setOpenFaqId] = useState<string | null>('cnt-faq-1');
  const [newsletterEmail, setNewsletterEmail] = useState('');
  const [newsletterSaved, setNewsletterSaved] = useState(false);
  const [newsletterSubmitting, setNewsletterSubmitting] = useState(false);
  const [newsletterError, setNewsletterError] = useState<string | null>(null);
  const [appliedRole, setAppliedRole] = useState<string | null>(null);
  const [applicantName, setApplicantName] = useState('');
  const [applicantEmail, setApplicantEmail] = useState('');
  const [jobSubmitting, setJobSubmitting] = useState(false);
  const [jobError, setJobError] = useState<string | null>(null);
  const [submittedRoles, setSubmittedRoles] = useState<string[]>([]);

  const blogs = content.filter((c) => c.type === 'blog');
  const faqs = content.filter((c) => c.type === 'faq');
  const careers = content.filter((c) => c.type === 'career');

  const filteredReviews = useMemo(() => {
    const list = reviews.filter((r) => (reviewDomain === 'all' ? true : r.domain === reviewDomain));
    return [...list].sort((a, b) =>
      reviewSort === 'highest'
        ? b.rating - a.rating
        : new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    );
  }, [reviews, reviewDomain, reviewSort]);

  const histogram = useMemo(() => {
    return [5, 4, 3, 2, 1].map((stars) => {
      const count = reviews.filter((r) => r.rating === stars).length;
      const pct = reviews.length > 0 ? Math.round((count / reviews.length) * 100) : 0;
      return { stars, count, pct };
    });
  }, [reviews]);

  const submitReview = async (e: React.FormEvent) => {
    e.preventDefault();
    setReviewError(null);
    const author = (newRevAuthor.trim() || user.fullName || '').trim();
    if (!author || !newRevTitle.trim() || !newRevComment.trim()) {
      setReviewError('Please complete your name, headline, and reflection comment.');
      return;
    }
    if (adapterId !== 'mock' && (user.id === 'guest' || !user.emailVerified)) {
      setReviewError('Please sign in with a verified account to publish a guest reflection.');
      return;
    }
    setReviewSubmitting(true);
    try {
      await provider.reviews.create({
        tenantId,
        branchId,
        authorName: author,
        rating: newRevRating,
        domain: newRevDomain,
        title: newRevTitle.trim(),
        comment: newRevComment.trim(),
        status: 'published',
        createdAt: new Date().toISOString(),
      });
      setNewRevAuthor('');
      setNewRevTitle('');
      setNewRevComment('');
      invalidateDomains('reviews');
      pushToast({ title: 'Review Published', description: 'Thank you for sharing your stay reflection.', tone: 'success' });
    } catch (err) {
      setReviewError(err instanceof Error ? err.message : 'Unable to publish review.');
    } finally {
      setReviewSubmitting(false);
    }
  };

  const handleJobSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setJobError(null);
    if (!appliedRole || !applicantName.trim()) {
      setJobError('Please enter your full name.');
      return;
    }
    setJobSubmitting(true);
    try {
      if (adapterId !== 'mock') {
        const token = await getIdToken();
        if (!token || user.id === 'guest' || !user.emailVerified) {
          throw new Error('Verified sign-in is required to submit a brigade application.');
        }
        const res = await fetch('/api/inquiries', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({
            kind: 'job_application',
            roleTitle: appliedRole,
            applicantName: applicantName.trim(),
            applicantEmail: applicantEmail.trim() || undefined,
          }),
        });
        if (!res.ok) {
          const err = (await res.json()) as { error?: string };
          throw new Error(err.error || 'Unable to submit application');
        }
      }
      setSubmittedRoles((prev) => [...prev, appliedRole]);
      pushToast({ title: 'Application Submitted', description: `${applicantName.trim()} · ${appliedRole}`, tone: 'success' });
      setAppliedRole(null);
      setApplicantName('');
      setApplicantEmail('');
    } catch (err) {
      setJobError(err instanceof Error ? err.message : 'Unable to submit application');
    } finally {
      setJobSubmitting(false);
    }
  };

  const handleNewsletterSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setNewsletterError(null);
    if (!newsletterEmail.includes('@')) {
      setNewsletterError('Please provide a valid email address.');
      return;
    }
    setNewsletterSubmitting(true);
    try {
      if (adapterId !== 'mock') {
        const token = await getIdToken();
        if (!token || user.id === 'guest' || !user.emailVerified) {
          throw new Error('Verified sign-in is required to subscribe to dispatches.');
        }
        const res = await fetch('/api/inquiries', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({
            kind: 'newsletter',
            branchId,
            email: newsletterEmail.trim(),
          }),
        });
        if (!res.ok) {
          const err = (await res.json()) as { error?: string };
          throw new Error(err.error || 'Unable to subscribe');
        }
      }
      setNewsletterSaved(true);
      pushToast({ title: 'Subscribed to Seasonal Dispatches', description: newsletterEmail.trim(), tone: 'success' });
      setNewsletterEmail('');
    } catch (err) {
      setNewsletterError(err instanceof Error ? err.message : 'Unable to complete subscription');
    } finally {
      setNewsletterSubmitting(false);
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 space-y-16">
      <div className="border-b border-stone-200 dark:border-stone-800 pb-6 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div className="space-y-2">
          <p className="text-xs text-stone-500">Heritage, Culinary Brigade & Sustainability</p>
          <h1 className="font-display text-4xl font-semibold">About Maison Valmont</h1>
        </div>
        <button
          type="button"
          onClick={() => {
            const blob = new Blob(
              ['Maison Valmont Press Kit 2026\nParis · Geneva · Milan\nTwo Michelin Stars & Relais & Châteaux'],
              { type: 'text/plain' }
            );
            const url = URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = url;
            a.download = 'maison-valmont-press-kit.txt';
            a.click();
            URL.revokeObjectURL(url);
          }}
          className="inline-flex items-center gap-1.5 rounded-lg border border-stone-300 dark:border-stone-700 px-3.5 py-2 text-xs font-medium hover:bg-stone-100 dark:hover:bg-stone-800"
        >
          <Download className="w-3.5 h-3.5" aria-hidden="true" />
          Download Press Kit
        </button>
      </div>

      {/* Story Timeline & Chef Team */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        <div className="lg:col-span-7 space-y-6">
          <h2 className="font-display text-2xl font-semibold">House Chronology & Awards</h2>
          <div className="space-y-4 border-t border-stone-200 dark:border-stone-800 pt-4 text-xs">
            {[
              { year: '1988', title: 'Founding on Rue Saint-Honoré', desc: 'Restored an 18th-century limestone courtyard townhouse into a 24-seat dining salon.' },
              { year: '2014', title: 'Second Michelin Star & Geneva Opening', desc: 'Chef Laurent Mercier joined as Culinary Director alongside Lake Geneva sanctuary launch.' },
              { year: '2024', title: 'Green Key & Net-Zero Kitchen Certification', desc: '100% renewable thermal hydro-heating and farm-direct closed-loop composting.' },
            ].map((item) => (
              <div key={item.year} className="grid grid-cols-12 gap-4 py-2 border-b border-stone-100 dark:border-stone-800">
                <span className="col-span-2 font-mono font-semibold text-[var(--mv-accent)]">{item.year}</span>
                <div className="col-span-10">
                  <p className="font-semibold text-sm">{item.title}</p>
                  <p className="text-stone-600 dark:text-stone-400 mt-0.5">{item.desc}</p>
                </div>
              </div>
            ))}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-2 text-xs">
            <div className="rounded-lg border border-stone-200 dark:border-stone-800 p-3 space-y-1">
              <Award className="w-4 h-4 text-[var(--mv-accent-secondary)]" aria-hidden="true" />
              <p className="font-semibold">Michelin Two Stars</p>
              <p className="text-stone-500">2014 – 2026 Continuous</p>
            </div>
            <div className="rounded-lg border border-stone-200 dark:border-stone-800 p-3 space-y-1">
              <Leaf className="w-4 h-4 text-[var(--mv-accent)]" aria-hidden="true" />
              <p className="font-semibold">Green Key Certified</p>
              <p className="text-stone-500">100% Zero Single-Use Plastic</p>
            </div>
            <div className="rounded-lg border border-stone-200 dark:border-stone-800 p-3 space-y-1">
              <Newspaper className="w-4 h-4 text-stone-500" aria-hidden="true" />
              <p className="font-semibold">Condé Nast Gold List</p>
              <p className="text-stone-500">Featured European Sanctuary</p>
            </div>
          </div>
        </div>

        {/* Team & Masonry Gallery */}
        <div className="lg:col-span-5 grid grid-cols-2 gap-3">
          <div className="relative aspect-square rounded-xl overflow-hidden border border-stone-200 dark:border-stone-800">
            <Image src="/images/chef-portrait.jpg" alt="Chef Laurent Mercier" fill priority referrerPolicy="no-referrer" className="object-cover" sizes="260px" />
          </div>
          <div className="relative aspect-square rounded-xl overflow-hidden border border-stone-200 dark:border-stone-800">
            <Image src="/images/cocktail-sommelier.jpg" alt="Master Sommelier Cellar" fill referrerPolicy="no-referrer" className="object-cover" sizes="260px" />
          </div>
          <div className="col-span-2 relative h-44 rounded-xl overflow-hidden border border-stone-200 dark:border-stone-800">
            <Image src="/images/spa-thermal.jpg" alt="Thermal Stone Architecture" fill referrerPolicy="no-referrer" className="object-cover" sizes="520px" />
          </div>
        </div>
      </section>

      {/* Editorial Journal / Blog */}
      <section className="space-y-4">
        <h2 className="font-display text-2xl font-semibold">Culinary & Architectural Journal</h2>
        {contentLoading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="h-36 rounded-xl bg-stone-100 dark:bg-stone-900 animate-pulse" />
            <div className="h-36 rounded-xl bg-stone-100 dark:bg-stone-900 animate-pulse" />
          </div>
        ) : blogs.length === 0 ? (
          <p className="text-xs text-stone-500">No editorial dispatches published yet.</p>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {blogs.map((post) => (
              <article key={post.id} className="rounded-xl bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-800 p-6 space-y-3">
                <p className="text-xs text-stone-500">{post.category} · {post.date}</p>
                <h3 className="font-display text-2xl font-semibold">{post.title}</h3>
                <p className="text-xs text-stone-600 dark:text-stone-400 leading-relaxed">{post.body}</p>
              </article>
            ))}
          </div>
        )}
      </section>

      {/* Reviews Histogram, Filter, List & Submission Form */}
      <section id="reviews" className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        <div className="lg:col-span-7 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="font-display text-2xl font-semibold">Guest Reviews & Ratings</h2>
            <div className="flex items-center gap-2 text-xs">
              <select
                value={reviewDomain}
                onChange={(e) => setReviewDomain(e.target.value as 'all' | 'dining' | 'hotel' | 'spa')}
                aria-label="Filter reviews by domain"
                className="rounded-lg border border-stone-300 dark:border-stone-700 bg-white dark:bg-stone-900 px-2.5 py-1.5"
              >
                <option value="all">All Areas</option>
                <option value="dining">Dining</option>
                <option value="hotel">Hotel</option>
                <option value="spa">Spa</option>
              </select>
              <select
                value={reviewSort}
                onChange={(e) => setReviewSort(e.target.value as 'newest' | 'highest')}
                aria-label="Sort reviews"
                className="rounded-lg border border-stone-300 dark:border-stone-700 bg-white dark:bg-stone-900 px-2.5 py-1.5"
              >
                <option value="newest">Newest</option>
                <option value="highest">Highest Rated</option>
              </select>
            </div>
          </div>

          <div className="rounded-xl bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-800 p-4 space-y-2 text-xs">
            {histogram.map((row) => (
              <div key={row.stars} className="flex items-center gap-3">
                <span className="w-12 font-mono">{row.stars} star</span>
                <div className="flex-1 h-2 rounded-full bg-stone-100 dark:bg-stone-800 overflow-hidden">
                  <div className="h-full bg-[var(--mv-accent-secondary)]" style={{ width: `${row.pct}%` }} />
                </div>
                <span className="w-10 text-end font-mono tabular-nums text-stone-500">{row.count}</span>
              </div>
            ))}
          </div>

          {reviewsLoading ? (
            <div className="h-32 rounded-xl bg-stone-100 dark:bg-stone-900 animate-pulse" />
          ) : filteredReviews.length === 0 ? (
            <div className="rounded-xl border border-stone-200 dark:border-stone-800 p-6 text-center text-xs text-stone-500">
              No verified reflections for this filter yet.
            </div>
          ) : (
            <div className="space-y-3">
              {filteredReviews.map((rev) => (
                <div key={rev.id} className="rounded-xl bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-800 p-5 space-y-2 text-xs">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-1 text-[var(--mv-accent-secondary)]">
                      {Array.from({ length: rev.rating }).map((_, i) => (
                        <Star key={i} className="w-3.5 h-3.5 fill-current" aria-hidden="true" />
                      ))}
                    </div>
                    <span className="text-stone-500 capitalize">{rev.domain} · {rev.authorName}</span>
                  </div>
                  <p className="font-semibold text-sm">{rev.title}</p>
                  <p className="text-stone-600 dark:text-stone-300">{rev.comment}</p>
                  {rev.reply && (
                    <p className="pt-2 border-t border-stone-100 dark:border-stone-800 text-stone-500 italic">
                      House Response: {rev.reply}
                    </p>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>

        <form onSubmit={submitReview} className="lg:col-span-5 rounded-xl bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-800 p-6 space-y-4 h-fit">
          <h3 className="font-display text-xl font-semibold">Leave a Verified Reflection</h3>
          {reviewError && (
            <div role="alert" className="rounded-lg bg-red-50 dark:bg-red-950/30 text-red-700 dark:text-red-300 px-3 py-2 text-xs">
              {reviewError}
            </div>
          )}
          {user.id === 'guest' && (
            <div className="rounded-lg border border-stone-200 dark:border-stone-800 p-3 flex items-center justify-between gap-2 text-xs">
              <span className="text-stone-600 dark:text-stone-300">Verified reflections require Google Sign-In.</span>
              <button
                type="button"
                onClick={() => void signInWithGoogle()}
                className="rounded-lg border border-stone-300 dark:border-stone-700 px-3 py-1 font-medium hover:bg-stone-100 dark:hover:bg-stone-800 whitespace-nowrap"
              >
                Sign in with Google
              </button>
            </div>
          )}
          <div className="grid grid-cols-2 gap-3 text-xs">
            <select
              value={newRevDomain}
              onChange={(e) => setNewRevDomain(e.target.value as 'dining' | 'hotel' | 'spa')}
              aria-label="Review area"
              className="rounded-lg border border-stone-300 dark:border-stone-700 bg-white dark:bg-stone-900 px-3 py-2"
            >
              <option value="dining">Dining</option>
              <option value="hotel">Hotel Suite</option>
              <option value="spa">Thermal Spa</option>
            </select>
            <select
              value={newRevRating}
              onChange={(e) => setNewRevRating(Number(e.target.value))}
              aria-label="Star rating"
              className="rounded-lg border border-stone-300 dark:border-stone-700 bg-white dark:bg-stone-900 px-3 py-2"
            >
              {[5, 4, 3, 2, 1].map((n) => (
                <option key={n} value={n}>{n} Stars</option>
              ))}
            </select>
          </div>
          <input
            type="text"
            required
            value={newRevAuthor}
            onChange={(e) => setNewRevAuthor(e.target.value)}
            placeholder={user.id !== 'guest' ? user.fullName : 'Your Name'}
            aria-label="Reviewer Name"
            className="w-full rounded-lg border border-stone-300 dark:border-stone-700 bg-transparent px-3 py-2 text-xs"
          />
          <input
            type="text"
            required
            value={newRevTitle}
            onChange={(e) => setNewRevTitle(e.target.value)}
            placeholder="Headline"
            aria-label="Review Headline"
            className="w-full rounded-lg border border-stone-300 dark:border-stone-700 bg-transparent px-3 py-2 text-xs"
          />
          <textarea
            rows={3}
            required
            value={newRevComment}
            onChange={(e) => setNewRevComment(e.target.value)}
            placeholder="Share details of your experience..."
            aria-label="Review Comment"
            className="w-full rounded-lg border border-stone-300 dark:border-stone-700 bg-transparent px-3 py-2 text-xs"
          />
          <button
            type="submit"
            disabled={reviewSubmitting}
            className="w-full py-2.5 rounded-lg bg-[var(--mv-accent)] text-white text-xs font-medium disabled:opacity-50"
          >
            {reviewSubmitting ? 'Publishing...' : 'Publish Review'}
          </button>
        </form>
      </section>

      {/* FAQ, Careers & Newsletter */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        <div className="lg:col-span-6 space-y-3">
          <h2 className="font-display text-2xl font-semibold">Frequently Asked Questions</h2>
          {faqs.map((faq) => {
            const open = openFaqId === faq.id;
            return (
              <div key={faq.id} className="rounded-xl border border-stone-200 dark:border-stone-800 bg-white dark:bg-stone-900">
                <button
                  type="button"
                  onClick={() => setOpenFaqId(open ? null : faq.id)}
                  aria-expanded={open}
                  className="w-full px-4 py-3 text-start text-xs font-semibold flex items-center justify-between"
                >
                  <span>{faq.title}</span>
                  <span>{open ? '−' : '+'}</span>
                </button>
                {open && (
                  <p className="px-4 pb-3 text-xs text-stone-600 dark:text-stone-400 leading-relaxed">{faq.body}</p>
                )}
              </div>
            );
          })}
        </div>

        <div className="lg:col-span-6 space-y-6">
          <div className="rounded-xl bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-800 p-5 space-y-3">
            <h2 className="font-display text-xl font-semibold">Careers & Brigade Openings</h2>
            {careers.length === 0 ? (
              <p className="text-xs text-stone-500">All brigade positions are currently filled.</p>
            ) : (
              careers.map((job) => (
                <div key={job.id} className="border-t border-stone-100 dark:border-stone-800 pt-3 flex items-center justify-between gap-2 text-xs">
                  <div>
                    <p className="font-semibold">{job.title}</p>
                    <p className="text-stone-500">{job.category}</p>
                  </div>
                  {submittedRoles.includes(job.title) ? (
                    <span className="text-emerald-700 dark:text-emerald-400 font-medium">Applied</span>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setAppliedRole(job.title)}
                      className="rounded-lg border border-stone-300 dark:border-stone-700 px-3 py-1.5 font-medium"
                    >
                      Apply
                    </button>
                  )}
                </div>
              ))
            )}
            {appliedRole && (
              <form onSubmit={handleJobSubmit} className="pt-3 space-y-2">
                {jobError && <p className="text-xs text-red-600">{jobError}</p>}
                <div className="flex flex-col sm:flex-row gap-2">
                  <input
                    type="text"
                    required
                    value={applicantName}
                    onChange={(e) => setApplicantName(e.target.value)}
                    placeholder={`Apply for ${appliedRole} — Full Name`}
                    aria-label="Applicant full name"
                    className="flex-1 rounded-lg border border-stone-300 dark:border-stone-700 bg-transparent px-3 py-1.5 text-xs"
                  />
                  <input
                    type="email"
                    value={applicantEmail}
                    onChange={(e) => setApplicantEmail(e.target.value)}
                    placeholder="Email (optional)"
                    aria-label="Applicant email"
                    className="flex-1 rounded-lg border border-stone-300 dark:border-stone-700 bg-transparent px-3 py-1.5 text-xs"
                  />
                  <button
                    type="submit"
                    disabled={jobSubmitting}
                    className="rounded-lg bg-[var(--mv-accent)] text-white px-3 py-1.5 text-xs disabled:opacity-50"
                  >
                    {jobSubmitting ? 'Sending...' : 'Send'}
                  </button>
                </div>
              </form>
            )}
          </div>

          <form
            onSubmit={handleNewsletterSubmit}
            className="rounded-xl bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-800 p-5 space-y-3"
          >
            <h3 className="font-display text-lg font-semibold">Seasonal Cellar & Menu Dispatches</h3>
            {newsletterError && <p className="text-xs text-red-600">{newsletterError}</p>}
            {newsletterSaved ? (
              <p className="text-xs text-emerald-700 dark:text-emerald-400">
                You are subscribed to Maison Valmont seasonal dispatches.
              </p>
            ) : (
              <div className="flex gap-2">
                <input
                  type="email"
                  required
                  value={newsletterEmail}
                  onChange={(e) => setNewsletterEmail(e.target.value)}
                  placeholder="email@example.com"
                  aria-label="Newsletter email"
                  className="flex-1 rounded-lg border border-stone-300 dark:border-stone-700 bg-transparent px-3 py-2 text-xs"
                />
                <button
                  type="submit"
                  disabled={newsletterSubmitting}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-[var(--mv-accent)] text-white px-4 py-2 text-xs font-medium disabled:opacity-50"
                >
                  <Send className="w-3.5 h-3.5" aria-hidden="true" />
                  {newsletterSubmitting ? 'Joining...' : 'Join'}
                </button>
              </div>
            )}
          </form>
        </div>
      </section>

      {/* Commercial Product & Proprietary Licensing Notice */}
      <section className="rounded-xl bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-800 p-6 flex flex-col md:flex-row md:items-center justify-between gap-4 text-xs">
        <div className="space-y-1.5 max-w-3xl">
          <div className="flex items-center gap-2 font-semibold text-sm">
            <Scale className="w-4 h-4 text-[var(--mv-accent)]" aria-hidden="true" />
            <span>Commercial Product — Proprietary Software &amp; Licensing Notice</span>
          </div>
          <p className="text-stone-600 dark:text-stone-400 leading-relaxed">
            <strong>[PRODUCT_NAME]</strong> (distributed with the Maison Valmont enterprise hospitality template) is proprietary commercial software owned exclusively by{' '}
            <strong>[OWNER_LEGAL_NAME]</strong> (© [YEAR]). All source code, architecture, security rules, and visual assets are protected under copyright law. Redistribution, resale, sublicensing, or unauthorized white-label repackaging without a signed commercial license is strictly prohibited. Inquiries: <span className="font-mono">[CONTACT_EMAIL]</span>.
          </p>
        </div>
        <Link
          href="/legal"
          className="shrink-0 rounded-lg border border-stone-300 dark:border-stone-700 px-4 py-2 font-medium hover:bg-stone-100 dark:hover:bg-stone-800 whitespace-nowrap"
        >
          View Commercial License &amp; Legal
        </Link>
      </section>
    </div>
  );
}
