import { Routes } from '@angular/router';
import { conPeriodoAbierto, recienCerrado, sinPeriodos } from './presentation/shell/guards';
import { TabsPage } from './presentation/shell/tabs.page';

export const routes: Routes = [
  {
    // P01: primer uso, sin pestañas (RN-43).
    path: 'inicio',
    canMatch: [sinPeriodos],
    loadComponent: () =>
      import('./presentation/features/inicio/inicio.page').then((m) => m.InicioPage),
  },
  {
    // P14: después de cerrar, sin pestañas hasta elegir cómo seguir (RN-44).
    path: 'cierre',
    canMatch: [recienCerrado],
    loadComponent: () =>
      import('./presentation/features/cierre/post-cierre.page').then((m) => m.PostCierrePage),
  },
  {
    path: '',
    canMatch: [conPeriodoAbierto],
    component: TabsPage,
    children: [
      {
        path: 'hoy',
        loadComponent: () => import('./presentation/features/hoy/hoy.page').then((m) => m.HoyPage),
      },
      {
        path: 'movimientos',
        loadComponent: () =>
          import('./presentation/features/movimientos/movimientos.page').then(
            (m) => m.MovimientosPage,
          ),
      },
      {
        path: 'fijos',
        loadComponent: () =>
          import('./presentation/features/fijos/fijos.page').then((m) => m.FijosPage),
      },
      {
        path: 'historial',
        loadComponent: () =>
          import('./presentation/features/historial/historial.page').then((m) => m.HistorialPage),
      },
      { path: '', redirectTo: 'hoy', pathMatch: 'full' },
    ],
  },
  { path: '**', redirectTo: '' },
];
