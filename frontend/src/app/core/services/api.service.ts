import { HttpClient, HttpParams, HttpResponse } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, map } from 'rxjs';
import { environment } from '../../../environments/environment';

type Params = Record<string, string | number | boolean | null | undefined>;

/**
 * Typed wrapper around HttpClient.
 *
 * <p>Centralises the base URL, query parameter handling and error propagation so feature services
 * stay declarative. Errors are surfaced as `ApiError` values by `errorInterceptor`; this service
 * never swallows them.
 */
@Injectable({ providedIn: 'root' })
export class ApiService {
  private readonly http = inject(HttpClient);
  private readonly base = environment.apiBaseUrl.replace(/\/$/, '');

  get<T>(path: string, params?: Params): Observable<T> {
    return this.http.get<T>(this.url(path), {
      params: this.toParams(params),
      withCredentials: !path.replace(/^\//, "").startsWith("public/"),
    });
  }

  /** GET returning the raw body as text (CSV exports). */
  getText(path: string, params?: Params): Observable<string> {
    return this.http.get(this.url(path), {
      params: this.toParams(params),
      responseType: 'text',
      withCredentials: !path.replace(/^\//, "").startsWith("public/"),
    });
  }

  /** GET returning the full response (needed for Content-Disposition filenames). */
  getBlob(path: string, params?: Params): Observable<HttpResponse<Blob>> {
    return this.http.get(this.url(path), {
      params: this.toParams(params),
      responseType: 'blob',
      observe: 'response',
      withCredentials: !path.replace(/^\//, "").startsWith("public/"),
    });
  }

  post<T>(path: string, body: unknown = {}): Observable<T> {
    return this.http.post<T>(this.url(path), body, { withCredentials: !path.replace(/^\//, "").startsWith("public/") });
  }

  put<T>(path: string, body: unknown = {}): Observable<T> {
    return this.http.put<T>(this.url(path), body, { withCredentials: true });
  }

  patch<T>(path: string, body: unknown = {}): Observable<T> {
    return this.http.patch<T>(this.url(path), body, { withCredentials: true });
  }

  delete<T>(path: string): Observable<T> {
    return this.http.delete<T>(this.url(path), { withCredentials: true });
  }

  upload<T>(path: string, file: File, fields: Record<string, string> = {}): Observable<T> {
    const form = new FormData();
    form.append('file', file, file.name);
    Object.entries(fields).forEach(([key, value]) => form.append(key, value));
    return this.http.post<T>(this.url(path), form, { withCredentials: true });
  }

  /** Builds a query string without importing helpers into every feature service. */
  private toParams(params?: Params): HttpParams {
    let httpParams = new HttpParams();
    if (!params) {
      return httpParams;
    }
    Object.entries(params).forEach(([key, value]) => {
      if (value !== null && value !== undefined && value !== '') {
        httpParams = httpParams.set(key, String(value));
      }
    });
    return httpParams;
  }

  private url(path: string): string {
    return `${this.base}${path.startsWith('/') ? path : `/${path}`}`;
  }

  /** Convenience for callers that need the API origin (e.g. building absolute media URLs). */
  origin(): string {
    return this.base.replace(/\/api\/v1$/, '');
  }

  mapResponse<T, R>(source: Observable<T>, fn: (value: T) => R): Observable<R> {
    return source.pipe(map(fn));
  }
}
