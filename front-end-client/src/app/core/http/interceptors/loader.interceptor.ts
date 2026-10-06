import { HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { finalize } from 'rxjs';
import { LoaderStore } from '../../ui/loader.store';
import { SKIP_LOADER } from '../context-tokens';

export const loaderInterceptor: HttpInterceptorFn = (req, next) => {
    // 1. Check typed context token
    if (req.context.get(SKIP_LOADER)) {
        return next(req);
    }

    // 2. Check and strip legacy header to avoid sending internal control headers to Spring Boot
    if (req.headers.has('skip-loader')) {
        const cleaned = req.clone({ headers: req.headers.delete('skip-loader') });
        return next(cleaned);
    }

    // 3. Skip static assets, translation files, and images
    if (
        req.url.includes('/assets/') ||
        req.url.includes('/i18n/') ||
        req.url.endsWith('.json') ||
        req.url.endsWith('.svg') ||
        req.url.endsWith('.png') ||
        req.url.endsWith('.webp')
    ) {
        return next(req);
    }

    const loaderStore = inject(LoaderStore);
    loaderStore.start();

    return next(req).pipe(
        finalize(() => loaderStore.stop())
    );
};
