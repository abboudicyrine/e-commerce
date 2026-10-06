import { Injectable, computed, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import { AdminUser, LoginResponse } from './auth.models';

const TOKEN_KEY = 'admin_token';
const USER_KEY = 'admin_user';

/**
 * Signal-based State Store for administrative session management (ONAS Pattern).
 * Encapsulates reactive authentication state and dual-storage persistence.
 */
@Injectable({
    providedIn: 'root'
})
export class AuthStore {
    private readonly router = inject(Router);

    // Private writable signals
    private readonly _token = signal<string | null>(this.getStoredToken());
    private readonly _currentUser = signal<AdminUser | null>(this.getStoredUser());

    // Public readonly selectors
    readonly token = this._token.asReadonly();
    readonly currentUser = this._currentUser.asReadonly();

    // Derived reactive state
    readonly isAuthenticated = computed(() => !!this._token());
    readonly adminEmail = computed(() => this._currentUser()?.email ?? null);
    readonly adminDisplayName = computed(() => {
        const email = this._currentUser()?.email;
        if (!email) return 'Admin';
        const namePart = email.split('@')[0];
        return namePart.charAt(0).toUpperCase() + namePart.slice(1);
    });

    /**
     * Initializes a new session following a successful login.
     * Preserves exact existing keys ('admin_token', 'admin_user').
     */
    setSession(authData: LoginResponse, rememberMe: boolean = true): void {
        const user: AdminUser = {
            id: authData.adminId,
            email: authData.email,
            active: true
        };

        const targetStorage = rememberMe ? localStorage : sessionStorage;
        const otherStorage = rememberMe ? sessionStorage : localStorage;

        // Clean any stale token in opposite storage
        otherStorage.removeItem(TOKEN_KEY);
        otherStorage.removeItem(USER_KEY);

        // Save in target storage
        targetStorage.setItem(TOKEN_KEY, authData.token);
        targetStorage.setItem(USER_KEY, JSON.stringify(user));

        this._token.set(authData.token);
        this._currentUser.set(user);
    }

    /**
     * Clears all tokens and session state from storage and signals.
     */
    clearSession(): void {
        localStorage.removeItem(TOKEN_KEY);
        localStorage.removeItem(USER_KEY);
        sessionStorage.removeItem(TOKEN_KEY);
        sessionStorage.removeItem(USER_KEY);

        this._token.set(null);
        this._currentUser.set(null);
    }

    /**
     * Centralized logout: purges session and navigates to the login view.
     */
    logout(redirectToLogin: boolean = true): void {
        this.clearSession();
        if (redirectToLogin) {
            this.router.navigate(['/login']);
        }
    }

    private getStoredToken(): string | null {
        try {
            return localStorage.getItem(TOKEN_KEY) || sessionStorage.getItem(TOKEN_KEY);
        } catch {
            return null;
        }
    }

    private getStoredUser(): AdminUser | null {
        try {
            const raw = localStorage.getItem(USER_KEY) || sessionStorage.getItem(USER_KEY);
            return raw ? (JSON.parse(raw) as AdminUser) : null;
        } catch {
            return null;
        }
    }
}
