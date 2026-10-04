import { Routes } from '@angular/router';
import { AppLayoutComponent } from './app/layout/components/app-layout/app-layout.component';
import { authGuard } from './app/core/guards/auth.guard';

export const appRoutes: Routes = [
    {
        path: '',
        component: AppLayoutComponent,
        canActivate: [authGuard],
        children: [
            { path: '', redirectTo: 'dashboard', pathMatch: 'full' },
            {
                path: 'dashboard',
                loadComponent: () =>
                    import('./app/features/dashboard/dashboard.component').then((m) => m.DashboardComponent)
            },
            {
                path: 'categories',
                loadChildren: () =>
                    import('./app/features/categories/categories.routes').then((m) => m.CATEGORY_ROUTES)
            },
            {
                path: 'products',
                loadChildren: () =>
                    import('./app/features/products/products.routes').then((m) => m.PRODUCT_ROUTES)
            },
            {
                path: 'stock',
                loadChildren: () =>
                    import('./app/features/stock/stock.routes').then((m) => m.STOCK_ROUTES)
            },
            {
                path: 'orders',
                loadChildren: () =>
                    import('./app/features/orders/orders.routes').then((m) => m.ORDER_ROUTES)
            },
            {
                path: 'sales',
                loadChildren: () =>
                    import('./app/features/sales/sales.routes').then((m) => m.SALES_ROUTES)
            },
            {
                path: 'notifications',
                loadChildren: () =>
                    import('./app/features/notifications/notifications.routes').then((m) => m.NOTIFICATION_ROUTES)
            },
            {
                path: 'admins',
                loadComponent: () =>
                    import('./app/features/admins/admins.component').then((m) => m.AdminsComponent)
            },
            {
                path: 'contact',
                loadComponent: () =>
                    import('./app/features/contact/contact.component').then((m) => m.ContactComponent)
            }
        ]
    },
    {
        path: 'login',
        loadComponent: () =>
            import('./app/features/auth/login/login.component').then((m) => m.LoginComponent)
    },
    {
        path: '**',
        redirectTo: 'dashboard'
    }
];
