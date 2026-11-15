import { Routes } from '@angular/router';
import { TabsPage } from './presentation/shell/tabs.page';

export const routes: Routes = [
  {
    path: '',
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
