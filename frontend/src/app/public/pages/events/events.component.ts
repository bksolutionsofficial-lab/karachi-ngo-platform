import { DatePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { catchError, of } from 'rxjs';
import { PublicContentService } from '../../../core/services/public-content.service';
import { SeoService } from '../../../core/services/seo.service';
import { EventItem } from '../../../core/models/content.models';
import { PageHeroComponent } from '../../components/page-hero/page-hero.component';
import { CtaBandComponent } from '../../components/cta-band/cta-band.component';
import { SkeletonComponent } from '../../../shared/components/skeleton/skeleton.component';
import { EmptyStateComponent } from '../../../shared/components/empty-state/empty-state.component';

/** Events index: upcoming and past, using the event's own start time and location. */
@Component({
  selector: 'app-events',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    DatePipe,
    RouterLink,
    PageHeroComponent,
    CtaBandComponent,
    SkeletonComponent,
    EmptyStateComponent,
  ],
  template: `
    <app-page-hero
      [listing]="true"
      title="Events"
      subtitle="Find upcoming activities, volunteer orientations and community meetings."
    />

    <div class="container section listing-section">
      @if (loading()) {
        <div class="event-stack">
          <app-skeleton height="6rem" radius="var(--radius-card)" />
          <app-skeleton height="6rem" radius="var(--radius-card)" />
          <app-skeleton height="6rem" radius="var(--radius-card)" />
        </div>
      } @else if (events().length === 0) {
        <app-empty-state
          icon="calendar"
          title="No events scheduled"
          message="There are no public events on the calendar right now. Volunteer orientation days are announced here first."
        />
      } @else {
        @if (upcoming().length) {
          <h2 class="group-title">Upcoming</h2>
          <ul class="event-stack">
            @for (event of upcoming(); track event.id) {
              <li class="event-card">
                <div class="event-card__date" aria-hidden="true">
                  <span class="event-card__day">{{ event.startsAt | date: 'd' }}</span>
                  <span class="event-card__month">{{ event.startsAt | date: 'MMM' }}</span>
                </div>
                <div class="event-card__body">
                  <h3 class="event-card__title">
                    <a [routerLink]="['/events', event.slug]">{{ event.title }}</a>
                  </h3>
                  <p class="event-card__meta">
                    <time [attr.datetime]="event.startsAt">
                      {{ event.startsAt | date: 'EEEE, d MMMM y · h:mm a' }}
                    </time>
                    @if (event.locationName) {
                      <span aria-hidden="true">·</span>
                      <span>{{ event.locationName }}</span>
                    }
                  </p>
                </div>
                <a class="event-card__cta" [routerLink]="['/events', event.slug]">
                  Details <span aria-hidden="true">→</span
                  ><span class="sr-only"> for {{ event.title }}</span>
                </a>
              </li>
            }
          </ul>
        }

        @if (past().length) {
          <h2 class="group-title group-title--muted">Past events</h2>
          <ul class="event-stack">
            @for (event of past(); track event.id) {
              <li class="event-card event-card--past">
                <div class="event-card__date" aria-hidden="true">
                  <span class="event-card__day">{{ event.startsAt | date: 'd' }}</span>
                  <span class="event-card__month">{{ event.startsAt | date: 'MMM' }}</span>
                </div>
                <div class="event-card__body">
                  <h3 class="event-card__title">
                    <a [routerLink]="['/events', event.slug]">{{ event.title }}</a>
                  </h3>
                  <p class="event-card__meta">
                    <time [attr.datetime]="event.startsAt">{{
                      event.startsAt | date: 'd MMMM y'
                    }}</time>
                    @if (event.locationName) {
                      <span aria-hidden="true">·</span>
                      <span>{{ event.locationName }}</span>
                    }
                  </p>
                </div>
                <a class="event-card__cta" [routerLink]="['/events', event.slug]">
                  Recap <span aria-hidden="true">→</span
                  ><span class="sr-only"> for {{ event.title }}</span>
                </a>
              </li>
            }
          </ul>
        }
      }
    </div>

    <div class="container">
      <app-cta-band
        eyebrow="Host with us"
        title="Bring your team to a school day."
        body="Corporate volunteering days are one of the most useful things a partner can give. Tell us your availability."
        primaryLabel="Partner with us"
        primaryLink="/partner"
      />
    </div>
  `,
  styles: [
    `
      .group-title {
        margin: var(--space-6) 0 var(--space-4);
        font-size: var(--fs-h3);
      }
      .group-title:first-child {
        margin-top: 0;
      }
      .group-title--muted {
        color: var(--text-muted);
      }
      .event-stack {
        display: grid;
        gap: var(--space-3);
        margin: 0;
        padding: 0;
        list-style: none;
      }
      .event-card {
        display: flex;
        align-items: center;
        gap: var(--space-4);
        padding: var(--space-4) var(--space-5);
        background: var(--surface-raised);
        border: 1px solid var(--border-subtle);
        border-radius: var(--radius-card);
        transition:
          border-color var(--transition),
          box-shadow var(--transition);
      }
      .event-card:hover {
        border-color: var(--line);
        box-shadow: var(--shadow-sm);
      }
      .event-card--past {
        background: var(--bg-alt);
      }
      .event-card__date {
        display: grid;
        place-items: center;
        flex: none;
        width: 3.6rem;
        padding: var(--s-2) 0;
        border-radius: var(--radius-control);
        background: var(--brand-primary-soft);
        color: var(--brand-primary-strong);
        line-height: 1.1;
      }
      .event-card__day {
        font-family: var(--font-display);
        font-size: var(--fs-h3);
        font-weight: 600;
      }
      .event-card__month {
        font-size: var(--fs-xs);
        font-weight: 700;
        letter-spacing: 0.08em;
        text-transform: uppercase;
      }
      .event-card__body {
        flex: 1;
        min-width: 0;
      }
      .event-card__title {
        margin: 0 0 var(--s-1);
        font-family: var(--font-body);
        font-size: var(--text-md);
      }
      .event-card__title a {
        color: var(--text-strong);
        text-decoration: none;
      }
      .event-card__title a:hover {
        color: var(--brand-primary);
      }
      .event-card__meta {
        display: flex;
        flex-wrap: wrap;
        gap: var(--s-2);
        margin: 0;
        font-size: var(--text-xs);
        color: var(--text-muted);
      }
      .event-card__cta {
        display: inline-flex;
        align-items: center;
        min-height: 44px;
        flex: none;
        font-size: var(--text-sm);
        font-weight: 600;
        color: var(--brand-primary);
        text-decoration: none;
      }
      .event-card__cta:hover {
        text-decoration: underline;
      }
      @media (max-width: 640px) {
        .event-card {
          flex-wrap: wrap;
        }
        .event-card__cta {
          margin-inline-start: calc(3.6rem + var(--space-4));
        }
      }
    `,
  ],
})
export class EventsComponent {
  private readonly content = inject(PublicContentService);
  private readonly seo = inject(SeoService);

  protected readonly loading = signal(true);
  protected readonly events = signal<EventItem[]>([]);

  protected readonly upcoming = computed(() => {
    const now = Date.now();
    return this.events().filter((event) => new Date(event.startsAt).getTime() >= now);
  });

  protected readonly past = computed(() => {
    const now = Date.now();
    return this.events()
      .filter((event) => new Date(event.startsAt).getTime() < now)
      .reverse();
  });

  constructor() {
    this.seo.apply({
      title: 'Events',
      description: 'Upcoming and past events, including volunteer orientations and community days.',
      path: '/events',
    });
    this.content
      .events()
      .pipe(catchError(() => of([] as EventItem[])))
      .subscribe((events) => {
        this.events.set(events);
        this.loading.set(false);
      });
  }
}
