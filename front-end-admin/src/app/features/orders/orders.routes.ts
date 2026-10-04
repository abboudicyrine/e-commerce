import { Routes } from '@angular/router';
import { OrderListComponent } from './pages/order-list/order-list.component';

export const ORDER_ROUTES: Routes = [
    {
        path: '',
        component: OrderListComponent
    },
    {
        path: ':id/document',
        loadComponent: () =>
            import('./pages/order-document/order-document.component').then((m) => m.OrderDocumentComponent)
    },
    {
        path: ':id/print',
        loadComponent: () =>
            import('./pages/order-document/order-document.component').then((m) => m.OrderDocumentComponent)
    }
];
