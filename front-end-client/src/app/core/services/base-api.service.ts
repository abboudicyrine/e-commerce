import { HttpClient, HttpContext, HttpHeaders, HttpParams } from '@angular/common/http';
import { inject } from '@angular/core';
import { Observable } from 'rxjs';
import { API_BASE_URL } from '../config/api.config';

export interface ApiRequestOptions {
    params?: Record<string, any> | HttpParams;
    headers?: Record<string, string> | HttpHeaders;
    context?: HttpContext;
}

export abstract class BaseApiService {
    protected readonly http = inject(HttpClient);
    protected readonly baseUrl = inject(API_BASE_URL);

    protected get<T>(path: string, params?: Record<string, any> | HttpParams, options?: ApiRequestOptions): Observable<T> {
        return this.http.get<T>(`${this.baseUrl}${path}`, {
            params: this.createParams(params),
            headers: this.createHeaders(options?.headers),
            context: options?.context
        });
    }

    protected post<T>(path: string, body?: any, options?: ApiRequestOptions): Observable<T> {
        return this.http.post<T>(`${this.baseUrl}${path}`, body, {
            params: this.createParams(options?.params),
            headers: this.createHeaders(options?.headers),
            context: options?.context
        });
    }

    protected put<T>(path: string, body?: any, options?: ApiRequestOptions): Observable<T> {
        return this.http.put<T>(`${this.baseUrl}${path}`, body, {
            params: this.createParams(options?.params),
            headers: this.createHeaders(options?.headers),
            context: options?.context
        });
    }

    protected delete<T>(path: string, options?: ApiRequestOptions): Observable<T> {
        return this.http.delete<T>(`${this.baseUrl}${path}`, {
            params: this.createParams(options?.params),
            headers: this.createHeaders(options?.headers),
            context: options?.context
        });
    }

    protected patch<T>(path: string, body?: any, options?: ApiRequestOptions): Observable<T> {
        return this.http.patch<T>(`${this.baseUrl}${path}`, body, {
            params: this.createParams(options?.params),
            headers: this.createHeaders(options?.headers),
            context: options?.context
        });
    }

    private createParams(params?: Record<string, any> | HttpParams): HttpParams | undefined {
        if (!params) {
            return undefined;
        }
        if (params instanceof HttpParams) {
            return params;
        }
        let httpParams = new HttpParams();
        Object.keys(params).forEach((key) => {
            const value = params[key];
            if (value !== undefined && value !== null) {
                httpParams = httpParams.append(key, String(value));
            }
        });
        return httpParams;
    }

    private createHeaders(headers?: Record<string, string> | HttpHeaders): HttpHeaders | undefined {
        if (!headers) {
            return undefined;
        }
        if (headers instanceof HttpHeaders) {
            return headers;
        }
        return new HttpHeaders(headers);
    }
}
