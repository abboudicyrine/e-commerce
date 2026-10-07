import { definePreset } from '@primeuix/themes';
import Aura from '@primeuix/themes/aura';

/**
 * PrimeNG Custom Theme Preset
 * Centralized Maison M Aubergine (#4C1D45) & Champagne Gold (#C6A15B) brand configuration.
 * Aligned with Maison M luxury operational console design system.
 */
export const AppThemePreset = definePreset(Aura, {
    semantic: {
        primary: {
            50: '#F9F5F8',
            100: '#EADDE7',
            200: '#D1A4CB',
            300: '#A8689E',
            400: '#7D3B73',
            500: '#4C1D45',
            600: '#632A59',
            700: '#361431',
            800: '#2A0F26',
            900: '#1F0B1C',
            950: '#130612'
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
                    color: '#EADDE7',
                    inverseColor: '#1A0A18',
                    hoverColor: '#FFFFFF',
                    activeColor: '#D1A4CB'
                },
                highlight: {
                    background: 'rgba(198, 161, 91, 0.16)',
                    focusBackground: 'rgba(198, 161, 91, 0.24)',
                    color: '#D4B473',
                    focusColor: '#E2C78E'
                }
            }
        }
    }
});
