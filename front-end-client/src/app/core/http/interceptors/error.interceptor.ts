import { HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { catchError, throwError } from 'rxjs';
import { ToastService } from '../../ui/toast.service';
import { NO_TOAST } from '../context-tokens';

/**
 * Anti-spam state to prevent flooding users with identical toast errors (ONAS pattern)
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

    // Check control flags
    const noToast = req.context.get(NO_TOAST) || req.headers.has('skip-error-toast') || req.headers.has('skip-toast');

    // Strip legacy headers so they never leak to backend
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

                let userMessage = 'Une erreur est survenue lors de la communication avec le serveur.';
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
                            userMessage = 'Impossible de contacter le service boutique. Veuillez vérifier votre connexion.';
                            currentCooldown = OFFLINE_COOLDOWN;
                            break;
                        case 400:
                            userMessage = 'Requête invalide. Veuillez vérifier les informations saisies.';
                            break;
                        case 404:
                            userMessage = 'Le produit ou la ressource demandée est indisponible.';
                            break;
                        case 500:
                        case 502:
                        case 503:
                        case 504:
                            userMessage = 'Service momentanément indisponible.';
                            break;
                        default:
                            userMessage = 'Une erreur est survenue lors de la communication avec le serveur.';
                            break;
                    }
                }

                // Display Toast with Anti-Spam (correcting the title from old 'Information' to 'Erreur')
                if (!noToast && shouldShowError(userMessage, currentCooldown)) {
                    toast.error('Erreur', userMessage);
                }
            }

            return throwError(() => error);
        })
    );
};
