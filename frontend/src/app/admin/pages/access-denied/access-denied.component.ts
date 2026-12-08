import { ChangeDetectionStrategy, Component } from '@angular/core';
import { ButtonComponent } from '../../../shared/components/button/button.component';
import { IconComponent } from '../../../shared/components/icon/icon.component';

/** Shown when a route requires a permission the signed-in user does not hold. */
@Component({
  selector: 'app-access-denied',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [ButtonComponent, IconComponent],
  template: `
    <div class="denied">
      <span class="denied__icon" aria-hidden="true"><app-icon name="lock" [size]="26" /></span>
      <h1 class="denied__title">You do not have access to this area</h1>
      <p class="denied__body">
        Your role does not include the permission required for this screen. If you believe you
        should have access, ask an administrator to review your roles.
      </p>
      <p class="denied__note">
        Access decisions are enforced by the API on every request — this message reflects a real
        authorisation check, not a hidden menu item.
      </p>
      <div class="denied__actions">
        <app-button link="/admin" size="lg">Back to dashboard</app-button>
        <app-button link="/admin/profile" variant="ghost" size="lg">View my permissions</app-button>
      </div>
    </div>
  `,
  styles: [
    `
      .denied {
        display: grid;
        justify-items: center;
        text-align: center;
        gap: var(--space-3);
        padding: clamp(3rem, 10vw, 6rem) var(--space-4);
        max-width: 40rem;
        margin-inline: auto;
      }
      .denied__icon {
        font-size: 2.5rem;
      }
      .denied__title {
        margin: 0;
        font-size: clamp(1.4rem, 3vw, 1.9rem);
      }
      .denied__body {
        margin: 0;
        color: var(--text-body);
        line-height: 1.65;
      }
      .denied__note {
        margin: 0;
        font-size: var(--text-xs);
        color: var(--text-faint);
        line-height: 1.6;
        max-width: 44ch;
      }
      .denied__actions {
        display: flex;
        flex-wrap: wrap;
        justify-content: center;
        gap: var(--space-3);
        margin-top: var(--space-4);
      }
    `,
  ],
})
export class AccessDeniedComponent {}
