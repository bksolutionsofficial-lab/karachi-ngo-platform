import { provideRouter } from '@angular/router';
import { TestBed } from '@angular/core/testing';
import { of, throwError } from 'rxjs';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { Project } from '../../../core/models/content.models';
import { PublicContentService } from '../../../core/services/public-content.service';
import { SeoService } from '../../../core/services/seo.service';
import { ProjectDetailComponent } from './project-detail.component';

describe('ProjectDetailComponent', () => {
  const project: Project = {
    id: 23,
    slug: 'computer-lab-arb-sindh-bank',
    title: 'Computer Lab at ARB — Sindh Bank',
    categoryId: 1,
    categoryName: 'Infrastructure',
    programId: 2,
    shortDescription: 'Digital-learning infrastructure at ARB School, Memon Goth, Karachi (2025).',
    descriptionHtml: '<p>Partner: Sindh Bank. The lab supports digital learning.</p>',
    coverImageId: null,
    coverImageUrl: null,
    location: 'Memon Goth, Karachi',
    status: 'COMPLETED',
    publishStatus: 'PUBLISHED',
    startDate: null,
    endDate: null,
    budgetAmount: null,
    spentAmount: null,
    beneficiaryCount: null,
    featured: false,
    seoTitle: null,
    seoDescription: null,
    publishedAt: null,
    createdAt: '2026-01-01T00:00:00Z',
    updatedAt: '2026-01-01T00:00:00Z',
  };

  afterEach(() => TestBed.resetTestingModule());

  it('renders project content from the published listing if the detail endpoint fails', async () => {
    const content = {
      project: vi.fn(() => throwError(() => ({ status: 404 }))),
      projects: vi.fn(() => of([project])),
    };
    TestBed.configureTestingModule({
      imports: [ProjectDetailComponent],
      providers: [
        provideRouter([]),
        { provide: PublicContentService, useValue: content },
        { provide: SeoService, useValue: { apply: vi.fn() } },
      ],
    });

    const fixture = TestBed.createComponent(ProjectDetailComponent);
    fixture.componentRef.setInput('slug', project.slug);
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();

    const renderedText = fixture.nativeElement.textContent as string;
    expect(content.projects).toHaveBeenCalledOnce();
    expect(renderedText).toContain(project.title);
    expect(renderedText).toContain(project.shortDescription);
    expect(renderedText).toContain('Partner: Sindh Bank');
    expect(renderedText).toContain('Support this project');
    expect(renderedText).toContain('Illustrative photograph');
    expect(fixture.nativeElement.querySelector('.rail-card__actions .btn--accent')).not.toBeNull();
    expect(
      fixture.nativeElement.querySelector('.rail-card__actions .btn--ghost-light'),
    ).not.toBeNull();
  });

  it('does not crash when the API omits optional financial fields', async () => {
    const projectWithoutAmounts = { ...project };
    delete projectWithoutAmounts.budgetAmount;
    delete projectWithoutAmounts.spentAmount;
    delete projectWithoutAmounts.beneficiaryCount;
    const content = {
      project: vi.fn(() => of(projectWithoutAmounts)),
      projects: vi.fn(() => of([])),
    };
    TestBed.configureTestingModule({
      imports: [ProjectDetailComponent],
      providers: [
        provideRouter([]),
        { provide: PublicContentService, useValue: content },
        { provide: SeoService, useValue: { apply: vi.fn() } },
      ],
    });

    const fixture = TestBed.createComponent(ProjectDetailComponent);
    fixture.componentRef.setInput('slug', project.slug);
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();

    const renderedText = fixture.nativeElement.textContent as string;
    expect(renderedText).toContain(project.title);
    expect(renderedText).toContain('Memon Goth, Karachi');
    expect(renderedText).not.toContain('Budget');
    expect(renderedText).not.toContain('Spent');
    expect(renderedText).not.toContain('Reached');
  });
});
