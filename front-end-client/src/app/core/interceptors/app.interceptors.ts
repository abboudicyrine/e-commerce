import { HttpInterceptorFn, HttpErrorResponse } from '@angular/common/http';
import { inject } from '@angular/core';
import { catchError, finalize, throwError } from 'rxjs';
import { LoaderStore } from '../ui/loader.store';
import { ToastService } from '../ui/toast.service';

export const loaderInterceptor: HttpInterceptorFn = (req, next) => {
    const loaderStore = inject(LoaderStore);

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

    return next(req).pipe(
        catchError((error: HttpErrorResponse) => {
            let errorMessage = 'Une erreur est survenue lors de la communication avec le serveur.';

            if (error.error instanceof ErrorEvent) {
                errorMessage = error.error.message;
            } else if (error.error && typeof error.error === 'object' && error.error.message) {
                errorMessage = error.error.message;
            } else if (error.status === 0) {
                errorMessage = 'Impossible de contacter le service boutique. Veuillez réessayer ultérieurement.';
            } else if (error.status === 404) {
                errorMessage = 'Le produit ou la ressource demandée est indisponible.';
            } else if (error.status >= 500) {
                errorMessage = 'Service momentanément indisponible.';
            }

            toast.error('Information', errorMessage);
            return throwError(() => error);
        })
    );
};
