import { FijoEnFecha } from '../calculo/formulas/fijos';
import { Categoria } from '../catalogo/categoria';
import { Concepto } from '../catalogo/concepto';
import { FechaLocal } from '../shared/fecha-local';
import { Monto } from '../shared/monto';
import { ReglaNegocioError } from '../shared/regla-negocio.error';
import { EstadoFijo } from './estado-fijo';

/** RN-11: mensaje del monto real. P08 lo usa para ubicarlo, porque el estimado comparte la regla. */
export const MENSAJE_REAL_MAYOR_A_CERO = 'El monto real tiene que ser mayor a cero.';

export interface DatosGastoFijo {
  id: string;
  concepto: Concepto;
  /** RN-33: exactamente una categoría de la lista cerrada. */
  categoria: Categoria;
  estimado: Monto;
  fechaAlta: FechaLocal;
  estado: EstadoFijo;
}

/**
 * Gasto fijo del período (F03). Máquina de estados pendiente ↔ pagado / pendiente ↔ omitido (RN-09).
 * No calcula: su monto comprometido lo resuelve `Formulas.comprometidoFijo` con `comoTerminos()`.
 */
export class GastoFijo {
  private constructor(
    readonly id: string,
    readonly concepto: Concepto,
    readonly categoria: Categoria,
    private _estimado: Monto,
    readonly fechaAlta: FechaLocal,
    private _estado: EstadoFijo,
  ) {}

  static crear(datos: Omit<DatosGastoFijo, 'estado'>): GastoFijo {
    return GastoFijo.reconstituir({ ...datos, estado: { tipo: 'pendiente' } });
  }

  static reconstituir(datos: DatosGastoFijo): GastoFijo {
    GastoFijo.verificarEstimado(datos.estimado);
    return new GastoFijo(
      datos.id,
      datos.concepto,
      datos.categoria,
      datos.estimado,
      datos.fechaAlta,
      datos.estado,
    );
  }

  /** RN-11: el estimado de un fijo (y el de un elemento de la plantilla) es ≥ 0. */
  static verificarEstimado(estimado: Monto): void {
    if (estimado.esNegativo()) {
      throw new ReglaNegocioError('RN-11', 'Ingresá un monto estimado válido (puede ser cero).');
    }
  }

  get estimado(): Monto {
    return this._estimado;
  }

  get estado(): EstadoFijo {
    return this._estado;
  }

  /** RN-11: P08 permite corregir el monto estimado (≥ 0) en cualquier estado. */
  cambiarEstimado(estimado: Monto): void {
    GastoFijo.verificarEstimado(estimado);
    this._estimado = estimado;
  }

  /** RN-10: registra el pago. Sin monto real, se toma el estimado. */
  pagar(fecha: FechaLocal, real: Monto = this.estimado): void {
    if (this._estado.tipo !== 'pendiente') {
      throw new ReglaNegocioError('RN-09', 'Solo se puede pagar un gasto fijo pendiente.');
    }
    if (!real.esPositivo()) {
      throw new ReglaNegocioError('RN-11', MENSAJE_REAL_MAYOR_A_CERO);
    }
    this._estado = { tipo: 'pagado', real, fechaPago: fecha };
  }

  omitir(): void {
    if (this._estado.tipo !== 'pendiente') {
      throw new ReglaNegocioError('RN-09', 'Solo se puede omitir un gasto fijo pendiente.');
    }
    this._estado = { tipo: 'omitido' };
  }

  /** Vuelve a pendiente un fijo pagado u omitido; el real y la fecha de pago desaparecen. */
  revertir(): void {
    if (this._estado.tipo === 'pendiente') {
      throw new ReglaNegocioError('RN-09', 'El gasto fijo ya está pendiente.');
    }
    this._estado = { tipo: 'pendiente' };
  }

  comoTerminos(): FijoEnFecha {
    const base = { estimado: this.estimado.centavos, fechaAlta: this.fechaAlta };
    return this._estado.tipo === 'pagado'
      ? {
          ...base,
          tipo: 'pagado',
          real: this._estado.real.centavos,
          fechaPago: this._estado.fechaPago,
        }
      : { ...base, tipo: this._estado.tipo };
  }
}
