import { Reloj } from '../app/application/ports/reloj';
import { RelojSistema } from '../app/infrastructure/system/reloj-sistema';

/**
 * Entorno de producción: la única fuente de "hoy" es la fecha del teléfono (ADR-13).
 * En los builds de desarrollo, `angular.json` reemplaza este archivo por `entorno.development.ts`.
 */
export const crearReloj = (): Reloj => new RelojSistema();
