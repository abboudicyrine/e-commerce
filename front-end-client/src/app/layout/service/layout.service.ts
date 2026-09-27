import { Injectable, signal, computed, effect } from '@angular/core';

export interface StoreLayoutConfig {
    darkTheme: boolean;
    primary: string;
}

@Injectable({
    providedIn: 'root'
})
export class LayoutService {
    readonly layoutConfig = signal<StoreLayoutConfig>({
        darkTheme: false,
        primary: 'aubergine'
    });

    readonly mobileMenuOpen = signal<boolean>(false);

    readonly isDarkTheme = computed(() => this.layoutConfig().darkTheme);

    constructor() {
        effect(() => {
            const config = this.layoutConfig();
            if (config.darkTheme) {
                document.documentElement.classList.add('app-dark');
            } else {
                document.documentElement.classList.remove('app-dark');
            }
        });
    }

    toggleDarkMode(): void {
        this.layoutConfig.update((cfg) => ({ ...cfg, darkTheme: !cfg.darkTheme }));
    }

    toggleMobileMenu(): void {
        this.mobileMenuOpen.update((open) => !open);
    }

    closeMobileMenu(): void {
        this.mobileMenuOpen.set(false);
    }
}
