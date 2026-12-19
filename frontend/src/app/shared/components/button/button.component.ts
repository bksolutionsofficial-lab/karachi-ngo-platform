import {
  booleanAttribute,
  ChangeDetectionStrategy,
  Component,
  computed,
  input,
  output,
} from '@angular/core';
import { NgTemplateOutlet } from '@angular/common';
import { RouterLink } from '@angular/router';

export type ButtonVariant =
  | 'primary'
  | 'secondary'
  | 'accent'
  | 'outline'
  | 'ghost'
  | 'ghost-light'
  | 'danger'
  | 'quiet';
export type ButtonSize = 'sm' | 'md' | 'lg';

/**
 * Single button primitive used across both shells.
 *
 * Renders an <a> when `link` is provided, otherwise a <button> with explicit `type` so it can
 * never accidentally submit a form. Loading state is announced to assistive tech.
 */
@Component({
  selector: 'app-button',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterLink, NgTemplateOutlet],
  template: `
    @if (link()) {
      <a
        [routerLink]="link()"
        class="btn"
        [class]="classes()"
        [attr.aria-disabled]="disabled() || loading() ? 'true' : null"
        [attr.tabindex]="disabled() || loading() ? -1 : null"
      >
        <ng-container *ngTemplateOutlet="content" />
      </a>
    } @else {
      <button
        [type]="type()"
        class="btn"
        [class]="classes()"
        [disabled]="disabled() || loading()"
        [attr.aria-busy]="loading() ? 'true' : null"
        (click)="pressed.emit($event)"
      >
        @if (loading()) {
          <span class="btn__spinner" aria-hidden="true"></span>
        }
        <ng-container *ngTemplateOutlet="content" />
      </button>
    }

    <ng-template #content>
      @if (icon()) {
        <span class="btn__icon" aria-hidden="true">{{ icon() }}</span>
      }
      <span class="btn__label"><ng-content /></span>
    </ng-template>
  `,
  styleUrl: './button.component.scss',
})
export class ButtonComponent {
  readonly variant = input<ButtonVariant>('primary');
  readonly size = input<ButtonSize>('md');
  readonly type = input<'button' | 'submit' | 'reset'>('button');
  /**
   * Boolean inputs use the booleanAttribute transform so templates can write the bare attribute
   * (`block`) as well as an expression (`[block]="true"`). Without the transform, Angular's strict
   * attribute types reject a plain attribute against a boolean input.
   */
  readonly disabled = input(false, { transform: booleanAttribute });
  readonly loading = input(false, { transform: booleanAttribute });
  readonly block = input(false, { transform: booleanAttribute });
  readonly icon = input<string>('');
  readonly link = input<string | null>(null);

  readonly pressed = output<MouseEvent>();

  readonly classes = computed(() =>
    [`btn--${this.variant()}`, `btn--${this.size()}`, this.block() ? 'btn--block' : '']
      .filter(Boolean)
      .join(' '),
  );
}
