import { Concepto } from '../catalogo/concepto';
import { FechaLocal } from '../shared/fecha-local';
import { Monto } from '../shared/monto';
import { ReglaNegocioError } from '../shared/regla-negocio.error';

export interface DatosIngreso {
  id: string;
  fecha: FechaLocal;
  concepto: Concepto;
  monto: Monto;
}

export const MENSAJE_MONTO_MAYOR_A_CERO = 'Ingresá un monto mayor a cero.';

/** Dinero que entra en el período (F04). Suma al disponible desde su fecha (RN-14). */
export class Ingreso {
  private constructor(
    readonly id: string,
    readonly fecha: FechaLocal,
    readonly concepto: Concepto,
    readonly monto: Monto,
  ) {}

  static crear(datos: DatosIngreso): Ingreso {
    Ingreso.verificarMonto(datos.monto);
    return new Ingreso(datos.id, datos.fecha, datos.concepto, datos.monto);
  }

  /** RN-14: el monto de un ingreso es mayor a cero. */
  static verificarMonto(monto: Monto): void {
    if (!monto.esPositivo()) {
      throw new ReglaNegocioError('RN-14', MENSAJE_MONTO_MAYOR_A_CERO);
    }
  }
}
