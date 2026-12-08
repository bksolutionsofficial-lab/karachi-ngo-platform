import { ChangeDetectionStrategy, Component, effect, input, signal } from '@angular/core';
import { FormControl } from '@angular/forms';
import { SettingItem } from '../../../core/models/admin.models';

/**
 * One row of the security policy form.
 *
 * Mirroring the control's value into a signal lets the row render derived copy ("On"/"Off", the unit
 * suffix) under OnPush. The effect re-subscribes whenever the parent hands over a different control,
 * so replacing the control list after a reload cannot leave the row showing a stale value.
 */
@Component({
  selector: 'app-security-field-row',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="row">
      <div class="row__text">
        <label class="row__label" [attr.for]="'policy-' + item().key">{{ item().label }}</label>
        @if (item().description) {
          <p class="row__hint">{{ item().description }}</p>
        }
        <p class="row__key">{{ item().key }}</p>
      </div>
      <div class="row__control">
        @if (item().type === 'BOOLEAN') {
          <label class="toggle">
            <input
              [id]="'policy-' + item().key"
              type="checkbox"
              [checked]="isOn()"
              (change)="onToggle($event)"
            />
            <span class="toggle__track" aria-hidden="true"
              ><span class="toggle__thumb"></span
            ></span>
            <span class="toggle__state">{{ isOn() ? 'On' : 'Off' }}</span>
          </label>
        } @else {
          <input
            class="row__number"
            [id]="'policy-' + item().key"
            type="number"
            min="1"
            [value]="value()"
            (input)="onNumber($event)"
          />
          <span class="row__unit">{{ unit() }}</span>
        }
      </div>
    </div>
  `,
  styles: [
    `
      .row {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: var(--space-5);
        padding: var(--space-3) 0;
        border-bottom: 1px solid var(--border-hairline);
      }
      .row:last-of-type {
        border-bottom: 0;
      }
      .row__text {
        min-width: 0;
      }
      .row__label {
        font-size: var(--text-sm);
        font-weight: 600;
        color: var(--text-heading);
      }
      .row__hint {
        margin: 0.15rem 0 0;
        font-size: var(--text-xs);
        color: var(--text-faint);
        line-height: 1.5;
        max-width: 58ch;
      }
      .row__key {
        margin: 0.2rem 0 0;
        font-family: var(--font-mono);
        font-size: 0.58rem;
        color: var(--ink-300);
      }
      .row__control {
        flex: none;
        display: flex;
        align-items: center;
        gap: var(--space-2);
      }
      .row__number {
        width: 5.5rem;
        text-align: right;
        border: 1px solid var(--border-strong);
        border-radius: var(--radius-sm);
        padding: 0.3rem 0.5rem;
        font-family: inherit;
        font-size: var(--text-sm);
      }
      .row__unit {
        font-size: var(--text-xs);
        color: var(--text-faint);
        min-width: 3.5rem;
      }
      .toggle {
        display: inline-flex;
        align-items: center;
        gap: var(--space-2);
        cursor: pointer;
      }
      .toggle input {
        position: absolute;
        opacity: 0;
        width: 0;
        height: 0;
      }
      .toggle__track {
        position: relative;
        width: 2.1rem;
        height: 1.15rem;
        border-radius: var(--radius-pill);
        background: var(--border-strong);
        transition: background-color 160ms ease;
      }
      .toggle__thumb {
        position: absolute;
        top: 0.15rem;
        left: 0.15rem;
        width: 0.85rem;
        height: 0.85rem;
        border-radius: 50%;
        background: #fff;
        box-shadow: 0 1px 2px rgb(0 0 0 / 25%);
        transition: transform 160ms ease;
      }
      .toggle input:checked + .toggle__track {
        background: var(--brand-primary);
      }
      .toggle input:checked + .toggle__track .toggle__thumb {
        transform: translateX(0.95rem);
      }
      .toggle input:focus-visible + .toggle__track {
        outline: 2px solid var(--brand-secondary);
        outline-offset: 2px;
      }
      .toggle__state {
        font-size: var(--text-xs);
        font-weight: 600;
        color: var(--text-muted);
        min-width: 1.6rem;
      }
    `,
  ],
})
export class SecurityFieldRowComponent {
  readonly item = input.required<SettingItem>();
  readonly control = input.required<FormControl<string>>();

  protected readonly value = signal('');
  protected readonly isOn = signal(false);

  constructor() {
    effect((onCleanup) => {
      const control = this.control();
      const sync = (): void => {
        const current = control.value ?? '';
        this.value.set(current);
        this.isOn.set(current === 'true');
      };
      sync();
      const subscription = control.valueChanges.subscribe(sync);
      onCleanup(() => subscription.unsubscribe());
    });
  }

  protected unit(): string {
    if (this.item().key.endsWith('_minutes')) {
      return 'minutes';
    }
    if (this.item().key.endsWith('failed_logins')) {
      return 'attempts';
    }
    if (this.item().key.endsWith('rate_limit')) {
      return 'per hour';
    }
    return '';
  }

  protected onToggle(event: Event): void {
    const checked = (event.target as HTMLInputElement).checked;
    this.isOn.set(checked);
    this.write(checked ? 'true' : 'false');
  }

  protected onNumber(event: Event): void {
    const raw = (event.target as HTMLInputElement).value;
    this.value.set(raw);
    this.write(raw);
  }

  private write(value: string): void {
    const control = this.control();
    control.setValue(value);
    control.markAsDirty();
  }
}
