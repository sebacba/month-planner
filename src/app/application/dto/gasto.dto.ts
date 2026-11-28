import { GastoVariable } from '../../domain/periodo/gasto-variable';
import { Categoria } from '../../domain/catalogo/categoria';
import { FechaLocal } from '../../domain/shared/fecha-local';

/** Un gasto variable, tal como lo muestran las listas (P02, P06). */
export interface GastoDto {
  readonly id: string;
  readonly fecha: FechaLocal;
  /** RN-29: sin concepto, la UI muestra la categoría. */
  readonly concepto: string | null;
  readonly categoria: Categoria;
  /** Monto en centavos. */
  readonly monto: number;
}

/** Arma el DTO de un gasto del dominio. */
export const aGastoDto = (g: GastoVariable): GastoDto => ({
  id: g.id,
  fecha: g.fecha,
  concepto: g.concepto?.texto ?? null,
  categoria: g.categoria,
  monto: g.monto.centavos,
});
