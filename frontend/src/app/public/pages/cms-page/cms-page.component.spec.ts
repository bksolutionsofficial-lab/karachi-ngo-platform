import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { of, throwError } from 'rxjs';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { PublicContentService } from '../../../core/services/public-content.service';
import { SeoService } from '../../../core/services/seo.service';
import { LegalPageComponent } from '../legal-page/legal-page.component';
import { CmsPageComponent } from './cms-page.component';

describe('CMS public layout', () => {
  afterEach(() => TestBed.resetTestingModule());
  const page = {
    title: 'Privacy policy',
    contentHtml: '<h2>Data use</h2><p>Our privacy information.</p>',
  };
  function configure(
    component: typeof CmsPageComponent | typeof LegalPageComponent,
    result: object | null,
  ) {
    const content = { page: vi.fn(() => of(result)) };
    TestBed.configureTestingModule({
      imports: [component],
      providers: [
        provideRouter([]),
        { provide: PublicContentService, useValue: content },
        { provide: SeoService, useValue: { apply: vi.fn() } },
      ],
    });
    return content;
  }
  it('forwards the legal route slug to the CMS', async () => {
    const content = configure(LegalPageComponent, page);
    const fixture = TestBed.createComponent(LegalPageComponent);
    fixture.componentRef.setInput('slug', 'privacy-policy');
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();
    expect(content.page).toHaveBeenCalledWith('privacy-policy');
    expect(fixture.nativeElement.querySelector('h1')?.textContent).toContain('Privacy policy');
  });
  it('renders embedded CMS content without a second hero or H1', async () => {
    configure(CmsPageComponent, page);
    const fixture = TestBed.createComponent(CmsPageComponent);
    fixture.componentRef.setInput('slug', 'our-impact');
    fixture.componentRef.setInput('editorial', true);
    fixture.componentRef.setInput('embedded', true);
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('h1')).toBeNull();
    expect(fixture.nativeElement.textContent).toContain('Our privacy information.');
  });
  it('shows a contained empty state instead of a nested 404', async () => {
    configure(CmsPageComponent, null);
    const fixture = TestBed.createComponent(CmsPageComponent);
    fixture.componentRef.setInput('slug', 'our-impact');
    fixture.componentRef.setInput('embedded', true);
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('app-not-found')).toBeNull();
    expect(fixture.nativeElement.textContent).toContain('Further information');
  });
  it('shows a recoverable error instead of a false 404 if a published page fails to load', async () => {
    const content = configure(CmsPageComponent, page);
    content.page.mockReturnValueOnce(throwError(() => ({ status: 503 })));
    const fixture = TestBed.createComponent(CmsPageComponent);
    fixture.componentRef.setInput('slug', 'privacy-policy');
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('app-not-found')).toBeNull();
    expect(fixture.nativeElement.textContent).toContain('Please try again');
    fixture.nativeElement.querySelector('app-button button').click();
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();
    expect(fixture.nativeElement.textContent).toContain('Our privacy information.');
  });
});
