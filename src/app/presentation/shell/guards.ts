import { inject } from '@angular/core';
import { CanMatchFn, Router } from '@angular/router';
import { PeriodoStore } from '../state/periodo.store';

/** Las pestañas solo existen con un período abierto (RN-43). Sin período, la app queda en P01. */
export const conPeriodoAbierto: CanMatchFn = async () => {
  const router = inject(Router);
  const estado = await inject(PeriodoStore).cargarEstado();
  return estado.tipo === 'abierto' ? true : router.parseUrl('/inicio');
};

/** P01 solo se muestra mientras no hay un período abierto. */
export const sinPeriodoAbierto: CanMatchFn = async () => {
  const router = inject(Router);
  const estado = await inject(PeriodoStore).cargarEstado();
  return estado.tipo === 'abierto' ? router.parseUrl('/hoy') : true;
};
