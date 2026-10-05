import { definePreset } from '@primeuix/themes';
import Aura from '@primeuix/themes/aura';

/**
 * PrimeNG Custom Theme Preset
 * Centralized Black (#181517) & Champagne Gold (#C6A15B) brand configuration.
 * Aligned with Maison M luxury operational console design system.
 */
export const AppThemePreset = definePreset(Aura, {
    semantic: {
        primary: {
            50: '#F0EDEE',
            100: '#E1DCDE',
            200: '#C4BCC0',
            300: '#8E828A',
            400: '#544A52',
            500: '#181517',
            600: '#2E282D',
            700: '#0F0D0F',
            800: '#0B090B',
            900: '#060506',
            950: '#000000'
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
                    background: '{primary.50}',
                    focusBackground: '{primary.100}',
                    color: '{primary.700}',
                    focusColor: '{primary.800}'
                }
            },
            dark: {
                primary: {
                    color: '#F5F3F5',
                    inverseColor: '#110E11',
                    hoverColor: '#FFFFFF',
                    activeColor: '#E1DCDE'
                },
                highlight: {
                    background: 'rgba(212, 180, 115, 0.16)',
                    focusBackground: 'rgba(212, 180, 115, 0.24)',
                    color: '#D4B473',
                    focusColor: '#E2C78E'
                }
            }
        }
    }
});
