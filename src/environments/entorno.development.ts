import { Reloj } from '../app/application/ports/reloj';
import {
  AlmacenDeSesion,
  crearRelojDeDesarrollo,
} from '../app/infrastructure/system/reloj.provider';

const sesion = (): AlmacenDeSesion | null => {
  try {
    return window.sessionStorage;
  } catch {
    return null;
  }
};

/**
 * Entorno de desarrollo y de los e2e: acepta la fecha simulada `?hoy=AAAA-MM-DD` (DT-7, ADR-13).
 * No existe en el build de producción.
 */
export const crearReloj = (): Reloj => {
  const reloj = crearRelojDeDesarrollo(window.location.search, sesion());
  console.info(
    `Month Planner (desarrollo): hoy es ${reloj.hoy().iso}. Usá ?hoy=AAAA-MM-DD para simular otra fecha y ?hoy= para volver a la real.`,
  );
  return reloj;
};
