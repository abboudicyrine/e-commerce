import { Routes } from '@angular/router';
import { AppLayoutComponent } from './app/layout/components/app-layout/app-layout.component';

export const appRoutes: Routes = [
    {
        path: '',
        component: AppLayoutComponent,
        children: [
            { path: '', redirectTo: 'dashboard', pathMatch: 'full' },
            {
                path: 'dashboard',
                loadComponent: () =>
                    import('./app/features/dashboard/dashboard.component').then((m) => m.DashboardComponent)
            },
            {
                path: 'categories',
                loadComponent: () =>
                    import('./app/features/categories/categories.component').then((m) => m.CategoriesComponent)
            },
            {
                path: 'products',
                loadComponent: () =>
                    import('./app/features/products/products.component').then((m) => m.ProductsComponent)
            },
            {
                path: 'orders',
                loadComponent: () =>
                    import('./app/features/orders/orders.component').then((m) => m.OrdersComponent)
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
