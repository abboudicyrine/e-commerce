import { Injectable, computed, inject, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Router } from '@angular/router';
import { Observable, tap } from 'rxjs';
import { API_BASE_URL } from '@/app/core/config/api.config';
import { ApiResponse } from '@/app/core/models/api-response.model';
import { AdminUser, LoginRequest, LoginResponse } from '../models/auth.model';

@Injectable({
    providedIn: 'root'
})
export class AuthService {
    private readonly http = inject(HttpClient);
    private readonly router = inject(Router);
    private readonly baseUrl = inject(API_BASE_URL);

    private readonly TOKEN_KEY = 'admin_token';
    private readonly USER_KEY = 'admin_user';

    readonly token = signal<string | null>(this.getStoredToken());
    readonly currentUser = signal<AdminUser | null>(this.getStoredUser());
    readonly isAuthenticated = computed(() => !!this.token());

    login(credentials: LoginRequest): Observable<ApiResponse<LoginResponse>> {
        return this.http.post<ApiResponse<LoginResponse>>(`${this.baseUrl}/auth/login`, credentials).pipe(
            tap((response) => {
                if (response?.success && response.data?.token) {
                    this.setSession(response.data);
                }
            })
        );
    }

    logout(): void {
        localStorage.removeItem(this.TOKEN_KEY);
        localStorage.removeItem(this.USER_KEY);
        this.token.set(null);
        this.currentUser.set(null);
        this.router.navigate(['/login']);
    }

    getToken(): string | null {
        return this.token();
    }

    private setSession(authData: LoginResponse): void {
        localStorage.setItem(this.TOKEN_KEY, authData.token);
        const user: AdminUser = {
            id: authData.adminId,
            email: authData.email,
            active: true
        };
        localStorage.setItem(this.USER_KEY, JSON.stringify(user));
        this.token.set(authData.token);
        this.currentUser.set(user);
    }

    private getStoredToken(): string | null {
        try {
            return localStorage.getItem(this.TOKEN_KEY);
        } catch {
            return null;
        }
    }

    private getStoredUser(): AdminUser | null {
        try {
            const raw = localStorage.getItem(this.USER_KEY);
            return raw ? JSON.parse(raw) : null;
        } catch {
            return null;
        }
    }
}
