import { definePreset } from '@primeuix/themes';
import Aura from '@primeuix/themes/aura';

/**
 * PrimeNG Custom Theme Preset
 * Centralized Aubergine (#4C1D45) & Gold (#C6A15B) brand configuration.
 */
export const AppThemePreset = definePreset(Aura, {
    semantic: {
        primary: {
            50: '#FAF4F9',
            100: '#EADDE7',
            200: '#D5BCCD',
            300: '#B890AD',
            400: '#8C5280',
            500: '#4C1D45',
            600: '#632A59',
            700: '#4C1D45',
            800: '#381533',
            900: '#250E22',
            950: '#170915'
        },
        colorScheme: {
            light: {
                primary: {
                    color: '{primary.500}',
                    inverseColor: '#ffffff',
                    hoverColor: '{primary.600}',
                    activeColor: '{primary.700}'
                },
                highlight: {
                    background: '{primary.100}',
                    focusBackground: '{primary.200}',
                    color: '{primary.700}',
                    focusColor: '{primary.800}'
                }
            },
            dark: {
                primary: {
                    color: '{primary.300}',
                    inverseColor: '#141113',
                    hoverColor: '{primary.200}',
                    activeColor: '{primary.100}'
                },
                highlight: {
                    background: 'rgba(157, 83, 144, 0.22)',
                    focusBackground: 'rgba(157, 83, 144, 0.3)',
                    color: '{primary.100}',
                    focusColor: '{primary.50}'
                }
            }
        }
    }
});
