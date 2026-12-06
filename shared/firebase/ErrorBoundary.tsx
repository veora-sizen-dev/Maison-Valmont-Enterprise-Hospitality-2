'use client';
/*
 * Copyright (c) [YEAR] [OWNER_LEGAL_NAME]. All rights reserved.
 * Licensed under the Proprietary Commercial License (SEE LICENSE IN LICENSE).
 */

import React from 'react';
import { AlertTriangle, RotateCcw } from 'lucide-react';

interface State {
  hasError: boolean;
  message: string;
}

export class FirebaseErrorBoundary extends React.Component<
  { children: React.ReactNode },
  State
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: Error): State {
    let display = error.message || 'An unexpected application error occurred.';
    try {
      const parsed = JSON.parse(display) as { error?: string; operationType?: string; path?: string };
      if (parsed && parsed.error && parsed.operationType) {
        display = `Data access interrupted during ${parsed.operationType}${parsed.path ? ` (${parsed.path})` : ''}: ${parsed.error}`;
      }
    } catch {
      // Non-JSON runtime error
    }
    return { hasError: true, message: display };
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-[60vh] flex items-center justify-center px-6 py-16">
          <div className="max-w-md w-full border border-[var(--mv-border)] rounded-[var(--mv-radius)] bg-[var(--mv-surface)] p-8 text-center shadow-[var(--mv-shadow-elevated)] space-y-4">
            <div className="w-12 h-12 mx-auto rounded-full bg-[var(--mv-error)]/10 text-[var(--mv-error)] flex items-center justify-center">
              <AlertTriangle className="w-6 h-6" />
            </div>
            <h2 className="font-serif text-2xl font-semibold text-[var(--mv-text)]">
              Unable to complete request
            </h2>
            <p className="text-sm text-[var(--mv-text-muted)] leading-relaxed">
              {this.state.message}
            </p>
            <button
              type="button"
              onClick={() => {
                this.setState({ hasError: false, message: '' });
                window.location.reload();
              }}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-[var(--mv-radius)] bg-[var(--mv-primary)] text-[var(--mv-surface)] text-sm font-medium cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" /> Reload Experience
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
