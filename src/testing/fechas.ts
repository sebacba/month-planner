import { FechaLocal } from '../app/domain/shared/fecha-local';
import { Monto } from '../app/domain/shared/monto';

/** Atajos para los tests: `fecha('2026-11-01')` y `pesos(5_000)`. */
export const fecha = (iso: string): FechaLocal => FechaLocal.de(iso);
export const pesos = (valor: number): Monto => Monto.de(valor);
