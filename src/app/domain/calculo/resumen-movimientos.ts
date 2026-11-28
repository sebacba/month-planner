import { GastoVariable } from '../periodo/gasto-variable';
import { Ingreso } from '../periodo/ingreso';
import { Periodo } from '../periodo/periodo';
import { FechaLocal } from '../shared/fecha-local';
import { Formulas } from './formulas';

/** Gastos de un día, con su total en centavos. */
export interface DiaDeGastos {
  readonly fecha: FechaLocal;
  readonly total: number;
  /** Del último cargado al primero. */
  readonly gastos: readonly GastoVariable[];
}

/** Lo que muestra la pantalla Movimientos (P06), con los totales en centavos. */
export interface Resumen {
  readonly gastos: { readonly total: number; readonly dias: readonly DiaDeGastos[] };
  readonly ingresos: { readonly total: number; readonly lista: readonly Ingreso[] };
}

const total = (movimientos: readonly { monto: { centavos: number } }[]): number =>
  Formulas.suma(movimientos.map((m) => m.monto.centavos));

/** Del más reciente al más antiguo; en la misma fecha, el último cargado primero. */
const masRecientesPrimero = <T extends { fecha: FechaLocal }>(movimientos: readonly T[]): T[] =>
  [...movimientos].reverse().sort((a, b) => a.fecha.diasHasta(b.fecha));

/**
 * Servicio de dominio de la pantalla Movimientos (P06): ordena y agrupa los movimientos
 * y obtiene los totales con `Formulas`. No hace cuentas propias.
 */
export const ResumenMovimientos = {
  resumir(p: Periodo): Resumen {
    const gastos = masRecientesPrimero(p.gastos);
    const fechas = [...new Map(gastos.map((g) => [g.fecha.iso, g.fecha])).values()];
    return {
      gastos: {
        total: total(gastos),
        dias: fechas.map((fecha) => {
          const delDia = gastos.filter((g) => g.fecha.equivaleA(fecha));
          return { fecha, total: total(delDia), gastos: delDia };
        }),
      },
      ingresos: { total: total(p.ingresos), lista: masRecientesPrimero(p.ingresos) },
    };
  },
};
