import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  input,
  output,
  viewChild,
  effect,
  OnDestroy,
} from '@angular/core';

/**
 * Accessible modal dialog.
 *
 * Implements the WAI-ARIA dialog pattern: role="dialog" + aria-modal, focus moved into the dialog
 * on open and restored on close, Escape closes, and Tab is trapped inside the dialog. Background
 * scrolling is locked while open.
 */
@Component({
  selector: 'app-modal',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (open()) {
      <div class="modal-backdrop" (click)="onBackdrop($event)">
        <div
          #dialog
          class="modal"
          [class]="'modal--' + size()"
          role="dialog"
          aria-modal="true"
          [attr.aria-labelledby]="titleId"
          [attr.aria-describedby]="description() ? descriptionId : null"
          tabindex="-1"
          (keydown)="onKeydown($event)"
        >
          <header class="modal__header">
            <h2 class="modal__title" [id]="titleId">{{ title() }}</h2>
            <button
              type="button"
              class="icon-btn modal__close"
              aria-label="Close dialog"
              (click)="closed.emit()"
            >
              <span aria-hidden="true">×</span>
            </button>
          </header>
          @if (description()) {
            <p class="modal__description" [id]="descriptionId">{{ description() }}</p>
          }
          <div class="modal__body"><ng-content /></div>
          <footer class="modal__footer"><ng-content select="[modal-footer]" /></footer>
        </div>
      </div>
    }
  `,
  styleUrl: './modal.component.scss',
})
export class ModalComponent implements OnDestroy {
  readonly open = input(false);
  readonly title = input.required<string>();
  readonly description = input('');
  readonly size = input<'sm' | 'md' | 'lg'>('md');
  readonly closed = output<void>();

  readonly titleId = `modal-title-${Math.random().toString(36).slice(2, 8)}`;
  readonly descriptionId = `modal-desc-${Math.random().toString(36).slice(2, 8)}`;

  private readonly dialogRef = viewChild<ElementRef<HTMLElement>>('dialog');
  private previouslyFocused: HTMLElement | null = null;

  constructor() {
    effect(() => {
      const dialog = this.dialogRef()?.nativeElement;
      if (this.open() && dialog) {
        this.previouslyFocused = document.activeElement as HTMLElement | null;
        document.body.style.overflow = 'hidden';
        queueMicrotask(() => this.focusFirst(dialog));
      } else if (!this.open()) {
        document.body.style.overflow = '';
        this.previouslyFocused?.focus?.();
      }
    });
  }

  ngOnDestroy(): void {
    document.body.style.overflow = '';
  }

  onBackdrop(event: MouseEvent): void {
    if (event.target === event.currentTarget) {
      this.closed.emit();
    }
  }

  onKeydown(event: KeyboardEvent): void {
    if (event.key === 'Escape') {
      event.preventDefault();
      this.closed.emit();
      return;
    }
    if (event.key !== 'Tab') {
      return;
    }
    const dialog = this.dialogRef()?.nativeElement;
    if (!dialog) {
      return;
    }
    const focusable = this.focusableElements(dialog);
    if (focusable.length === 0) {
      event.preventDefault();
      return;
    }
    const first = focusable[0];
    const last = focusable[focusable.length - 1];
    const active = document.activeElement;
    if (event.shiftKey && active === first) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && active === last) {
      event.preventDefault();
      first.focus();
    }
  }

  private focusFirst(dialog: HTMLElement): void {
    const focusable = this.focusableElements(dialog);
    (focusable[0] ?? dialog).focus();
  }

  private focusableElements(container: HTMLElement): HTMLElement[] {
    const selector =
      'a[href], button:not([disabled]), textarea:not([disabled]), input:not([disabled]):not([type="hidden"]), select:not([disabled]), [tabindex]:not([tabindex="-1"])';
    return Array.from(container.querySelectorAll<HTMLElement>(selector)).filter(
      (element) => element.offsetParent !== null,
    );
  }
}
