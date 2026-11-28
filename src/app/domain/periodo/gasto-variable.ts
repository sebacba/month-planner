import { aCategoria, Categoria } from '../catalogo/categoria';
import { Concepto } from '../catalogo/concepto';
import { FechaLocal } from '../shared/fecha-local';
import { Monto } from '../shared/monto';
import { ReglaNegocioError } from '../shared/regla-negocio.error';
import { MENSAJE_MONTO_MAYOR_A_CERO } from './ingreso';

export interface DatosGastoVariable {
  id: string;
  fecha: FechaLocal;
  /** Opcional (RN-29). */
  concepto: Concepto | null;
  /** Obligatoria y de la lista cerrada (RN-32, RN-33). */
  categoria: Categoria;
  monto: Monto;
  /** Momento de la carga (`Reloj.ahora()`), para desempatar (RN-16). */
  creadoEn: number;
}

/** Gasto del día a día (F05). Resta del disponible en su fecha (RN-15). */
export class GastoVariable {
  private constructor(
    readonly id: string,
    readonly fecha: FechaLocal,
    readonly concepto: Concepto | null,
    readonly categoria: Categoria,
    readonly monto: Monto,
    readonly creadoEn: number,
  ) {}

  static crear(datos: DatosGastoVariable): GastoVariable {
    GastoVariable.verificarMonto(datos.monto);
    return new GastoVariable(
      datos.id,
      datos.fecha,
      datos.concepto,
      aCategoria(datos.categoria),
      datos.monto,
      datos.creadoEn,
    );
  }

  /** RN-15: el monto de un gasto es mayor a cero. */
  static verificarMonto(monto: Monto): void {
    if (!monto.esPositivo()) {
      throw new ReglaNegocioError('RN-15', MENSAJE_MONTO_MAYOR_A_CERO);
    }
  }
}
