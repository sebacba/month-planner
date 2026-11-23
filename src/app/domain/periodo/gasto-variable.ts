import { Concepto } from '../catalogo/concepto';
import { FechaLocal } from '../shared/fecha-local';
import { Monto } from '../shared/monto';
import { ReglaNegocioError } from '../shared/regla-negocio.error';
import { MENSAJE_MONTO_MAYOR_A_CERO } from './ingreso';

export interface DatosGastoVariable {
  id: string;
  fecha: FechaLocal;
  concepto: Concepto | null;
  monto: Monto;
  /** Momento de la carga (`Reloj.ahora()`), para desempatar (RN-16). */
  creadoEn: number;
}

/**
 * Gasto del día a día (F05). En la iteración 1 existe solo en el dominio, para el cálculo.
 * La categoría (RN-32, RN-33) llega en la iteración 2.
 */
export class GastoVariable {
  private constructor(
    readonly id: string,
    readonly fecha: FechaLocal,
    readonly concepto: Concepto | null,
    readonly monto: Monto,
    readonly creadoEn: number,
  ) {}

  static crear(datos: DatosGastoVariable): GastoVariable {
    if (!datos.monto.esPositivo()) {
      throw new ReglaNegocioError('RN-15', MENSAJE_MONTO_MAYOR_A_CERO);
    }
    return new GastoVariable(datos.id, datos.fecha, datos.concepto, datos.monto, datos.creadoEn);
  }
}
