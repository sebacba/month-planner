import { FechaLocal } from '../../shared/fecha-local';
import { suma } from './comunes';

/** Términos de un gasto fijo para las fórmulas, en centavos. Solo `pagado` tiene real y fecha de pago. */
export type FijoEnFecha = { estimado: number; fechaAlta: FechaLocal } & (
  | { tipo: 'pendiente' }
  | { tipo: 'pagado'; real: number; fechaPago: FechaLocal }
  | { tipo: 'omitido' }
);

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
};
