import { FechaLocal } from '../../shared/fecha-local';
import { suma } from './comunes';

/** Términos de un gasto fijo para las fórmulas, en centavos. Solo `pagado` tiene real y fecha de pago. */
export type FijoEnFecha = { estimado: number; fechaAlta: FechaLocal } & (
  | { tipo: 'pendiente' }
  | { tipo: 'pagado'; real: number; fechaPago: FechaLocal }
  | { tipo: 'omitido' }
);

/** F03, P07: fila Total de la tabla de fijos, en centavos. */
export interface TotalesFijos {
  /** Suma de los estimados de los fijos no omitidos. */
  readonly estimado: number;
  /** Suma de los reales cargados (fijos pagados). */
  readonly real: number;
}

/**
 * P08: diferencia entre el estimado y el real de un pago, en centavos y en valor absoluto.
 * `menos`: se pagó menos de lo estimado; `mas`: se pagó más; `igual`: no hay diferencia.
 */
export interface DiferenciaPago {
  readonly tipo: 'menos' | 'mas' | 'igual';
  readonly monto: number;
}

export const FormulasFijos = {
  /** RN-12: monto comprometido de un fijo en la fecha D. */
  comprometidoFijo(f: FijoEnFecha, d: FechaLocal): number {
    if (f.fechaAlta.esPosteriorA(d)) return 0;
    switch (f.tipo) {
      case 'omitido':
        return 0;
      case 'pagado':
        return f.fechaPago.esPosteriorA(d) ? f.estimado : f.real;
      case 'pendiente':
        return f.estimado;
    }
  },

  /** RN-13: fijos comprometidos en la fecha D. */
  fijosComprometidos: (fijos: readonly FijoEnFecha[], d: FechaLocal): number =>
    suma(fijos.map((f) => FormulasFijos.comprometidoFijo(f, d))),

  /** F03, P07: estimados de los no omitidos y reales cargados. */
  totalesFijos(fijos: readonly FijoEnFecha[]): TotalesFijos {
    return {
      estimado: suma(fijos.map((f) => (f.tipo === 'omitido' ? 0 : f.estimado))),
      real: suma(fijos.map((f) => (f.tipo === 'pagado' ? f.real : 0))),
    };
  },

  /** P08: cuánto menos o más que el estimado se pagó (centavos). */
  diferenciaPago(estimado: number, real: number): DiferenciaPago {
    if (real === estimado) return { tipo: 'igual', monto: 0 };
    return real < estimado
      ? { tipo: 'menos', monto: estimado - real }
      : { tipo: 'mas', monto: real - estimado };
  },
};
