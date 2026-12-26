import { ChangeDetectionStrategy, Component, computed, input, signal } from '@angular/core';

/** Media for public cards: CMS photos take priority; approved illustrations are labeled. */
@Component({
  selector: 'app-card-photo',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (resolved(); as url) {
      <img
        [src]="url"
        [alt]="isIllustrative() ? fallbackAlt() : alt()"
        width="640"
        height="360"
        [loading]="eager() ? 'eager' : 'lazy'"
        decoding="async"
        (error)="onError(url)"
      />
      @if (isIllustrative()) {
        <span class="photo-label">Illustrative photo</span>
      }
    } @else {
      <span class="photo-unavailable" aria-hidden="true">
        <svg
          viewBox="0 0 24 24"
          width="32"
          height="32"
          fill="none"
          stroke="currentColor"
          stroke-width="1.5"
        >
          <rect x="3" y="3" width="18" height="18" rx="2" />
          <path d="m3 17 5-5 4 4 3-3 6 6" />
          <circle cx="15" cy="8" r="2" />
        </svg>
      </span>
    }
  `,
  styles: [
    `
      :host {
        display: block;
        position: relative;
        width: 100%;
        height: 100%;
      }
      img {
        display: block;
        width: 100%;
        height: 100%;
        object-fit: cover;
      }
      .photo-label {
        position: absolute;
        inset-inline-end: 12px;
        inset-block-end: 12px;
        padding: 4px 8px;
        border-radius: var(--radius-button);
        color: var(--text-inverse);
        background: var(--color-navy);
        font-size: var(--fs-xs);
        font-weight: 500;
        line-height: 1.4;
      }
      .photo-unavailable {
        display: grid;
        place-items: center;
        width: 100%;
        height: 100%;
        color: var(--brand-primary);
        background: var(--brand-primary-soft);
      }
    `,
  ],
})
export class CardPhotoComponent {
  readonly url = input<string | null>(null);
  readonly alt = input('');
  readonly fallback = input<string | null>(null);
  readonly fallbackAlt = input('');
  readonly illustrative = input(false);
  readonly eager = input(false);

  private readonly failed = signal<ReadonlySet<string>>(new Set());
  protected readonly resolved = computed(() => {
    const url = this.url();
    const fallback = this.fallback();
    const failed = this.failed();
    if (url && !failed.has(url)) return url;
    return fallback && !failed.has(fallback) ? fallback : null;
  });
  protected readonly isIllustrative = computed(
    () => !!this.resolved() && (this.illustrative() || this.resolved() === this.fallback()),
  );

  protected onError(url: string): void {
    this.failed.update((previous) => new Set([...previous, url]));
  }
}
