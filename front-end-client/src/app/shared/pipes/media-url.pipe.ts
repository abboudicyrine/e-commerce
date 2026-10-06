import { Pipe, PipeTransform, inject } from '@angular/core';
import { API_BASE_URL } from '@/app/core/config/api.config';

/**
 * Pure helper function to resolve relative media paths against backend origin.
 */
export function resolveMediaUrl(
    relativePathOrUrl: string | null | undefined,
    baseUrl: string,
    fallback: string = ''
): string {
    if (!relativePathOrUrl) {
        return fallback;
    }
    if (relativePathOrUrl.startsWith('http://') || relativePathOrUrl.startsWith('https://')) {
        return relativePathOrUrl;
    }
    const backendOrigin = baseUrl.replace(/\/api\/?$/, '');
    const cleanPath = relativePathOrUrl.startsWith('/') ? relativePathOrUrl : `/${relativePathOrUrl}`;
    return `${backendOrigin}${cleanPath}`;
}

/**
 * Transforms a backend media path (e.g. '/images/products/bag.jpg') into an absolute URL.
 * Preserves existing absolute URLs and respects null/undefined fallbacks.
 */
@Pipe({
    name: 'mediaUrl',
    standalone: true
})
export class MediaUrlPipe implements PipeTransform {
    private readonly baseUrl = inject(API_BASE_URL, { optional: true }) || 'http://localhost:8080/api';

    transform(relativePathOrUrl: string | null | undefined, fallback: string = ''): string {
        return resolveMediaUrl(relativePathOrUrl, this.baseUrl, fallback);
    }
}
