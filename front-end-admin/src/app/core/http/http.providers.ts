import { EnvironmentProviders, makeEnvironmentProviders } from '@angular/core';
import { provideHttpClient, withInterceptors, withInterceptorsFromDi } from '@angular/common/http';
import { authInterceptor } from './interceptors/auth.interceptor';
import { loaderInterceptor } from './interceptors/loader.interceptor';
import { errorInterceptor } from './interceptors/error.interceptor';

/**
 * Configures the centralized HTTP infrastructure following ONAS conventions.
 */
export function provideCoreHttp(): EnvironmentProviders {
    return makeEnvironmentProviders([
        provideHttpClient(
            withInterceptors([
                authInterceptor,
                loaderInterceptor,
                errorInterceptor
            ]),
            withInterceptorsFromDi()
        )
    ]);
}
