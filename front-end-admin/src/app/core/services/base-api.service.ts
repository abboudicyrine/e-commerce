import { HttpClient, HttpHeaders, HttpParams } from '@angular/common/http';
import { inject } from '@angular/core';
import { Observable } from 'rxjs';
import { API_BASE_URL } from '../config/api.config';

export abstract class BaseApiService {
    protected readonly http = inject(HttpClient);
    protected readonly baseUrl = inject(API_BASE_URL);

    protected get<T>(path: string, params?: Record<string, any>, headers?: Record<string, string>): Observable<T> {
        let httpHeaders: HttpHeaders | undefined;
        if (headers) {
            httpHeaders = new HttpHeaders(headers);
        }
        return this.http.get<T>(`${this.baseUrl}${path}`, {
            params: this.createParams(params),
            headers: httpHeaders
        });
    }

    protected post<T>(path: string, body?: any, headers?: Record<string, string>): Observable<T> {
        let httpHeaders: HttpHeaders | undefined;
        if (headers) {
            httpHeaders = new HttpHeaders(headers);
        }
        return this.http.post<T>(`${this.baseUrl}${path}`, body, { headers: httpHeaders });
    }

    protected put<T>(path: string, body?: any, headers?: Record<string, string>): Observable<T> {
        let httpHeaders: HttpHeaders | undefined;
        if (headers) {
            httpHeaders = new HttpHeaders(headers);
        }
        return this.http.put<T>(`${this.baseUrl}${path}`, body, { headers: httpHeaders });
    }

    protected httpDelete<T>(path: string): Observable<T> {
        return this.http.delete<T>(`${this.baseUrl}${path}`);
    }

    protected patch<T>(path: string, body?: any): Observable<T> {
        return this.http.patch<T>(`${this.baseUrl}${path}`, body);
    }

    private createParams(params?: Record<string, any>): HttpParams {
        let httpParams = new HttpParams();
        if (params) {
            Object.keys(params).forEach((key) => {
                const value = params[key];
                if (value !== undefined && value !== null) {
                    httpParams = httpParams.append(key, String(value));
                }
            });
        }
        return httpParams;
    }
}
