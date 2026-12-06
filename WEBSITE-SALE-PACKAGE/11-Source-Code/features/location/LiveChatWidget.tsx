'use client';
/*
 * Copyright (c) [YEAR] [OWNER_LEGAL_NAME]. All rights reserved.
 * Licensed under the Proprietary Commercial License (SEE LICENSE IN LICENSE).
 */

import React, { useEffect, useState } from 'react';
import { MessageSquare, Phone, Send, X } from 'lucide-react';
import { usePlatformData } from '../../shared/api/dal/PlatformDataProvider';
import { useAuth } from '../../shared/api/auth/AuthProvider';
import {
  ConciergeMessageRecord,
  listOwnedCollection,
} from '../../shared/api/adapters/firebase-adapter';

interface ChatMessage {
  id: string;
  sender: 'guest' | 'concierge';
  text: string;
  time: string;
}

export function LiveChatWidget() {
  const { activeBranch, branchId, adapterId } = usePlatformData();
  const { user, getIdToken } = useAuth();
  const [open, setOpen] = useState(false);
  const [input, setInput] = useState('');
  const [typing, setTyping] = useState(false);
  const [threadMessages, setThreadMessages] = useState<ChatMessage[]>([]);

  const greeting: ChatMessage = {
    id: 'm-greeting',
    sender: 'concierge',
    text: `Good day from ${activeBranch.name}. Our concierge and sommelier desk is ready to assist with dining, suite requests, or airport transfers.`,
    time: 'Now',
  };
  const messages = [greeting, ...threadMessages];

  useEffect(() => {
    let active = true;
    if (user.id === 'guest') {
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
  }, [user.id, branchId]);

  const sendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    const text = input.trim();
    if (!text) return;

    const guestMsg: ChatMessage = {
      id: `m-${Date.now()}`,
      sender: 'guest',
      text,
      time: 'Just now',
    };
    setThreadMessages((prev) => [...prev, guestMsg]);
    setInput('');
    setTyping(true);

    try {
      if (adapterId === 'mock') {
        setThreadMessages((prev) => [
          ...prev,
          {
            id: `m-${Date.now() + 1}`,
            sender: 'concierge',
            text: `Logged in offline preview mode for ${activeBranch.shortName}. In live deployments, our duty concierge replies via your verified guest portal or ${activeBranch.phone}.`,
            time: 'Just now',
          },
        ]);
        return;
      }

      const token = await getIdToken();
      if (!token || user.id === 'guest' || !user.emailVerified) {
        setThreadMessages((prev) => [
          ...prev,
          {
            id: `m-${Date.now() + 1}`,
            sender: 'concierge',
            text: `Please sign in with a verified account under /account to log a persistent concierge thread, or call ${activeBranch.phone} immediately.`,
            time: 'Just now',
          },
        ]);
        return;
      }

      const res = await fetch('/api/inquiries', {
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
      });
      const json = (await res.json()) as { id?: string; error?: string };
      if (!res.ok) {
        throw new Error(json.error || 'Unable to log concierge message');
      }

      setThreadMessages((prev) => [
        ...prev,
        {
          id: json.id || `m-${Date.now() + 1}`,
          sender: 'concierge',
          text: `Your message (${json.id || 'ticket logged'}) has been routed to the ${activeBranch.shortName} concierge desk. Call ${activeBranch.phone} for urgent requests.`,
          time: 'Just now',
        },
      ]);
    } catch {
      setThreadMessages((prev) => [
        ...prev,
        {
          id: `m-${Date.now() + 1}`,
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
    <div className="fixed bottom-20 md:bottom-6 right-5 z-40 no-print flex flex-col items-end gap-2">
      {open && (
        <div
          className="w-80 sm:w-96 rounded-xl bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-800 shadow-2xl overflow-hidden"
          role="dialog"
          aria-label="Concierge Live Desk"
        >
          <div className="flex items-center justify-between px-4 py-3 bg-[var(--mv-accent)] text-white">
            <div>
              <p className="text-sm font-semibold">Concierge & Guest Desk</p>
              <p className="text-xs opacity-85">{activeBranch.name}</p>
            </div>
            <button type="button" onClick={() => setOpen(false)} aria-label="Close concierge chat" className="p-1">
              <X className="w-4 h-4" />
            </button>
          </div>
          <div className="p-4 h-64 overflow-y-auto space-y-3 text-xs">
            {messages.map((m) => (
              <div
                key={m.id}
                className={`flex flex-col ${m.sender === 'guest' ? 'items-end' : 'items-start'}`}
              >
                <div
                  className={`max-w-[85%] rounded-lg px-3 py-2 leading-relaxed ${
                    m.sender === 'guest'
                      ? 'bg-[var(--mv-accent)] text-white'
                      : 'bg-stone-100 dark:bg-stone-800 text-stone-800 dark:text-stone-200'
                  }`}
                >
                  {m.text}
                </div>
                <span className="text-[11px] text-stone-400 mt-1">{m.time}</span>
              </div>
            ))}
            {typing && (
              <div className="text-xs text-stone-400 italic">Concierge is typing...</div>
            )}
          </div>
          <div className="px-4 py-2 border-t border-stone-200 dark:border-stone-800 flex items-center justify-between text-xs text-stone-500">
            <a href={`tel:${activeBranch.phone.replace(/\s+/g, '')}`} className="inline-flex items-center gap-1 hover:underline">
              <Phone className="w-3 h-3" aria-hidden="true" />
              Call {activeBranch.phone}
            </a>
            <a
              href={`https://wa.me/${activeBranch.whatsapp.replace(/[^\d]/g, '')}`}
              target="_blank"
              rel="noreferrer"
              className="hover:underline"
            >
              WhatsApp Desk
            </a>
          </div>
          <form onSubmit={sendMessage} className="p-3 border-t border-stone-200 dark:border-stone-800 flex gap-2">
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Ask about tables, transfers, suites..."
              aria-label="Concierge message"
              className="flex-1 rounded-lg border border-stone-300 dark:border-stone-700 bg-transparent px-3 py-1.5 text-xs"
            />
            <button
              type="submit"
              aria-label="Send concierge message"
              className="rounded-lg bg-[var(--mv-accent)] text-white p-2 hover:opacity-90"
            >
              <Send className="w-3.5 h-3.5" />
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
        <span className="hidden sm:inline">Concierge</span>
      </button>
    </div>
  );
}
