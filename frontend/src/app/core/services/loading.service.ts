import { computed, Injectable, signal } from '@angular/core';

/** Counts in-flight requests so concurrent calls do not flicker the progress bar. */
@Injectable({ providedIn: 'root' })
export class LoadingService {
  private readonly active = signal(0);
  readonly busy = computed(() => this.active() > 0);

  start(): void {
    this.active.update((count) => count + 1);
  }

  stop(): void {
    this.active.update((count) => Math.max(0, count - 1));
  }
}
