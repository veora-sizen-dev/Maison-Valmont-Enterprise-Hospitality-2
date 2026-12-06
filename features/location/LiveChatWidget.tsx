'use client';
/*
 * Copyright (c) [YEAR] [OWNER_LEGAL_NAME]. All rights reserved.
 * Licensed under the Proprietary Commercial License (SEE LICENSE IN LICENSE).
 */

import React, { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { MessageSquare, Phone, Send, X } from 'lucide-react';
import { usePlatformData } from '../../shared/api/dal/PlatformDataProvider';
import { useAuth } from '../../shared/api/auth/AuthProvider';
import { useI18n } from '../../shared/i18n/I18nProvider';
import { generateRecordId } from '../../shared/lib/hospitality-math';
import {
  ConciergeMessageRecord,
  listOwnedCollection,
} from '../../shared/api/adapters/firebase-adapter';

interface ChatLink {
  label: string;
  href: string;
}

interface ChatMessage {
  id: string;
  sender: 'guest' | 'concierge';
  text: string;
  time: string;
  links?: ChatLink[];
}

interface ConciergeQuotaStatus {
  configured: boolean;
  callerDailyRemaining: number;
  callerDailyLimit: number;
  branchDailyRemaining: number;
  branchDailyLimit: number;
}

export function LiveChatWidget() {
  const { activeBranch, branchId, adapterId } = usePlatformData();
  const { user, getIdToken } = useAuth();
  const { locale, t } = useI18n();
  const [open, setOpen] = useState(false);
  const [input, setInput] = useState('');
  const [typing, setTyping] = useState(false);
  const [threadMessages, setThreadMessages] = useState<ChatMessage[]>([]);
  const [quota, setQuota] = useState<ConciergeQuotaStatus | null>(null);
  const messagesEndRef = useRef<HTMLDivElement | null>(null);

  const greeting: ChatMessage = {
    id: 'm-greeting',
    sender: 'concierge',
    text: `Good day from ${activeBranch.name}. Our concierge and sommelier desk is ready to assist with dining, suite requests, or airport transfers.`,
    time: 'Now',
  };
  const messages = [greeting, ...threadMessages];

  useEffect(() => {
    if (open) {
      messagesEndRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
    }
  }, [open, threadMessages.length, typing]);

  useEffect(() => {
    if (!open) return;
    let active = true;
    const loadQuota = async () => {
      try {
        const headers: Record<string, string> = {};
        if (user.id !== 'guest' && user.emailVerified) {
          const token = await getIdToken();
          if (token) headers.Authorization = `Bearer ${token}`;
        }
        const res = await fetch(
          `/api/concierge/chat?branchId=${encodeURIComponent(branchId)}`,
          { headers }
        );
        if (!res.ok || !active) return;
        const data = (await res.json()) as {
          configured?: boolean;
          usage?: {
            callerDailyRemaining: number;
            callerDailyLimit: number;
            branchDailyRemaining: number;
            branchDailyLimit: number;
          };
        };
        if (active && data.usage) {
          setQuota({
            configured: Boolean(data.configured),
            ...data.usage,
          });
        }
      } catch {
        // Non-fatal quota status fetch
      }
    };
    void loadQuota();
    return () => {
      active = false;
    };
  }, [open, branchId, user.id, user.emailVerified, getIdToken]);

  useEffect(() => {
    let active = true;
    if (!open || user.id === 'guest') {
      return () => {
        active = false;
      };
    }
    void listOwnedCollection<ConciergeMessageRecord>('concierge_threads').then((rows) => {
      if (!active || rows.length === 0) return;
      const sorted = [...rows]
        .filter((r) => r.branchId === branchId)
        .sort((a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime())
        .map((r) => ({
          id: r.id,
          sender: r.sender,
          text: r.text,
          time: new Date(r.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        }));
      setThreadMessages(sorted);
    });
    return () => {
      active = false;
    };
  }, [open, user.id, branchId]);

  const sendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    const text = input.trim();
    if (!text || typing) return;

    const priorHistory = threadMessages.slice(-8).map((m) => ({
      sender: m.sender,
      text: m.text,
    }));

    const guestMsg: ChatMessage = {
      id: generateRecordId('MSG'),
      sender: 'guest',
      text,
      time: 'Just now',
    };
    setThreadMessages((prev) => [...prev, guestMsg]);
    setInput('');
    setTyping(true);

    try {
      const headers: Record<string, string> = {
        'Content-Type': 'application/json',
      };
      if (adapterId === 'firebase' && user.id !== 'guest' && user.emailVerified) {
        const token = await getIdToken();
        if (token) {
          headers.Authorization = `Bearer ${token}`;
          void fetch('/api/inquiries', {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              Authorization: `Bearer ${token}`,
            },
            body: JSON.stringify({
              kind: 'concierge_chat',
              branchId,
              message: text,
            }),
          }).catch(() => undefined);
        }
      }

      const res = await fetch('/api/concierge/chat', {
        method: 'POST',
        headers,
        body: JSON.stringify({
          branchId,
          message: text,
          locale,
          history: priorHistory,
        }),
      });
      const json = (await res.json()) as {
        reply?: string;
        suggestedLinks?: ChatLink[];
        error?: string;
        code?: string;
        usage?: {
          callerDailyRemaining: number;
          callerDailyLimit: number;
          branchDailyRemaining: number;
          branchDailyLimit: number;
        };
      };

      if (json.usage) {
        setQuota((prev) => ({
          configured: json.code !== 'AI_UNCONFIGURED' && (prev?.configured ?? true),
          ...json.usage!,
        }));
      }

      if (!res.ok || !json.reply) {
        const notice =
          json.code === 'AI_UNCONFIGURED'
            ? `Automated concierge responses are offline right now. Please call the ${activeBranch.shortName} duty desk directly at ${activeBranch.phone} or message via WhatsApp.`
            : json.error ||
              `Our ${activeBranch.shortName} duty concierge is available directly at ${activeBranch.phone} for immediate assistance.`;
        setThreadMessages((prev) => [
          ...prev,
          {
            id: generateRecordId('MSG'),
            sender: 'concierge',
            text: notice,
            time: 'Just now',
            links: [
              { label: t('hero.ctaPrimary', 'Explore Menu'), href: '/menu' },
              { label: t('common.reserveTable', 'Reserve a Table'), href: '/reservations' },
            ],
          },
        ]);
        return;
      }

      setThreadMessages((prev) => [
        ...prev,
        {
          id: generateRecordId('MSG'),
          sender: 'concierge',
          text: json.reply!,
          time: 'Just now',
          links: Array.isArray(json.suggestedLinks) ? json.suggestedLinks : undefined,
        },
      ]);
    } catch {
      setThreadMessages((prev) => [
        ...prev,
        {
          id: generateRecordId('MSG'),
          sender: 'concierge',
          text: `Unable to reach desk automatically right now. Please call ${activeBranch.phone} for immediate assistance.`,
          time: 'Just now',
        },
      ]);
    } finally {
      setTyping(false);
    }
  };

  return (
    <div className="fixed bottom-20 md:bottom-6 end-5 z-40 no-print flex flex-col items-end gap-2">
      {open && (
        <div
          className="w-80 sm:w-96 rounded-xl bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-800 shadow-2xl overflow-hidden"
          role="dialog"
          aria-label="Concierge Live Desk"
        >
          <div className="flex items-center justify-between px-4 py-3 bg-[var(--mv-accent)] text-white">
            <div>
              <p className="text-sm font-semibold">{t('concierge.title', 'Concierge & Guest Desk')}</p>
              <p className="text-xs opacity-85">{activeBranch.name}</p>
            </div>
            <button type="button" onClick={() => setOpen(false)} aria-label="Close concierge chat" className="p-1">
              <X className="w-4 h-4" />
            </button>
          </div>
          {quota && (
            <div className="px-4 py-1.5 border-b border-stone-100 dark:border-stone-800 bg-stone-50/70 dark:bg-stone-950/60 flex items-center justify-between text-[11px] text-stone-500 dark:text-stone-400">
              <span>
                {quota.configured
                  ? t('concierge.quotaLabel', 'AI replies remaining today')
                  : t('concierge.offlineStatus', 'Automated AI desk paused — duty phone active')}
              </span>
              {quota.configured && (
                <span className="font-mono tabular-nums font-medium text-stone-700 dark:text-stone-300">
                  {quota.callerDailyRemaining}/{quota.callerDailyLimit}
                </span>
              )}
            </div>
          )}
          <div className="p-4 h-64 overflow-y-auto space-y-3 text-xs">
            {messages.map((m) => (
              <div
                key={m.id}
                className={`flex flex-col ${m.sender === 'guest' ? 'items-end' : 'items-start'}`}
              >
                <div
                  className={`max-w-[85%] rounded-lg px-3 py-2 leading-relaxed whitespace-pre-wrap ${
                    m.sender === 'guest'
                      ? 'bg-[var(--mv-accent)] text-white'
                      : 'bg-stone-100 dark:bg-stone-800 text-stone-800 dark:text-stone-200'
                  }`}
                >
                  {m.text}
                </div>
                {m.links && m.links.length > 0 && (
                  <div className="mt-1.5 flex flex-wrap gap-1.5">
                    {m.links.map((link) => (
                      <Link
                        key={link.href}
                        href={link.href}
                        onClick={() => setOpen(false)}
                        className="rounded-md border border-stone-200 dark:border-stone-700 bg-white dark:bg-stone-950 px-2 py-1 text-[11px] font-medium text-[var(--mv-accent)] hover:underline"
                      >
                        {link.label}
                      </Link>
                    ))}
                  </div>
                )}
                <span className="text-[11px] text-stone-400 mt-1">{m.time}</span>
              </div>
            ))}
            {typing && (
              <div className="text-xs text-stone-400 italic">{t('concierge.typing', 'Concierge is typing...')}</div>
            )}
            <div ref={messagesEndRef} />
          </div>
          <div className="px-4 py-2 border-t border-stone-200 dark:border-stone-800 flex items-center justify-between text-xs text-stone-500">
            <a
              href={`tel:${activeBranch.phone.replace(/\s+/g, '')}`}
              dir="ltr"
              className="inline-flex items-center gap-1 hover:underline"
            >
              <Phone className="w-3 h-3" aria-hidden="true" />
              {t('concierge.call', 'Call')} {activeBranch.phone}
            </a>
            <a
              href={`https://wa.me/${activeBranch.whatsapp.replace(/[^\d]/g, '')}`}
              target="_blank"
              rel="noreferrer"
              className="hover:underline"
            >
              {t('concierge.whatsapp', 'WhatsApp Desk')}
            </a>
          </div>
          <form onSubmit={sendMessage} className="p-3 border-t border-stone-200 dark:border-stone-800 flex gap-2">
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder={t('concierge.placeholder', 'Ask about tables, transfers, suites...')}
              aria-label="Concierge message"
              disabled={typing || (quota !== null && quota.configured && quota.callerDailyRemaining <= 0)}
              className="flex-1 rounded-lg border border-stone-300 dark:border-stone-700 bg-transparent px-3 py-1.5 text-xs disabled:opacity-60"
            />
            <button
              type="submit"
              aria-label="Send concierge message"
              disabled={
                typing ||
                !input.trim() ||
                (quota !== null && quota.configured && quota.callerDailyRemaining <= 0)
              }
              className="rounded-lg bg-[var(--mv-accent)] text-white p-2 hover:opacity-90 disabled:opacity-50"
            >
              <Send className="w-3.5 h-3.5 rtl:-scale-x-100" />
            </button>
          </form>
        </div>
      )}

      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-label="Open concierge support chat"
        className="inline-flex items-center gap-2 rounded-full bg-[var(--mv-accent)] text-white px-4 py-2.5 text-xs font-medium shadow-lg hover:opacity-95 transition-opacity"
      >
        <MessageSquare className="w-4 h-4" aria-hidden="true" />
        <span className="hidden sm:inline">{t('concierge.button', 'Concierge')}</span>
      </button>
    </div>
  );
}
