import { inject } from '@angular/core';
import { CanMatchFn, Router } from '@angular/router';
import { EstadoApp } from '../../application/queries/estado-app.query';
import { PeriodoStore } from '../state/periodo.store';

/** La pantalla de entrada de cada estado de la app (RN-43, RN-44). */
const RUTA: Readonly<Record<EstadoApp['tipo'], string>> = {
  'sin-periodos': '/inicio',
  abierto: '/hoy',
  'post-cierre': '/cierre',
};

/** Deja entrar solo en ese estado; en los demás, lleva a la pantalla que corresponde. */
const soloSi =
  (tipo: EstadoApp['tipo']): CanMatchFn =>
  async () => {
    const router = inject(Router);
    const estado = await inject(PeriodoStore).cargarEstado();
    return estado.tipo === tipo ? true : router.parseUrl(RUTA[estado.tipo]);
  };

/** P01 solo se muestra mientras no hay ningún período. */
export const sinPeriodos = soloSi('sin-periodos');

/** Las pestañas solo existen con un período abierto (RN-43). */
export const conPeriodoAbierto = soloSi('abierto');

/** P14 solo se muestra después de cerrar un período, hasta elegir cómo seguir (RN-44). */
export const recienCerrado = soloSi('post-cierre');
