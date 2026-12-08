import { DatePipe } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  computed,
  effect,
  inject,
  input,
  signal,
} from '@angular/core';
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
import { DetailLayoutComponent } from '../../components/detail-layout/detail-layout.component';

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
    DetailLayoutComponent,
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
      <app-detail-layout
        [crumbs]="crumbs()"
        ctaTitle="Attend this event"
        ctaBody="Registration is handled by our team. Places are confirmed by email."
        [actions]="actions()"
        factsTitle="When and where"
        [facts]="facts()"
        backLink="/events"
        backLabel="All events"
      >
        <app-rich-text [content]="event()!.descriptionHtml" />
      </app-detail-layout>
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
        background: var(--surface-raised);
        border: 1px solid var(--border-subtle);
        border-radius: var(--radius-card);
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
        color: var(--text-faint);
      }
      .details__list dd {
        margin: 0;
        font-size: var(--text-sm);
        color: var(--text-heading);
        line-height: 1.5;
      }
      .back {
        font-size: var(--text-sm);
        color: var(--text-muted);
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

  protected readonly crumbs = computed(() => [
    { label: 'Home', link: '/' },
    { label: 'Events', link: '/events' },
    { label: this.event()?.title ?? 'Event' },
  ]);

  protected readonly actions = computed(() => {
    const event = this.event();
    return event?.registrationUrl
      ? [{ label: 'Register for this event', link: this.safeRegistrationUrl() }]
      : [{ label: 'Ask about this event', link: '/contact' }];
  });

  protected readonly facts = computed(() => {
    const event = this.event();
    if (!event) {
      return [];
    }
    const rows: { label: string; value: string }[] = [];
    rows.push({ label: 'Starts', value: this.formatDateTime(event.startsAt) });
    if (event.endsAt) rows.push({ label: 'Ends', value: this.formatDateTime(event.endsAt) });
    if (event.locationName) rows.push({ label: 'Venue', value: event.locationName });
    if (event.address) rows.push({ label: 'Address', value: event.address });
    if (event.capacity) rows.push({ label: 'Capacity', value: `${event.capacity} attendees` });
    return rows;
  });

  private formatDateTime(iso: string): string {
    const d = new Date(iso);
    const date = d.toLocaleDateString('en-GB', {
      weekday: 'long',
      day: 'numeric',
      month: 'long',
      year: 'numeric',
    });
    const time = d.toLocaleTimeString('en-GB', { hour: 'numeric', minute: '2-digit' });
    return `${date}, ${time}`;
  }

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
