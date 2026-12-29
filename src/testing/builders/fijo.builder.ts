import { Categoria } from '../../app/domain/catalogo/categoria';
import { Concepto } from '../../app/domain/catalogo/concepto';
import { EstadoFijo } from '../../app/domain/periodo/estado-fijo';
import { GastoFijo } from '../../app/domain/periodo/gasto-fijo';
import { fecha, pesos } from '../fechas';

/**
 * Builder de gastos fijos (arquitectura §9.4).
 * Montos en pesos y fechas en ISO. Por defecto: "Fijo" de $ 10.000, de "Hogar", pendiente, con alta el 01/11/2026.
 */
export class FijoBuilder {
  private _id = 'fijo-1';
  private _concepto = 'Fijo';
  private _categoria: Categoria = 'Hogar';
  private _estimado = 10_000;
  private _fechaAlta = '2026-11-01';
  private _estado: EstadoFijo = { tipo: 'pendiente' };

  id(id: string): this {
    this._id = id;
    return this;
  }

  concepto(texto: string): this {
    this._concepto = texto;
    return this;
  }

  categoria(categoria: Categoria): this {
    this._categoria = categoria;
    return this;
  }

  estimado(valor: number): this {
    this._estimado = valor;
    return this;
  }

  desde(iso: string): this {
    this._fechaAlta = iso;
    return this;
  }

  pagado(real: number, fechaPago: string): this {
    this._estado = { tipo: 'pagado', real: pesos(real), fechaPago: fecha(fechaPago) };
    return this;
  }

  omitido(): this {
    this._estado = { tipo: 'omitido' };
    return this;
  }

  build(): GastoFijo {
    return GastoFijo.reconstituir({
      id: this._id,
      concepto: Concepto.crear(this._concepto),
      categoria: this._categoria,
      estimado: pesos(this._estimado),
      fechaAlta: fecha(this._fechaAlta),
      estado: this._estado,
    });
  }
}

export const unFijo = (): FijoBuilder => new FijoBuilder();
