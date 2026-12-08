import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { FormControl } from '@angular/forms';
import { catchError, of } from 'rxjs';
import { SettingItem, SettingsMap } from '../../../core/models/admin.models';
import { ApiError } from '../../../core/models/api.models';
import { SettingsService } from '../../../core/services/settings.service';
import { AuthStore } from '../../../core/auth/auth.store';
import { ToastService } from '../../../core/services/toast.service';
import { ConfirmService } from '../../../core/services/confirm.service';
import { PageHeaderComponent } from '../../../shared/components/page-header/page-header.component';
import { ButtonComponent } from '../../../shared/components/button/button.component';
import { SkeletonComponent } from '../../../shared/components/skeleton/skeleton.component';
import { AlertComponent } from '../../../shared/components/alert/alert.component';
import { SecurityFieldRowComponent } from './security-field-row.component';

/**
 * Security policy settings.
 *
 * These controls weaken or strengthen the platform's defences, so each change is confirmed in plain
 * language describing the consequence — not "save settings?" but "login will no longer be rate
 * limited". The values are stored in site_setting like any other, but they are gated behind their
 * own permission and their own endpoint.
 */
@Component({
  selector: 'app-security-settings',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    PageHeaderComponent,
    ButtonComponent,
    SkeletonComponent,
    AlertComponent,
    SecurityFieldRowComponent,
  ],
  template: `
    <app-page-header
      title="Security policy"
      subtitle="Session, lockout and bot-protection thresholds. Changes take effect for new requests."
      eyebrow="Configuration"
    >
      <app-button variant="ghost" size="sm" link="/admin/settings">← Website settings</app-button>
      @if (store.can('MANAGE_SECURITY_SETTINGS')) {
        <app-button size="sm" [disabled]="!dirty()" [loading]="saving()" (pressed)="save()">
          Save policy
        </app-button>
      }
    </app-page-header>

    @if (loading()) {
      <app-skeleton height="16rem" radius="var(--radius-card)" />
    } @else if (error()) {
      <app-alert tone="danger" title="Could not load the policy">{{ error() }}</app-alert>
    } @else {
      <app-alert tone="warning" title="These settings affect everyone">
        Loosening a policy applies immediately to every account, including administrators.
        Tightening one can sign people out. Record why you changed a value in the deployment notes.
      </app-alert>

      <!-- login protection -->
      <section class="card" aria-labelledby="sec-login">
        <header class="card__head">
          <h2 class="card__title" id="sec-login">Sign-in protection</h2>
          <p class="card__description">
            Brute-force resistance. Changing the threshold or lockout window applies to failed
            attempts from the next request onward; accounts already locked stay locked for their
            remaining term.
          </p>
        </header>
        <div class="card__body">
          @for (item of loginItems(); track item.key) {
            <app-security-field-row [item]="item" [control]="control(item.key)" />
          }
        </div>
      </section>

      <!-- bot protection -->
      <section class="card" aria-labelledby="sec-bot">
        <header class="card__head">
          <h2 class="card__title" id="sec-bot">Bot protection</h2>
          <p class="card__description">
            Public forms and the admin login can be challenged with Cloudflare Turnstile. Tokens are
            verified server-side — a client that skips the widget still fails.
          </p>
        </header>
        <div class="card__body">
          @for (item of botItems(); track item.key) {
            <app-security-field-row [item]="item" [control]="control(item.key)" />
          }
        </div>
      </section>

      <!-- sessions -->
      <section class="card" aria-labelledby="sec-session">
        <header class="card__head">
          <h2 class="card__title" id="sec-session">Sessions and privilege</h2>
          <p class="card__description">
            The idle timeout applies to refresh sessions. Access tokens are short-lived by design
            and are not configurable here.
          </p>
        </header>
        <div class="card__body">
          @for (item of sessionItems(); track item.key) {
            <app-security-field-row [item]="item" [control]="control(item.key)" />
          }
        </div>
      </section>

      @if (store.can('MANAGE_SECURITY_SETTINGS')) {
        <div class="save-bar">
          <p class="save-bar__text">
            @if (dirty()) {
              Unsaved policy changes.
            } @else {
              Policy is saved.
            }
          </p>
          <app-button [disabled]="!dirty()" [loading]="saving()" (pressed)="save()"
            >Save policy</app-button
          >
        </div>
      }
    }
  `,
  styles: [
    `
      :host {
        display: block;
      }
      app-alert {
        display: block;
        margin-bottom: var(--space-4);
      }
      .card {
        background: var(--surface-raised);
        border: 1px solid var(--border-subtle);
        border-radius: var(--radius-card);
        overflow: hidden;
        margin-bottom: var(--space-4);
      }
      .card__head {
        padding: var(--space-4) var(--space-5);
        background: var(--surface-muted);
        border-bottom: 1px solid var(--border-subtle);
      }
      .card__title {
        margin: 0;
        font-size: 0.95rem;
      }
      .card__description {
        margin: 0.2rem 0 0;
        max-width: 62ch;
        font-size: var(--text-xs);
        line-height: 1.6;
        color: var(--text-muted);
      }
      .card__body {
        padding: var(--space-2) var(--space-5) var(--space-3);
      }
      .save-bar {
        position: sticky;
        bottom: 0;
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: var(--space-3);
        margin-top: var(--space-5);
        padding: var(--space-3) var(--space-5);
        background: var(--surface-raised);
        border: 1px solid var(--border-subtle);
        border-radius: var(--radius-card);
        box-shadow: var(--shadow-md);
      }
      .save-bar__text {
        margin: 0;
        font-size: var(--text-xs);
        color: var(--text-faint);
      }
    `,
  ],
})
export class SecuritySettingsComponent {
  private readonly settingsService = inject(SettingsService);
  private readonly toast = inject(ToastService);
  private readonly confirm = inject(ConfirmService);
  protected readonly store = inject(AuthStore);

  protected readonly loading = signal(true);
  protected readonly saving = signal(false);
  protected readonly error = signal<string | null>(null);
  protected readonly items = signal<SettingItem[]>([]);
  protected readonly dirty = signal(false);

  private readonly controls = new Map<string, FormControl<string>>();

  protected readonly loginItems = computed(() =>
    this.items().filter((item) =>
      ['security.max_failed_logins', 'security.lockout_minutes'].includes(item.key),
    ),
  );
  protected readonly botItems = computed(() =>
    this.items().filter((item) =>
      [
        'security.captcha_enabled',
        'security.captcha_always_on',
        'security.public_forms_rate_limit',
      ].includes(item.key),
    ),
  );
  protected readonly sessionItems = computed(() =>
    this.items().filter((item) =>
      ['security.session_timeout_minutes', 'security.require_2fa_for_admins'].includes(item.key),
    ),
  );

  constructor() {
    this.load();
  }

  protected control(key: string): FormControl<string> {
    let control = this.controls.get(key);
    if (!control) {
      control = new FormControl('', { nonNullable: true });
      control.valueChanges.subscribe(() => this.syncDirty());
      this.controls.set(key, control);
    }
    return control;
  }

  protected async save(): Promise<void> {
    const changed: SettingsMap = {};
    const summary: string[] = [];
    for (const item of this.items()) {
      const control = this.controls.get(item.key);
      if (!control?.dirty) {
        continue;
      }
      changed[item.key] = control.value;
      summary.push(`${item.label}: ${item.value ?? '—'} → ${control.value || '—'}`);
    }
    if (Object.keys(changed).length === 0) {
      return;
    }
    const confirmed = await this.confirm.ask({
      title: 'Apply security policy changes?',
      message: summary.join('\n') + '\n\nThis affects every account immediately.',
      confirmLabel: 'Apply changes',
      tone: 'danger',
    });
    if (!confirmed) {
      return;
    }
    this.saving.set(true);
    this.settingsService.updateSecurity(changed).subscribe({
      next: () => {
        this.saving.set(false);
        this.toast.success('Security policy updated');
        this.dirty.set(false);
        this.load();
      },
      error: (error: ApiError) => {
        this.saving.set(false);
        this.toast.error('Could not update the policy', error.message);
      },
    });
  }

  private load(): void {
    this.loading.set(true);
    this.settingsService
      .all()
      .pipe(catchError(() => of(null)))
      .subscribe((items) => {
        this.loading.set(false);
        if (!items) {
          this.error.set('Security settings could not be loaded.');
          return;
        }
        const security = items.filter((item) => item.group === 'SECURITY');
        this.items.set(security);
        this.controls.clear();
        for (const item of security) {
          const control = new FormControl(item.value ?? '', { nonNullable: true });
          control.valueChanges.subscribe(() => this.syncDirty());
          this.controls.set(item.key, control);
        }
        this.syncDirty();
      });
  }

  private syncDirty(): void {
    this.dirty.set([...this.controls.values()].some((control) => control.dirty));
  }
}
