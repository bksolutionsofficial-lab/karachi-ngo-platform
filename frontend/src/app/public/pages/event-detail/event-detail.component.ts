import { DatePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, effect, inject, input, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { catchError, of } from 'rxjs';
import { PublicContentService } from '../../../core/services/public-content.service';
import { SeoService } from '../../../core/services/seo.service';
import { EventItem } from '../../../core/models/content.models';
import { PageHeroComponent } from '../../components/page-hero/page-hero.component';
import { RichTextComponent } from '../../components/rich-text/rich-text.component';
import { SkeletonComponent } from '../../../shared/components/skeleton/skeleton.component';
import { NotFoundComponent } from '../not-found/not-found.component';
import { ButtonComponent } from '../../../shared/components/button/button.component';

/** Single event with date/time, venue and an external registration link when provided. */
@Component({
  selector: 'app-event-detail',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    DatePipe,
    RouterLink,
    PageHeroComponent,
    RichTextComponent,
    SkeletonComponent,
    NotFoundComponent,
    ButtonComponent,
  ],
  template: `
    @if (loading()) {
      <div class="container section"><app-skeleton height="2.6rem" width="min(26rem, 100%)" /></div>
    } @else if (missing()) {
      <app-not-found />
    } @else {
      <app-page-hero
        eyebrow="Event"
        [title]="event()!.title"
        [subtitle]="event()!.locationName ?? ''"
        [imageUrl]="event()!.coverImageUrl"
        [imageAlt]="event()!.title"
      />
      <div class="container section layout">
        <article class="layout__main">
          <app-rich-text [content]="event()!.descriptionHtml" />
        </article>
        <aside class="layout__aside">
          <div class="details">
            <h2 class="details__title">When &amp; where</h2>
            <dl class="details__list">
              <div>
                <dt>Starts</dt>
                <dd>
                  {{ event()!.startsAt | date: 'EEEE, d MMMM y' }}<br />{{
                    event()!.startsAt | date: 'h:mm a'
                  }}
                </dd>
              </div>
              @if (event()!.endsAt) {
                <div>
                  <dt>Ends</dt>
                  <dd>
                    {{ event()!.endsAt | date: 'EEEE, d MMMM y' }}<br />{{
                      event()!.endsAt | date: 'h:mm a'
                    }}
                  </dd>
                </div>
              }
              @if (event()!.locationName) {
                <div>
                  <dt>Venue</dt>
                  <dd>{{ event()!.locationName }}</dd>
                </div>
              }
              @if (event()!.address) {
                <div>
                  <dt>Address</dt>
                  <dd>{{ event()!.address }}</dd>
                </div>
              }
              @if (event()!.capacity) {
                <div>
                  <dt>Capacity</dt>
                  <dd>{{ event()!.capacity }} attendees</dd>
                </div>
              }
            </dl>
            @if (event()!.registrationUrl) {
              <app-button [link]="safeRegistrationUrl()" variant="primary" block>
                Register for this event
              </app-button>
            }
            <a class="back" routerLink="/events">← All events</a>
          </div>
        </aside>
      </div>
    }
  `,
  styles: [
    `
      .layout {
        display: grid;
        grid-template-columns: minmax(0, 1fr) 20rem;
        gap: clamp(2rem, 5vw, 4rem);
        align-items: start;
      }
      .layout__aside {
        position: sticky;
        top: 6.5rem;
      }
      .details {
        display: grid;
        gap: var(--space-4);
        padding: var(--space-5);
        background: var(--surface);
        border: 1px solid var(--line-200);
        border-radius: var(--radius-lg);
      }
      .details__title {
        margin: 0;
        font-size: 1.05rem;
      }
      .details__list {
        margin: 0;
        display: grid;
        gap: var(--space-3);
      }
      .details__list > div {
        display: grid;
        gap: 0.1rem;
      }
      .details__list dt {
        font-size: var(--text-xs);
        font-weight: 700;
        letter-spacing: 0.08em;
        text-transform: uppercase;
        color: var(--ink-400);
      }
      .details__list dd {
        margin: 0;
        font-size: var(--text-sm);
        color: var(--ink-800);
        line-height: 1.5;
      }
      .back {
        font-size: var(--text-sm);
        color: var(--ink-500);
        text-decoration: none;
      }
      .back:hover {
        color: var(--brand-primary);
      }
      @media (max-width: 900px) {
        .layout {
          grid-template-columns: 1fr;
        }
        .layout__aside {
          position: static;
        }
      }
    `,
  ],
})
export class EventDetailComponent {
  private readonly content = inject(PublicContentService);
  private readonly seo = inject(SeoService);

  readonly slug = input.required<string>();

  protected readonly loading = signal(true);
  protected readonly missing = signal(false);
  protected readonly event = signal<EventItem | null>(null);

  /** Only http(s) URLs are rendered as registration links, blocking javascript: URLs. */
  protected safeRegistrationUrl(): string {
    const url = this.event()?.registrationUrl ?? '';
    return /^https?:\/\//i.test(url) ? url : '';
  }

  constructor() {
    effect(() => {
      const slug = this.slug();
      if (!slug) {
        return;
      }
      this.content
        .event(slug)
        .pipe(catchError(() => of(null)))
        .subscribe((event) => {
          this.loading.set(false);
          if (!event) {
            this.missing.set(true);
            return;
          }
          this.event.set(event);
          this.seo.apply({
            title: event.seoTitle || event.title,
            description: event.seoDescription ?? '',
            image: event.coverImageUrl,
            path: `/events/${event.slug}`,
            type: 'article',
          });
        });
    });
  }
}
