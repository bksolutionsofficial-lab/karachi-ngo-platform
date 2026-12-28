import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  OnDestroy,
  afterNextRender,
  inject,
  input,
  output,
  signal,
} from '@angular/core';
import { environment } from '../../../../environments/environment';

/**
 * Cloudflare Turnstile widget.
 *
 * <p>Only the **site key** lives in the frontend — it is public by design. The secret key stays on
 * the server, and the backend verifies every token against Cloudflare before trusting a public
 * form submission. If no site key is configured the component renders nothing and submits no
 * token; the backend then applies its own risk controls (rate limiting, honeypot-style checks and
 * logging) rather than silently accepting anything.
 *
 * <p>The script is loaded lazily and only once. Tokens expire (~5 min), so the widget callback is
 * re-registered on expiry.
 */
@Component({
  selector: 'app-captcha',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (enabled()) {
      <div class="captcha" [attr.aria-busy]="pending()">
        <div #container class="captcha__widget"></div>
        @if (failed()) {
          <p class="captcha__error" role="alert">
            The verification widget could not load. Please refresh, or email us directly.
          </p>
        }
        <p class="sr-only" role="status">
          {{ pending() ? 'Verifying that you are human' : token() ? 'Verification complete' : '' }}
        </p>
      </div>
    }
  `,
  styles: [
    `
      .captcha {
        margin-bottom: var(--space-5);
        min-height: 4rem;
      }
      .captcha__widget {
        min-height: 65px;
      }
      .captcha__error {
        margin: 0;
        font-size: var(--text-xs);
        color: var(--danger);
      }
    `,
  ],
})
export class CaptchaComponent implements OnDestroy {
  private readonly host = inject(ElementRef<HTMLElement>);

  readonly tokenChange = output<string | null>();

  /** Set to false on a page where a widget is undesirable (e.g. a compact inline form). */
  readonly active = input(true);

  protected readonly token = signal<string | null>(null);
  protected readonly pending = signal(true);
  protected readonly failed = signal(false);

  private widgetId: string | null = null;
  private scriptPromise: Promise<void> | null = null;

  constructor() {
    afterNextRender(() => {
      if (this.enabled()) {
        void this.render();
      }
    });
  }

  protected enabled(): boolean {
    return this.active() && !!environment.captchaSiteKey;
  }

  reset(): void {
    this.token.set(null);
    this.tokenChange.emit(null);
    if (this.widgetId && window.turnstile) {
      this.pending.set(true);
      this.failed.set(false);
      window.turnstile.reset(this.widgetId);
    }
  }

  ngOnDestroy(): void {
    if (this.widgetId && window.turnstile) {
      window.turnstile.remove(this.widgetId);
    }
  }

  private async render(): Promise<void> {
    try {
      await this.loadScript();
      const container = this.host.nativeElement.querySelector(
        '.captcha__widget',
      ) as HTMLElement | null;
      if (!container || !window.turnstile) {
        this.failed.set(true);
        return;
      }
      this.widgetId = window.turnstile.render(container, {
        sitekey: environment.captchaSiteKey,
        theme: 'light',
        callback: (token: string) => {
          this.token.set(token);
          this.pending.set(false);
          this.tokenChange.emit(token);
        },
        'expired-callback': () => {
          this.token.set(null);
          this.pending.set(true);
          this.tokenChange.emit(null);
        },
        'error-callback': () => {
          this.failed.set(true);
          this.pending.set(false);
          this.token.set(null);
          this.tokenChange.emit(null);
        },
      });
    } catch {
      this.failed.set(true);
      this.pending.set(false);
    }
  }

  private loadScript(): Promise<void> {
    if (window.turnstile) {
      return Promise.resolve();
    }
    if (this.scriptPromise) {
      return this.scriptPromise;
    }
    this.scriptPromise = new Promise<void>((resolve, reject) => {
      const existing = document.querySelector<HTMLScriptElement>('script[data-turnstile]');
      if (existing) {
        existing.addEventListener('load', () => resolve(), { once: true });
        existing.addEventListener('error', () => reject(new Error('Turnstile failed')), {
          once: true,
        });
        return;
      }
      const script = document.createElement('script');
      script.src = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';
      script.async = true;
      script.defer = true;
      script.dataset['turnstile'] = 'true';
      script.addEventListener('load', () => resolve(), { once: true });
      script.addEventListener('error', () => reject(new Error('Turnstile failed')), { once: true });
      document.head.appendChild(script);
    });
    return this.scriptPromise;
  }
}

/** Minimal typing for the Turnstile global. */
declare global {
  interface Window {
    turnstile?: {
      render: (
        container: HTMLElement,
        options: {
          sitekey: string;
          theme?: 'light' | 'dark' | 'auto';
          callback?: (token: string) => void;
          'expired-callback'?: () => void;
          'error-callback'?: () => void;
        },
      ) => string;
      remove: (widgetId: string) => void;
      reset: (widgetId?: string) => void;
    };
  }
}
