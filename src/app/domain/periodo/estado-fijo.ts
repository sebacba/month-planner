import { FechaLocal } from '../shared/fecha-local';
import { Monto } from '../shared/monto';

/** Estado de un gasto fijo (RN-09, ADR-12): solo `pagado` tiene monto real y fecha de pago. */
export type EstadoFijo =
  | { readonly tipo: 'pendiente' }
  | { readonly tipo: 'pagado'; readonly real: Monto; readonly fechaPago: FechaLocal }
  | { readonly tipo: 'omitido' };
