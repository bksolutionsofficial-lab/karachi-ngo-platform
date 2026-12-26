import { TestBed } from '@angular/core/testing';
import { afterEach, describe, expect, it } from 'vitest';
import { CardPhotoComponent } from './card-photo.component';

describe('CardPhotoComponent', () => {
  afterEach(() => TestBed.resetTestingModule());

  it('uses the CMS photo then labels the fallback after a load failure', () => {
    const fixture = TestBed.createComponent(CardPhotoComponent);
    fixture.componentRef.setInput('url', '/cms.jpg');
    fixture.componentRef.setInput('fallback', '/illustration.jpg');
    fixture.componentRef.setInput('fallbackAlt', 'Illustration');
    fixture.detectChanges();
    const element = fixture.nativeElement as HTMLElement;
    expect(element.querySelector('img')?.getAttribute('src')).toBe('/cms.jpg');
    expect(element.querySelector('.photo-label')).toBeNull();
    element.querySelector('img')!.dispatchEvent(new Event('error'));
    fixture.detectChanges();
    expect(element.querySelector('img')?.getAttribute('src')).toBe('/illustration.jpg');
    expect(element.querySelector('.photo-label')?.textContent).toContain('Illustrative photo');
    element.querySelector('img')!.dispatchEvent(new Event('error'));
    fixture.detectChanges();
    expect(element.querySelector('img')).toBeNull();
    expect(element.querySelector('.photo-unavailable')).not.toBeNull();
  });
});
