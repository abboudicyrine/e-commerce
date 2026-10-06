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

    protected get<T>(
        path: string,
        params?: Record<string, any> | HttpParams,
        headersOrOptions?: Record<string, string> | HttpHeaders | ApiRequestOptions
    ): Observable<T> {
        const resolved = this.resolveOptions(headersOrOptions, params);
        return this.http.get<T>(`${this.baseUrl}${path}`, {
            params: resolved.params,
            headers: resolved.headers,
            context: resolved.context
        });
    }

    protected post<T>(
        path: string,
        body?: any,
        headersOrOptions?: Record<string, string> | HttpHeaders | ApiRequestOptions
    ): Observable<T> {
        const resolved = this.resolveOptions(headersOrOptions);
        return this.http.post<T>(`${this.baseUrl}${path}`, body, {
            params: resolved.params,
            headers: resolved.headers,
            context: resolved.context
        });
    }

    protected put<T>(
        path: string,
        body?: any,
        headersOrOptions?: Record<string, string> | HttpHeaders | ApiRequestOptions
    ): Observable<T> {
        const resolved = this.resolveOptions(headersOrOptions);
        return this.http.put<T>(`${this.baseUrl}${path}`, body, {
            params: resolved.params,
            headers: resolved.headers,
            context: resolved.context
        });
    }
    protected httpDelete<T>(
        path: string,
        options?: ApiRequestOptions
    ): Observable<T> {
        const resolved = this.resolveOptions(options);
        return this.http.delete<T>(`${this.baseUrl}${path}`, {
            params: resolved.params,
            headers: resolved.headers,
            context: resolved.context
        });
    }

    protected patch<T>(
        path: string,
        body?: any,
        headersOrOptions?: Record<string, string> | HttpHeaders | ApiRequestOptions
    ): Observable<T> {
        const resolved = this.resolveOptions(headersOrOptions);
        return this.http.patch<T>(`${this.baseUrl}${path}`, body, {
            params: resolved.params,
            headers: resolved.headers,
            context: resolved.context
        });
    }

    private resolveOptions(
        input?: Record<string, string> | HttpHeaders | ApiRequestOptions,
        fallbackParams?: Record<string, any> | HttpParams
    ): { params?: HttpParams; headers?: HttpHeaders; context?: HttpContext } {
        if (!input) {
            return { params: this.createParams(fallbackParams) };
        }

        if (input instanceof HttpHeaders) {
            return { headers: input, params: this.createParams(fallbackParams) };
        }

        // Check if it's an ApiRequestOptions (has params, context, or is plain headers)
        if ('context' in input || 'params' in input || 'headers' in input) {
            const opts = input as ApiRequestOptions;
            return {
                params: this.createParams(opts.params ?? fallbackParams),
                headers: this.createHeaders(opts.headers),
                context: opts.context
            };
        }

        // Otherwise treated as Record<string, string> headers
        return {
            headers: this.createHeaders(input as Record<string, string>),
            params: this.createParams(fallbackParams)
        };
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
