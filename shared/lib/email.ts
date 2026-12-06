/*
 * Copyright (c) [YEAR] [OWNER_LEGAL_NAME]. All rights reserved.
 * Licensed under the Proprietary Commercial License (SEE LICENSE IN LICENSE).
 */
export interface TransactionalEmailRequest {
  to: string;
  subject: string;
  html: string;
  text: string;
  replyTo?: string;
}

export interface TransactionalEmailResult {
  status: 'sent' | 'skipped_unconfigured' | 'failed';
  messageId?: string;
  error?: string;
}

export async function sendTransactionalEmail(
  payload: TransactionalEmailRequest
): Promise<TransactionalEmailResult> {
  const apiKey = process.env.RESEND_API_KEY?.trim();
  const fromAddress =
    process.env.RESEND_FROM_EMAIL?.trim() || 'concierge@maisonvalmont.example';

  if (!apiKey) {
    return {
      status: 'skipped_unconfigured',
      error: 'RESEND_API_KEY is not configured on the server.',
    };
  }

  try {
    const res = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        from: fromAddress,
        to: [payload.to],
        subject: payload.subject,
        html: payload.html,
        text: payload.text,
        ...(payload.replyTo ? { reply_to: payload.replyTo } : {}),
      }),
    });

    const data = (await res.json().catch(() => ({}))) as { id?: string; message?: string };
    if (!res.ok) {
      return {
        status: 'failed',
        error: data?.message || `Email provider returned HTTP ${res.status}`,
      };
    }

    return {
      status: 'sent',
      messageId: data.id,
    };
  } catch (err) {
    return {
      status: 'failed',
      error: err instanceof Error ? err.message : 'Email delivery error',
    };
  }
}

export function escapeHtml(input: string): string {
  return input
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}
