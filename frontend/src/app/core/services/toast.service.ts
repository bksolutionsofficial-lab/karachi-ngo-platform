import { Injectable, signal } from '@angular/core';

export type ToastTone = 'success' | 'error' | 'warning' | 'info';

export interface Toast {
  id: number;
  tone: ToastTone;
  title: string;
  message?: string;
  /** Auto-dismiss delay in ms; 0 keeps the toast until dismissed. */
  duration: number;
}

/** Accessible toast notifications. Rendering lives in `ToastOutletComponent`. */
@Injectable({ providedIn: 'root' })
export class ToastService {
  private readonly itemsSignal = signal<Toast[]>([]);
  private sequence = 0;

  readonly items = this.itemsSignal.asReadonly();

  success(title: string, message?: string): void {
    this.push('success', title, message);
  }

  error(title: string, message?: string): void {
    this.push('error', title, message, 8000);
  }

  warning(title: string, message?: string): void {
    this.push('warning', title, message, 6000);
  }

  info(title: string, message?: string): void {
    this.push('info', title, message);
  }

  dismiss(id: number): void {
    this.itemsSignal.update((toasts) => toasts.filter((toast) => toast.id !== id));
  }

  private push(tone: ToastTone, title: string, message?: string, duration = 4500): void {
    const toast: Toast = { id: ++this.sequence, tone, title, message, duration };
    this.itemsSignal.update((toasts) => [...toasts, toast]);
    if (duration > 0) {
      setTimeout(() => this.dismiss(toast.id), duration);
    }
  }
}
