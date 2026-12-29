import { NgTemplateOutlet } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { SOCIAL_PROFILES, socialProfileUrl } from '../../../core/services/social-profiles';

@Component({
  selector: 'app-social-links',
  imports: [NgTemplateOutlet],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="social" [class.social--footer]="variant() === 'footer'">
      <span class="social__label">{{ variant() === 'footer' ? 'Follow us' : 'Social media' }}
        @if (!hasLinks()) { <span class="social__status"> · Coming soon</span> }
      </span>
      <ul class="social__list" aria-label="Social media">
        @for (network of networks(); track network.key) {
          <li>
            @if (network.url) {
              <a class="social__icon" [href]="network.url" target="_blank" rel="noopener noreferrer"
                [attr.aria-label]="network.label + ' (opens in a new tab)'" [title]="network.label">
                <ng-container [ngTemplateOutlet]="mark" [ngTemplateOutletContext]="{ $implicit: network.icon }" />
              </a>
            } @else {
              <span class="social__icon social__icon--pending" role="img"
                [attr.aria-label]="network.label + ' — link coming soon'" [title]="network.label + ' — link coming soon'">
                <ng-container [ngTemplateOutlet]="mark" [ngTemplateOutletContext]="{ $implicit: network.icon }" />
              </span>
            }
          </li>
        }
      </ul>
    </div>
    <ng-template #mark let-name>
      <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true" focusable="false" fill="currentColor">
        @switch (name) {
          @case ('facebook') {
            <path d="M14.3 21v-8h2.8l.4-3.2h-3.2V7.75c0-.93.26-1.56 1.6-1.56h1.7V3.3c-.3-.04-1.3-.13-2.5-.13-2.5 0-4.2 1.53-4.2 4.34V9.8H8.1V13h2.8v8z"/>
          }
          @case ('instagram') {
            <rect x="3" y="3" width="18" height="18" rx="5" fill="none" stroke="currentColor" stroke-width="2"/>
            <circle cx="12" cy="12" r="4" fill="none" stroke="currentColor" stroke-width="2"/>
            <circle cx="17.6" cy="6.6" r="1.2"/>
          }
          @case ('youtube') {
            <path fill-rule="evenodd" d="M22 12c0 2.2-.2 4.1-.5 5.1a3 3 0 0 1-2.1 2.1c-1.8.5-7.4.5-7.4.5s-5.6 0-7.4-.5a3 3 0 0 1-2.1-2.1C2.2 16.1 2 14.2 2 12s.2-4.1.5-5.1a3 3 0 0 1 2.1-2.1c1.8-.5 7.4-.5 7.4-.5s5.6 0 7.4.5a3 3 0 0 1 2.1 2.1c.3 1 .5 2.9.5 5.1ZM10 8.7v6.6l5.8-3.3L10 8.7Z"/>
          }
          @case ('x') {
            <path d="M17.3 3h3.1l-6.8 7.8L21.6 21h-6.3l-4.9-6.4L4.8 21H1.7l7.3-8.4L1.3 3h6.5l4.4 5.8L17.3 3Zm-1.1 16.2h1.7L6.8 4.7H5Z"/>
          }
          @case ('linkedin') {
            <path d="M4 3a2 2 0 1 1 0 4 2 2 0 0 1 0-4ZM2.2 9H6v12H2.2ZM9 9h3.7v1.65c.7-1.15 1.9-2 3.7-2 3.95 0 4.6 2.55 4.6 5.8V21h-3.8v-5.8c0-1.4 0-3.2-2-3.2s-2.35 1.5-2.35 3.1V21H9Z"/>
          }
        }
      </svg>
    </ng-template>
  `,
  styles: [`
    :host { display: block; min-width: 0; }
    .social { display: flex; align-items: center; gap: 12px; color: #fff; }
    .social__label { font-size: .8125rem; font-weight: 600; line-height: 1.3; }
    .social__status { font-weight: 400; color: #e5edf3; }
    .social__list { display: flex; align-items: center; flex-wrap: wrap; gap: 4px; list-style: none; padding: 0; margin: 0; }
    .social__icon { display: grid; place-items: center; box-sizing: border-box; width: 44px; height: 44px; border-radius: 6px; color: #fff; text-decoration: none; }
    .social__icon--pending { color: #b9ccd9; }
    a.social__icon:hover, a.social__icon:focus-visible { color: #123d58; background: #f4bb55; outline: 2px solid #f4bb55; outline-offset: 2px; }
    .social--footer { display: grid; gap: 8px; justify-items: start; }
    .social--footer .social__label { font-size: .875rem; }
    .social--footer .social__icon { border: 1px solid #8299aa; border-radius: 50%; }
    @media (max-width: 420px) {
      .social:not(.social--footer) { gap: 6px; justify-content: space-between; width: 100%; }
      .social:not(.social--footer) .social__label { font-size: .72rem; }
      .social:not(.social--footer) .social__status { display: block; }
      .social:not(.social--footer) .social__list { gap: 0; flex-wrap: nowrap; }
      .social:not(.social--footer) .social__icon { width: 36px; }
    }
  `],
})
export class SocialLinksComponent {
  readonly links = input<readonly { label: string; url: string; icon: string }[]>([]);
  readonly variant = input<'header' | 'footer'>('header');
  protected readonly networks = computed(() => SOCIAL_PROFILES.map((network) => ({
    ...network,
    url: socialProfileUrl(network.key, this.links().find((link) => link.icon === network.icon)?.url),
  })));
  protected readonly hasLinks = computed(() => this.networks().some((network) => network.url));
}
