import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  computed,
  contentChild,
  input,
  effect,
  signal,
  viewChild,
} from '@angular/core';
import { NgControl, Validators } from '@angular/forms';

/**
 * Accessible form field wrapper.
 *
 * <p>Wraps a control projected as content and supplies: a real <label for>, generated ids,
 * `aria-describedby` wiring for hint + error text, `aria-invalid`, and a visible required marker.
 * The error text is announced politely so a screen-reader user learns about it without losing
 * their place.
 *
 * The control is discovered via contentChild(NgControl) so consumers keep writing plain Angular
 * reactive forms with `formControlName` — no custom control hierarchy to learn.
 */
@Component({
  selector: 'app-form-field',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="field" [class.field--invalid]="showError()">
      <label class="field__label" [attr.for]="controlId()">
        {{ label() }}
        @if (required()) {
          <span class="field__required" aria-hidden="true">*</span>
          <span class="sr-only">(required)</span>
        }
      </label>

      @if (hint()) {
        <p class="field__hint" [id]="hintId()">{{ hint() }}</p>
      }

      <div class="field__control" #controlHost>
        <ng-content />
      </div>

      @if (showError()) {
        <p class="field__error" [id]="errorId()" role="alert">{{ errorMessage() }}</p>
      } @else if (showCounter()) {
        <p class="field__counter" [id]="errorId()" aria-live="polite">
          {{ currentLength() }} / {{ maxLength() }} characters
        </p>
      }
    </div>
  `,
  styleUrl: './form-field.component.scss',
})
export class FormFieldComponent {
  readonly label = input.required<string>();
  readonly hint = input('');
  readonly required = input(false);
  /** Explicit id; when omitted one is generated and must also be set on the control. */
  readonly inputId = input<string>('');
  readonly maxLength = input<number | null>(null);

  private readonly generated = `field-${Math.random().toString(36).slice(2, 9)}`;
  private readonly controlHost = viewChild<ElementRef<HTMLElement>>('controlHost');
  protected readonly control = contentChild(NgControl);
  private readonly errorState = signal<string | null>(null);
  private readonly lengthState = signal<number>(0);

  readonly controlId = computed(() => this.inputId() || this.generated);
  readonly hintId = computed(() => `${this.controlId()}-hint`);
  readonly errorId = computed(() => `${this.controlId()}-error`);

  readonly describedBy = computed(() => {
    const ids: string[] = [];
    if (this.hint()) {
      ids.push(this.hintId());
    }
    if (this.showError() || this.showCounter()) {
      ids.push(this.errorId());
    }
    return ids.length ? ids.join(' ') : null;
  });

  constructor() {
    // React to the projected control's status/value without requiring the parent to wire it up.
    effect((onCleanup) => {
      const control = this.control();
      if (!control) {
        return;
      }
      const sync = () => {
        this.errorState.set(this.computeError(control));
        const value = control.value;
        this.lengthState.set(typeof value === 'string' ? value.length : 0);
        this.syncNativeAttributes();
      };
      sync();
      // `markAllAsTouched()` emits a TouchedChangeEvent, not a value/status change. Subscribe to
      // the unified event stream so submit attempts immediately reveal their errors accessibly.
      const eventsSubscription = control.control?.events.subscribe(sync);
      const statusSubscription = control.statusChanges?.subscribe(sync);
      const valueSubscription = control.valueChanges?.subscribe(sync);
      onCleanup(() => {
        eventsSubscription?.unsubscribe();
        statusSubscription?.unsubscribe();
        valueSubscription?.unsubscribe();
      });
    });
  }

  readonly showError = computed(() => this.errorState() !== null);
  readonly errorMessage = computed(() => this.errorState() ?? '');
  readonly showCounter = computed(
    () => this.maxLength() !== null && !this.showError() && this.lengthState() > 0,
  );
  readonly currentLength = computed(() => this.lengthState());

  private syncNativeAttributes(): void {
    const input =
      this.controlHost()?.nativeElement.querySelector<HTMLElement>('input, select, textarea');
    if (!input) return;

    const descriptionIds = this.describedBy();
    if (descriptionIds) input.setAttribute('aria-describedby', descriptionIds);
    else input.removeAttribute('aria-describedby');

    if (this.showError()) input.setAttribute('aria-invalid', 'true');
    else input.removeAttribute('aria-invalid');
  }

  private computeError(control: NgControl): string | null {
    const errors = control.errors;
    if (!errors) {
      return null;
    }
    const interacted = control.touched || control.dirty;
    if (!interacted) {
      // Required fields are invalid from the moment the form is constructed. That is an
      // internal validation state, not yet a useful message to show the visitor. Submit
      // handlers mark every control touched, so errors still appear after an attempted submit.
      return null;
    }
    if (errors['required']) {
      return `${this.label()} is required.`;
    }
    if (errors['email']) {
      return 'Enter a valid email address.';
    }
    if (errors['minlength']) {
      const required = errors['minlength'].requiredLength;
      return `Use at least ${required} characters.`;
    }
    if (errors['maxlength']) {
      return `Use no more than ${errors['maxlength'].requiredLength} characters.`;
    }
    if (errors['min']) {
      return `The minimum value is ${errors['min'].min}.`;
    }
    if (errors['pattern']) {
      return 'Use the expected format.';
    }
    if (errors['weakPassword']) {
      return String(errors['weakPassword']);
    }
    if (errors['passwordMismatch']) {
      return 'The two passwords do not match.';
    }
    if (errors['server']) {
      return String(errors['server']);
    }
    if (errors['requiredTrue']) {
      return 'You must accept this to continue.';
    }
    const custom = Object.entries(errors).find(([key]) => key !== 'required');
    if (custom) {
      const value = custom[1];
      if (typeof value === 'string') {
        return value;
      }
      if (value && typeof value === 'object' && 'message' in value) {
        return String((value as { message: string }).message);
      }
      return 'This value is not valid.';
    }
    return null;
  }

  /** Exposed for tests. */
  static hasRequiredValidator(control: NgControl): boolean {
    return control.control?.hasValidator?.(Validators.required) ?? false;
  }
}
