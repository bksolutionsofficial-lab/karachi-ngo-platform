import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { ApiService } from './api.service';
import { environment } from '../../../environments/environment';

/**
 * The wrapper's whole job is consistency: every call goes to the same base, carries cookies, and
 * drops empty query values instead of sending `?q=` and breaking server-side filters.
 */
describe('ApiService', () => {
  let service: ApiService;
  let http: HttpTestingController;
  const base = environment.apiBaseUrl.replace(/\/$/, '');

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    service = TestBed.inject(ApiService);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  it('prefixes the API base and always sends credentials', () => {
    service.get('/admin/users').subscribe();
    const request = http.expectOne((req) => req.url === `${base}/admin/users`);
    expect(request.request.withCredentials).toBe(true);
    expect(request.request.method).toBe('GET');
    request.flush({});
  });

  it('does not send session cookies with public reads or form submissions', () => {
    service.get('/public/settings').subscribe();
    const read = http.expectOne(base + '/public/settings');
    expect(read.request.withCredentials).toBe(false);
    read.flush({});
    service.post('/public/contact', {}).subscribe();
    const write = http.expectOne(base + '/public/contact');
    expect(write.request.withCredentials).toBe(false);
    write.flush({});
  });

  it('omits null, undefined and empty-string query parameters', () => {
    service
      .get('/admin/donations', { page: 0, size: 20, q: '', status: null, campaignId: undefined })
      .subscribe();
    const request = http.expectOne((req) => req.url === `${base}/admin/donations`);
    expect(request.request.params.get('page')).toBe('0');
    expect(request.request.params.get('size')).toBe('20');
    expect(request.request.params.has('q')).toBe(false);
    expect(request.request.params.has('status')).toBe(false);
    expect(request.request.params.has('campaignId')).toBe(false);
    request.flush({});
  });

  it('keeps the value 0 rather than treating it as absent', () => {
    service.get('/admin/reports', { page: 0, publishStatus: 0 }).subscribe();
    const request = http.expectOne((req) => req.url === `${base}/admin/reports`);
    expect(request.request.params.get('page')).toBe('0');
    expect(request.request.params.get('publishStatus')).toBe('0');
    request.flush([]);
  });

  it('returns CSV responses as plain text', () => {
    let body = '';
    service.getText('/admin/users/export').subscribe((value) => (body = value));
    const request = http.expectOne((req) => req.url === `${base}/admin/users/export`);
    expect(request.request.responseType).toBe('text');
    request.flush('id,name\r\n1,Amina');
    expect(body).toContain('Amina');
  });

  it('propagates server errors instead of swallowing them', () => {
    let message: string | undefined;
    service.get('/admin/users').subscribe({ error: (error) => (message = error.message) });
    http
      .expectOne((req) => req.url === `${base}/admin/users`)
      .flush(
        { status: 403, message: 'You do not have permission to view users.' },
        { status: 403, statusText: 'Forbidden' },
      );
    expect(message).toBeDefined();
  });
});
