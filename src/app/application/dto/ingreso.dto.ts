import { Ingreso } from '../../domain/periodo/ingreso';
import { FechaLocal } from '../../domain/shared/fecha-local';

/** Un ingreso, tal como lo muestra la lista de Movimientos (P06). */
export interface IngresoDto {
  readonly id: string;
  readonly fecha: FechaLocal;
  readonly concepto: string;
  /** Monto en centavos. */
  readonly monto: number;
}

/** Arma el DTO de un ingreso del dominio. */
export const aIngresoDto = (i: Ingreso): IngresoDto => ({
  id: i.id,
  fecha: i.fecha,
  concepto: i.concepto.texto,
  monto: i.monto.centavos,
});
