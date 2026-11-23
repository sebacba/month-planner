import { Routes } from '@angular/router';
import { conPeriodoAbierto, sinPeriodoAbierto } from './presentation/shell/guards';
import { TabsPage } from './presentation/shell/tabs.page';

export const routes: Routes = [
  {
    // P01: primer uso, sin pestañas (RN-43).
    path: 'inicio',
    canMatch: [sinPeriodoAbierto],
    loadComponent: () =>
      import('./presentation/features/inicio/inicio.page').then((m) => m.InicioPage),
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
