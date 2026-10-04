import { HttpInterceptorFn, HttpErrorResponse } from '@angular/common/http';
import { inject } from '@angular/core';
import { Router } from '@angular/router';
import { catchError, finalize, throwError } from 'rxjs';
import { LoaderStore } from '../ui/loader.store';
import { ToastService } from '../ui/toast.service';

export const loaderInterceptor: HttpInterceptorFn = (req, next) => {
    const loaderStore = inject(LoaderStore);

    // Exemption header if a request needs silent background processing
    if (req.headers.has('skip-loader')) {
        const cleanedReq = req.clone({ headers: req.headers.delete('skip-loader') });
        return next(cleanedReq);
    }

    loaderStore.start();
    return next(req).pipe(
        finalize(() => loaderStore.stop())
    );
};

export const errorInterceptor: HttpInterceptorFn = (req, next) => {
    const toast = inject(ToastService);
    const router = inject(Router);

    const skipErrorToast = req.headers.has('skip-error-toast') || req.headers.has('skip-toast');
    const cleanedReq = skipErrorToast
        ? req.clone({ headers: req.headers.delete('skip-error-toast').delete('skip-toast') })
        : req;

    return next(cleanedReq).pipe(
        catchError((error: HttpErrorResponse) => {
            let errorMessage = 'Une erreur inattendue est survenue.';

            if (error.error instanceof ErrorEvent) {
                // Erreur côté client
                errorMessage = error.error.message;
            } else if (error.error && typeof error.error === 'object' && error.error.message) {
                // Erreur retournée par le backend Spring Boot
                errorMessage = error.error.message;
            } else if (error.status === 0) {
                errorMessage = 'Impossible de joindre le serveur. Vérifiez votre connexion.';
            } else if (error.status === 401) {
                errorMessage = 'Identifiants invalides ou session expirée.';
            } else if (error.status === 403) {
                errorMessage = 'Accès interdit. Vous ne disposez pas des permissions requises.';
            } else if (error.status === 404) {
                errorMessage = 'Ressource demandée non trouvée.';
            } else if (error.status >= 500) {
                errorMessage = 'Erreur interne du serveur.';
            }

            // Afficher le message d'erreur uniquement si ce n'est pas silencieux et pas le formulaire de login
            if (!skipErrorToast && !cleanedReq.url.includes('/auth/login')) {
                toast.error('Erreur API', errorMessage);
            }

            // En cas d'expiration de session sur une ressource protégée, rediriger vers login
            if (error.status === 401 && !cleanedReq.url.includes('/auth/login')) {
                localStorage.removeItem('admin_token');
                localStorage.removeItem('admin_user');
                sessionStorage.removeItem('admin_token');
                router.navigate(['/login']);
            }

            return throwError(() => error);
        })
    );
};

export const authInterceptor: HttpInterceptorFn = (req, next) => {
    const token = localStorage.getItem('admin_token') || sessionStorage.getItem('admin_token');

    if (token) {
        const cloned = req.clone({
            setHeaders: {
                Authorization: `Bearer ${token}`
            }
        });
        return next(cloned);
    }

    return next(req);
};
