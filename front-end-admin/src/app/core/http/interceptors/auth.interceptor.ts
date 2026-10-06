import { HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { SKIP_AUTH } from '../context-tokens';
import { AuthStore } from '../../auth/auth.store';

/**
 * Functional interceptor injecting the admin JWT Bearer token from AuthStore.
 */
export const authInterceptor: HttpInterceptorFn = (req, next) => {
    if (req.context.get(SKIP_AUTH)) {
        return next(req);
    }

    const authStore = inject(AuthStore);
    const token = authStore.token();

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
