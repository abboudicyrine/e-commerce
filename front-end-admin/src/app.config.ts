import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { ApplicationConfig, provideZonelessChangeDetection } from '@angular/core';
import { provideRouter, withEnabledBlockingInitialNavigation, withInMemoryScrolling } from '@angular/router';
import { AppThemePreset } from './app/core/config/theme.preset';
import { providePrimeNG } from 'primeng/config';
import { MessageService, ConfirmationService } from 'primeng/api';
import { appRoutes } from './app.routes';
import { authInterceptor, errorInterceptor, loaderInterceptor } from './app/core/interceptors/app.interceptors';

export const appConfig: ApplicationConfig = {
    providers: [
        provideRouter(
            appRoutes,
            withInMemoryScrolling({ anchorScrolling: 'enabled', scrollPositionRestoration: 'enabled' }),
            withEnabledBlockingInitialNavigation()
        ),
        provideHttpClient(withInterceptors([authInterceptor, loaderInterceptor, errorInterceptor])),
        provideZonelessChangeDetection(),
        providePrimeNG({
            theme: { preset: AppThemePreset, options: { darkModeSelector: '.app-dark' } }
        }),
        MessageService,
        ConfirmationService
    ]
};
