import { HttpContextToken } from '@angular/common/http';

/**
 * When true, disables the global loader overlay and top progress bar for the request.
 */
export const SKIP_LOADER = new HttpContextToken<boolean>(() => false);

/**
 * When true, suppresses automated error toast notification display in errorInterceptor.
 */
export const NO_TOAST = new HttpContextToken<boolean>(() => false);

/**
 * When true, suppresses automatic navigation/redirection on HTTP errors.
 */
export const NO_REDIRECT = new HttpContextToken<boolean>(() => false);
