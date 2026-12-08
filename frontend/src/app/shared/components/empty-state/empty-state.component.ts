import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';

/**
 * The icons an empty state can use.
 *
 * Named rather than passed as glyphs, because the glyph was the problem: emoji render as a
 * different picture on every platform, cannot take a colour, and next to the licensed photography
 * and hand-drawn line icons they read as unfinished. These are 24×24 stroke paths in the same
 * family as the ones on the homepage.
 */
export type EmptyIcon =
  | 'document'
  | 'calendar'
  | 'camera'
  | 'news'
  | 'book'
  | 'compass'
  | 'search'
  | 'box'
  | 'lock'
  | 'bell'
  | 'check'
  | 'clock'
  | 'receipt'
  | 'image'
  | 'users'
  | 'clipboard';

const PATHS: Record<EmptyIcon, string> = {
  document: 'M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8l-5-5ZM14 3v5h5',
  calendar:
    'M8 2v4M16 2v4M3.5 9.5h17M5 5h14a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2Z',
  camera:
    'M3 8a2 2 0 0 1 2-2h2l1.5-2h7L17 6h2a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8Zm9 2.5a3.5 3.5 0 1 0 0 7 3.5 3.5 0 0 0 0-7Z',
  news: 'M4 5h13a2 2 0 0 1 2 2v11.5a1.5 1.5 0 0 1-1.5 1.5H5.5A1.5 1.5 0 0 1 4 18.5V5Zm0 0v13.5M7.5 9h7M7.5 12.5h7M7.5 16h4',
  book: 'M4 19.5A2.5 2.5 0 0 1 6.5 17H20M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2Z',
  compass: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18Zm3.5-12.5-2 5-5 2 2-5 5-2Z',
  search: 'M11 18a7 7 0 1 0 0-14 7 7 0 0 0 0 14Zm5.2-1.8L21 21',
  box: 'M21 8v8a2 2 0 0 1-1 1.7l-7 4a2 2 0 0 1-2 0l-7-4A2 2 0 0 1 3 16V8a2 2 0 0 1 1-1.7l7-4a2 2 0 0 1 2 0l7 4A2 2 0 0 1 21 8Zm-9 13V12m0 0L3.3 7.3M12 12l8.7-4.7',
  lock: 'M7 10V7a5 5 0 0 1 10 0v3M5.5 10h13a1.5 1.5 0 0 1 1.5 1.5v8a1.5 1.5 0 0 1-1.5 1.5h-13A1.5 1.5 0 0 1 4 19.5v-8A1.5 1.5 0 0 1 5.5 10Z',
  bell: 'M18 8a6 6 0 1 0-12 0c0 5-2 6-2 6h16s-2-1-2-6M13.7 20a2 2 0 0 1-3.4 0',
  check: 'M20 6 9 17l-5-5',
  clock: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18Zm0-13v5l3 2',
  receipt: 'M6 2h12a1 1 0 0 1 1 1v18l-3-2-2 2-2-2-2 2-3-2V3a1 1 0 0 1 1-1Zm3 5h6M9 11h6M9 15h3',
  image:
    'M4 5h16a1 1 0 0 1 1 1v12a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1Zm13 4a1.5 1.5 0 1 1-3 0 1.5 1.5 0 1 1 3 0ZM3.5 17l5-5 4 4 3-3 5 5',
  clipboard:
    'M9 4h6a1 1 0 0 1 1 1v1H8V5a1 1 0 0 1 1-1ZM8 4H6a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V6a2 2 0 0 0-2-2h-2M9 12h6M9 16h4',
  users:
    'M17 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2M9.5 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8Zm12.5 10v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75',
};

/**
 * Shown wherever a collection can legitimately be empty, with a next action where one exists.
 *
 * Empty is a normal state on this site — a gallery with no photographs yet, a report library
 * before the first report is published — so this component treats it as one: a quiet panel, a
 * plain explanation, and never a red error.
 */
@Component({
  selector: 'app-empty-state',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="empty" role="status">
      <span class="empty__icon" aria-hidden="true">
        <svg
          viewBox="0 0 24 24"
          width="24"
          height="24"
          fill="none"
          stroke="currentColor"
          stroke-width="1.5"
          stroke-linecap="round"
          stroke-linejoin="round"
        >
          <path [attr.d]="path()" />
        </svg>
      </span>
      <h3 class="empty__title">{{ title() }}</h3>
      @if (message()) {
        <p class="empty__message">{{ message() }}</p>
      }
      <div class="empty__action"><ng-content /></div>
    </div>
  `,
  styles: [
    `
      .empty {
        display: grid;
        justify-items: center;
        gap: var(--space-2);
        padding: clamp(2rem, 6vw, 3.5rem) var(--space-4);
        text-align: center;
        background: var(--surface-raised);
        border: 1px dashed var(--border-strong);
        border-radius: var(--radius-card);
      }

      .empty__icon {
        display: grid;
        place-items: center;
        width: var(--icon-box-lg);
        height: var(--icon-box-lg);
        border-radius: 50%;
        background: var(--surface-muted);
        color: var(--text-faint);
      }

      .empty__title {
        margin: var(--space-1) 0 0;
        font-family: var(--font-display);
        font-size: var(--text-lg);
        font-weight: 600;
        color: var(--text-heading);
        text-wrap: balance;
      }

      .empty__message {
        margin: 0;
        max-width: 46ch;
        color: var(--text-muted);
        font-size: var(--text-base);
        line-height: var(--leading-normal);
        text-wrap: pretty;
      }

      .empty__action:not(:empty) {
        margin-top: var(--space-3);
      }
    `,
  ],
})
export class EmptyStateComponent {
  readonly icon = input<EmptyIcon>('box');
  readonly title = input('Nothing here yet');
  readonly message = input('');

  protected readonly path = computed(() => PATHS[this.icon()] ?? PATHS.box);
}
