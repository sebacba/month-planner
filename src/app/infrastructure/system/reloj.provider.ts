import { Reloj } from '../../application/ports/reloj';
import { FechaLocal } from '../../domain/shared/fecha-local';
import { RelojFijo } from './reloj-fijo';
import { RelojSistema } from './reloj-sistema';

/**
 * Clave de la fecha simulada en `sessionStorage`. Sirve además de marca: el build de producción
 * no la contiene, y `scripts/verificar-build-produccion.mjs` lo verifica (ADR-13).
 */
export const CLAVE_FECHA_SIMULADA = 'month-planner:reloj-simulado';

export interface AlmacenDeSesion {
  getItem(clave: string): string | null;
  setItem(clave: string, valor: string): void;
  removeItem(clave: string): void;
}

const esFechaValida = (iso: string): boolean => {
  try {
    FechaLocal.de(iso);
    return true;
  } catch {
    return false;
  }
};

/**
 * Reloj de los builds de desarrollo y de test (DT-7, ADR-13).
 * - `?hoy=AAAA-MM-DD` fija la fecha de hoy y la recuerda en la pestaña (sobrevive a la navegación y a recargar).
 * - `?hoy=` vacío vuelve a la fecha real.
 * - Sin el parámetro, se usa la última fecha simulada de la pestaña o, si no hay, la fecha real.
 */
export const crearRelojDeDesarrollo = (
  busqueda: string,
  almacen: AlmacenDeSesion | null,
): Reloj => {
  const parametros = new URLSearchParams(busqueda);
  if (parametros.has('hoy')) {
    const pedida = parametros.get('hoy') ?? '';
    if (esFechaValida(pedida)) {
      almacen?.setItem(CLAVE_FECHA_SIMULADA, pedida);
    } else {
      almacen?.removeItem(CLAVE_FECHA_SIMULADA);
    }
  }
  const simulada = almacen?.getItem(CLAVE_FECHA_SIMULADA) ?? parametros.get('hoy');
  if (simulada !== null && esFechaValida(simulada)) {
    return new RelojFijo(simulada, () => Date.now());
  }
  return new RelojSistema();
};
