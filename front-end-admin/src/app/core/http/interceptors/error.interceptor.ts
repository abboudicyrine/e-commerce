import { HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { Router } from '@angular/router';
import { catchError, throwError } from 'rxjs';
import { ToastService } from '../../ui/toast.service';
import { NO_REDIRECT, NO_TOAST } from '../context-tokens';
import { AuthStore } from '../../auth/auth.store';

/**
 * Anti-spam state for toasts to prevent duplicate messages (ONAS pattern)
 */
const lastErrorTime = new Map<string, number>();
const DEFAULT_COOLDOWN = 3000; // 3 seconds
const OFFLINE_COOLDOWN = 10000; // 10 seconds for backend offline

function shouldShowError(message: string, cooldown: number = DEFAULT_COOLDOWN): boolean {
    const now = Date.now();
    const lastTime = lastErrorTime.get(message) || 0;
    if (now - lastTime > cooldown) {
        lastErrorTime.set(message, now);
        return true;
    }
    return false;
}

export const errorInterceptor: HttpInterceptorFn = (req, next) => {
    const toast = inject(ToastService);
    const router = inject(Router);
    const authStore = inject(AuthStore);

    const noToast = req.context.get(NO_TOAST) || req.headers.has('skip-error-toast') || req.headers.has('skip-toast');
    const noRedirect = req.context.get(NO_REDIRECT);

    // Strip legacy headers so they never leak downstream to the backend
    let forwardReq = req;
    if (req.headers.has('skip-error-toast') || req.headers.has('skip-toast')) {
        forwardReq = req.clone({
            headers: req.headers.delete('skip-error-toast').delete('skip-toast')
        });
    }

    return next(forwardReq).pipe(
        catchError((error: unknown) => {
            if (error instanceof HttpErrorResponse) {
                // Ignore static asset / translation failures to avoid noisy toasts
                if (req.url.includes('/assets/') || req.url.includes('/i18n/') || req.url.endsWith('.json')) {
                    return throwError(() => error);
                }

                let userMessage = 'Une erreur inattendue est survenue.';
                let currentCooldown = DEFAULT_COOLDOWN;

                if (error.error instanceof ErrorEvent) {
                    userMessage = error.error.message;
                } else if (error.error && typeof error.error === 'object' && error.error.message) {
                    userMessage = error.error.message;
                } else if (typeof error.error === 'string' && error.error.trim().length > 0) {
                    userMessage = error.error;
                } else {
                    switch (error.status) {
                        case 0:
                            userMessage = 'Impossible de joindre le serveur. Vérifiez votre connexion.';
                            currentCooldown = OFFLINE_COOLDOWN;
                            break;
                        case 400:
                            userMessage = 'Requête invalide. Veuillez vérifier les données saisies.';
                            break;
                        case 401:
                            userMessage = 'Identifiants invalides ou session expirée.';
                            break;
                        case 403:
                            userMessage = 'Accès interdit. Vous ne disposez pas des permissions requises.';
                            break;
                        case 404:
                            userMessage = 'Ressource demandée non trouvée.';
                            break;
                        case 500:
                        case 502:
                        case 503:
                        case 504:
                            userMessage = 'Erreur interne du serveur.';
                            break;
                        default:
                            userMessage = 'Une erreur inattendue est survenue.';
                            break;
                    }
                }

                const isLoginRequest = forwardReq.url.includes('/auth/login');

                // Display toast with anti-spam check (silent on login form to avoid duplicate credentials message)
                if (!noToast && !isLoginRequest && shouldShowError(userMessage, currentCooldown)) {
                    toast.error('Erreur API', userMessage);
                }

                // Handle session expiration on protected resources
                if (error.status === 401 && !isLoginRequest && !noRedirect) {
                    authStore.clearSession();

                    if (!router.url.includes('/login')) {
                        router.navigate(['/login']);
                    }
                }
            }

            return throwError(() => error);
        })
    );
};
