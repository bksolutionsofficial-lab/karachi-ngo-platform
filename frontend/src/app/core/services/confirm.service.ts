import { Injectable, signal } from '@angular/core';

export interface ConfirmOptions {
  title: string;
  message: string;
  confirmLabel?: string;
  cancelLabel?: string;
  tone?: 'default' | 'danger';
}

interface PendingConfirm extends ConfirmOptions {
  resolve: (confirmed: boolean) => void;
}

/**
 * Promise-based confirmation dialog backed by a single signal-rendered component, so destructive
 * actions always go through an explicit, accessible confirmation instead of `window.confirm`.
 */
@Injectable({ providedIn: 'root' })
export class ConfirmService {
  private readonly pendingSignal = signal<PendingConfirm | null>(null);
  readonly pending = this.pendingSignal.asReadonly();

  ask(options: ConfirmOptions): Promise<boolean> {
    // Only one dialog at a time; a new request resolves the previous one as cancelled.
    this.pendingSignal()?.resolve(false);
    return new Promise<boolean>((resolve) => {
      this.pendingSignal.set({ ...options, resolve });
    });
  }

  respond(confirmed: boolean): void {
    const pending = this.pendingSignal();
    this.pendingSignal.set(null);
    pending?.resolve(confirmed);
  }
}
