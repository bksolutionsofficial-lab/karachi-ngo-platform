import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { RouterLink } from '@angular/router';

/**
 * Split layout for all authentication screens: editorial panel on the left, form card on the right.
 * On mobile the panel collapses so the form is immediately reachable.
 */
@Component({
  selector: 'app-auth-shell',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterLink],
  template: `
    <div class="auth">
      <aside class="auth__aside" aria-hidden="true">
        <a routerLink="/" class="auth__brand">
          <img
            class="auth__mark"
            [src]="logoUrl() || 'brand/badge.svg'"
            alt=""
            width="44"
            height="44"
          />
          <span>{{ siteName() }}</span>
        </a>

        <div class="auth__quote">
          <p class="auth__quote-text">
            This panel holds the records behind every public page — programmes, campaigns, donations
            and the audit trail of who changed what.
          </p>
          <p class="auth__quote-caption">Authorised staff only</p>
        </div>

        <ul class="auth__points">
          <li>Content, programmes and campaigns</li>
          <li>Donation verification and reporting</li>
          <li>Volunteers, inquiries and audit trail</li>
        </ul>
      </aside>

      <main class="auth__main" id="main-content" tabindex="-1">
        <div class="auth__card">
          <h1 class="auth__title">{{ heading() }}</h1>
          @if (subheading()) {
            <p class="auth__subtitle">{{ subheading() }}</p>
          }
          <ng-content />
        </div>
        <p class="auth__footer">
          <a routerLink="/">← Back to the public site</a>
        </p>
      </main>
    </div>
  `,
  styleUrl: './auth-shell.component.scss',
})
export class AuthShellComponent {
  readonly heading = input.required<string>();
  readonly subheading = input('');
  readonly siteName = input('Administration');
  readonly logoUrl = input('');
}
