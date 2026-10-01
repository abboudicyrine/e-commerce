import { Routes } from '@angular/router';
import { MainLayoutComponent } from './app/layout/components/main-layout/main-layout.component';

export const appRoutes: Routes = [
    {
        path: '',
        component: MainLayoutComponent,
        children: [
            {
                path: '',
                loadComponent: () =>
                    import('./app/features/home/home.component').then((m) => m.HomeComponent)
            },
            {
                path: 'shop',
                loadComponent: () =>
                    import('./app/features/shop/shop.component').then((m) => m.ShopComponent)
            },
            {
                path: 'products/:slug',
                loadComponent: () =>
                    import('./app/features/product/product-detail.component').then((m) => m.ProductDetailComponent)
            },
            {
                path: 'product/:slug',
                redirectTo: 'products/:slug'
            },
            {
                path: 'cart',
                loadComponent: () =>
                    import('./app/features/cart/cart.component').then((m) => m.CartComponent)
            },
            {
                path: 'checkout',
                loadComponent: () =>
                    import('./app/features/checkout/checkout.component').then((m) => m.CheckoutComponent)
            },
            {
                path: 'order-tracking',
                loadComponent: () =>
                    import('./app/features/order-tracking/order-tracking.component').then((m) => m.OrderTrackingComponent)
            },
            {
                path: 'contact',
                loadComponent: () =>
                    import('./app/features/contact/contact.component').then((m) => m.ContactComponent)
            }
        ]
    },
    {
        path: '**',
        redirectTo: ''
    }
];
