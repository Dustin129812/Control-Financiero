import type { Routes } from '@angular/router';

import { authGuard } from './features/auth/guards/auth.guard';

export const routes: Routes = [
  {
    path: 'login',
    loadComponent: () => import('./features/auth/pages/login/login.page').then((m) => m.LoginPage),
  },
  {
    path: 'app',
    canActivate: [authGuard],
    loadComponent: () => import('./layout/main-layout/main-layout.page').then((m) => m.MainLayoutPage),
    children: [
      {
        path: 'home',
        loadComponent: () => import('./home/home.page').then((m) => m.HomePage),
      },
      {
        path: 'transacciones',
        loadComponent: () => import('./features/transacciones/transacciones.page').then((m) => m.TransaccionesPage),
      },
      {
        path: 'flujos',
        loadComponent: () => import('./features/flujo-fijo/flujos.page').then((m) => m.FlujosPage),
      },
      {
        path: 'categorias',
        loadComponent: () => import('./features/categorias/categorias.page').then((m) => m.CategoriasPage),
      },
      {
        path: 'ajustes',
        loadComponent: () => import('./features/ajustes/ajustes.page').then((m) => m.AjustesPage),
      },
      {
        path: 'vencimientos',
        loadComponent: () => import('./features/vencimientos/vencimientos.page').then((m) => m.VencimientosPage),
      },
      {
        path: 'mas',
        loadComponent: () => import('./features/mas/mas.page').then((m) => m.MasPage),
      },
      {
        path: '',
        redirectTo: 'home',
        pathMatch: 'full',
      },
    ],
  },
  {
    path: '',
    redirectTo: 'login',
    pathMatch: 'full',
  },
];
