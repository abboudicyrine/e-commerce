import { Injectable, inject } from '@angular/core';
import { Observable, tap } from 'rxjs';
import { ApiResponse } from '@/app/core/models/api-response.model';
import { AdminUser, LoginRequest, LoginResponse } from '../models/auth.model';
import { AuthService as CoreAuthService } from '@/app/core/auth/auth.service';
import { AuthStore } from '@/app/core/auth/auth.store';

/**
 * @deprecated Legacy facade service for backward compatibility.
 * Inject `AuthStore` directly for state/session and `AuthService` (from core/auth) for API calls.
 */
@Injectable({
    providedIn: 'root'
})
export class AuthService {
    private readonly coreAuth = inject(CoreAuthService);
    private readonly authStore = inject(AuthStore);

    readonly token = this.authStore.token;
    readonly currentUser = this.authStore.currentUser;
    readonly isAuthenticated = this.authStore.isAuthenticated;

    login(credentials: LoginRequest): Observable<ApiResponse<LoginResponse>> {
        return this.coreAuth.login(credentials).pipe(
            tap((response) => {
                if (response?.success && response.data?.token) {
                    this.authStore.setSession(response.data);
                }
            })
        );
    }

    logout(): void {
        this.authStore.logout();
    }

    getToken(): string | null {
        return this.authStore.token();
    }
}

