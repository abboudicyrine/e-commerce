import { ApplicationConfig, provideZonelessChangeDetection } from '@angular/core';
import { provideRouter, withEnabledBlockingInitialNavigation, withInMemoryScrolling } from '@angular/router';
import { AppThemePreset } from './app/core/config/theme.preset';
import { providePrimeNG } from 'primeng/config';
import { MessageService, ConfirmationService } from 'primeng/api';
import { appRoutes } from './app.routes';
import { provideCoreHttp } from './app/core/http/http.providers';

export const appConfig: ApplicationConfig = {
    providers: [
        provideRouter(
            appRoutes,
            withInMemoryScrolling({ anchorScrolling: 'enabled', scrollPositionRestoration: 'enabled' }),
            withEnabledBlockingInitialNavigation()
        ),
        provideCoreHttp(),
        provideZonelessChangeDetection(),
        providePrimeNG({
            theme: { preset: AppThemePreset, options: { darkModeSelector: '.app-dark' } }
        }),
        MessageService,
        ConfirmationService
    ]
};
