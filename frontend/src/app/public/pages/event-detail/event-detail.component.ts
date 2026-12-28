import {
  ChangeDetectionStrategy,
  Component,
  computed,
  effect,
  inject,
  input,
  signal,
} from '@angular/core';
import { catchError, of } from 'rxjs';
import { PublicContentService } from '../../../core/services/public-content.service';
import { SeoService } from '../../../core/services/seo.service';
import { EventItem } from '../../../core/models/content.models';
import { PageHeroComponent } from '../../components/page-hero/page-hero.component';
import { EditorialBodyComponent } from '../../components/editorial-body/editorial-body.component';
import { SkeletonComponent } from '../../../shared/components/skeleton/skeleton.component';
import { NotFoundComponent } from '../not-found/not-found.component';
import { DetailLayoutComponent } from '../../components/detail-layout/detail-layout.component';

/** Single event with date/time, venue and an external registration link when provided. */
@Component({
  selector: 'app-event-detail',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    PageHeroComponent,
    EditorialBodyComponent,
    SkeletonComponent,
    NotFoundComponent,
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
        [editorial]="true"
        [crumbs]="crumbs()"
      />
      <app-detail-layout
        [ctaTitle]="past() ? 'Event concluded' : 'Attend this event'"
        [ctaBody]="
          past()
            ? 'See our events page for other opportunities.'
            : 'Use the registration link if provided, or contact our team for details.'
        "
        [actions]="actions()"
        factsTitle="When and where"
        [facts]="facts()"
        backLink="/events"
        backLabel="All events"
      >
        <app-editorial-body [content]="event()!.descriptionHtml" />
      </app-detail-layout>
    }
  `,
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

  protected readonly past = computed(() => {
    const event = this.event();
    return !!event && new Date(event.endsAt ?? event.startsAt).getTime() < Date.now();
  });

  protected readonly actions = computed(() => {
    if (this.past()) return [{ label: 'View other events', link: '/events' }];
    return this.safeRegistrationUrl()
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
    try {
      const parsed = new URL(url);
      return ['http:', 'https:'].includes(parsed.protocol) ? parsed.href : '';
    } catch {
      return '';
    }
  }

  constructor() {
    effect(() => {
      const slug = this.slug();
      if (!slug) {
        return;
      }
      this.loading.set(true);
      this.missing.set(false);
      this.content
        .event(slug)
        .pipe(catchError(() => of(null)))
        .subscribe((event) => {
          this.loading.set(false);
          if (!event) {
            this.missing.set(true);
            this.seo.apply({ title: "Content not found", noIndex: true });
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
