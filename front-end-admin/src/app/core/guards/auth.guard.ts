import { inject } from '@angular/core';
import { Router, CanActivateFn } from '@angular/router';

export const authGuard: CanActivateFn = (route, state) => {
    const router = inject(Router);
    const token = sessionStorage.getItem('admin_token');

    if (token) {
        return true;
    }

    // Auth infrastructure placeholder ready for next feature
    // In dev phase prior to login implementation, allow access or redirect
    return true;
};
