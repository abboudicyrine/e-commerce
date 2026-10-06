import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { API_BASE_URL } from '@/app/core/config/api.config';
import { ApiResponse } from '@/app/core/models/api-response.model';
import { LoginRequest, LoginResponse } from './auth.models';

/**
 * Pure HTTP client for authentication endpoints.
 * State management and session persistence are handled by AuthStore.
 */
@Injectable({
    providedIn: 'root'
})
export class AuthService {
    private readonly http = inject(HttpClient);
    private readonly baseUrl = inject(API_BASE_URL);

    /**
     * Authenticates an admin against the backend API.
     */
    login(credentials: LoginRequest): Observable<ApiResponse<LoginResponse>> {
        return this.http.post<ApiResponse<LoginResponse>>(`${this.baseUrl}/auth/login`, credentials);
    }
}
