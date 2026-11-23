import { FijoEnFecha } from '../calculo/formulas/fijos';
import { Concepto } from '../catalogo/concepto';
import { FechaLocal } from '../shared/fecha-local';
import { Monto } from '../shared/monto';
import { ReglaNegocioError } from '../shared/regla-negocio.error';
import { EstadoFijo } from './estado-fijo';

export interface DatosGastoFijo {
  id: string;
  concepto: Concepto;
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
    readonly estimado: Monto,
    readonly fechaAlta: FechaLocal,
    private _estado: EstadoFijo,
  ) {}

  static crear(datos: Omit<DatosGastoFijo, 'estado'>): GastoFijo {
    return GastoFijo.reconstituir({ ...datos, estado: { tipo: 'pendiente' } });
  }

  static reconstituir(datos: DatosGastoFijo): GastoFijo {
    if (datos.estimado.esNegativo()) {
      throw new ReglaNegocioError('RN-11', 'Ingresá un monto estimado válido (puede ser cero).');
    }
    return new GastoFijo(datos.id, datos.concepto, datos.estimado, datos.fechaAlta, datos.estado);
  }

  get estado(): EstadoFijo {
    return this._estado;
  }

  /** RN-10: registra el pago. Sin monto real, se toma el estimado. */
  pagar(fecha: FechaLocal, real: Monto = this.estimado): void {
    if (this._estado.tipo !== 'pendiente') {
      throw new ReglaNegocioError('RN-09', 'Solo se puede pagar un gasto fijo pendiente.');
    }
    if (!real.esPositivo()) {
      throw new ReglaNegocioError('RN-11', 'El monto real tiene que ser mayor a cero.');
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
