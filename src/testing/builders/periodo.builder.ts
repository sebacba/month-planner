import { DecisionSaldo } from '../../app/domain/calculo/formulas';
import { Categoria } from '../../app/domain/catalogo/categoria';
import { Concepto } from '../../app/domain/catalogo/concepto';
import { GastoFijo } from '../../app/domain/periodo/gasto-fijo';
import { GastoVariable } from '../../app/domain/periodo/gasto-variable';
import { Ingreso } from '../../app/domain/periodo/ingreso';
import { EstadoPeriodo, Periodo } from '../../app/domain/periodo/periodo';
import { fecha, pesos } from '../fechas';
import { FijoBuilder, unFijo } from './fijo.builder';

interface DatosCierreBuilder {
  resultado?: number;
  decision?: DecisionSaldo;
  orden?: number;
}

/**
 * Builder de períodos (arquitectura §9.4):
 * `unPeriodo().desde('2026-11-01').hasta('2026-11-30').conIngreso('2026-11-01', 300_000).build()`.
 * Montos en pesos y fechas en ISO. Los IDs de los movimientos son predecibles (`ingreso-1`, `gasto-1`…).
 */
export class PeriodoBuilder {
  private _id = 'periodo-1';
  private _inicio = '2026-11-01';
  private _finEstimado = '2026-11-30';
  private _arrastre = 0;
  private _estado: EstadoPeriodo = { tipo: 'abierto' };
  private readonly ingresos: Ingreso[] = [];
  private readonly fijos: GastoFijo[] = [];
  private readonly gastos: GastoVariable[] = [];

  id(id: string): this {
    this._id = id;
    return this;
  }

  desde(iso: string): this {
    this._inicio = iso;
    return this;
  }

  hasta(iso: string): this {
    this._finEstimado = iso;
    return this;
  }

  conArrastre(valor: number): this {
    this._arrastre = valor;
    return this;
  }

  /** Resultado en pesos (puede ser negativo). `orden`: 1 es el primero que se cerró (N9). */
  cerradoEl(iso: string, cierre: DatosCierreBuilder = {}): this {
    const { resultado = 0, decision = 'descartar', orden = 1 } = cierre;
    this._estado = {
      tipo: 'cerrado',
      fechaCierre: fecha(iso),
      resultado: pesos(resultado),
      decision,
      orden,
    };
    return this;
  }

  conIngreso(iso: string, valor: number, concepto = 'Sueldo'): this {
    this.ingresos.push(
      Ingreso.crear({
        id: `ingreso-${this.ingresos.length + 1}`,
        fecha: fecha(iso),
        concepto: Concepto.crear(concepto),
        monto: pesos(valor),
      }),
    );
    return this;
  }

  conGasto(
    iso: string,
    valor: number,
    concepto: string | null = null,
    categoria: Categoria = 'Otros',
  ): this {
    const numero = this.gastos.length + 1;
    this.gastos.push(
      GastoVariable.crear({
        id: `gasto-${numero}`,
        fecha: fecha(iso),
        concepto: concepto === null ? null : Concepto.crear(concepto),
        categoria,
        monto: pesos(valor),
        creadoEn: numero,
      }),
    );
    return this;
  }

  conFijo(configurar: (f: FijoBuilder) => FijoBuilder = (f) => f): this {
    const base = unFijo()
      .id(`fijo-${this.fijos.length + 1}`)
      .desde(this._inicio);
    this.fijos.push(configurar(base).build());
    return this;
  }

  build(): Periodo {
    return Periodo.reconstituir({
      id: this._id,
      inicio: fecha(this._inicio),
      finEstimado: fecha(this._finEstimado),
      arrastre: pesos(this._arrastre),
      estado: this._estado,
      ingresos: this.ingresos,
      fijos: this.fijos,
      gastos: this.gastos,
    });
  }
}

export const unPeriodo = (): PeriodoBuilder => new PeriodoBuilder();

/**
 * Ejemplo de la sección 7 del documento de visión: del 01/11 al 30/11, sueldo $ 300.000, Alquiler $ 140.000,
 * Luz $ 10.000 pagada a $ 8.000 el 03/11, y gastos de $ 4.000 (01/11) y $ 7.000 (02/11, parametrizable).
 */
export const unPeriodoComoElDeLaVision = (gastoDel02 = 7_000): PeriodoBuilder =>
  unPeriodo()
    .desde('2026-11-01')
    .hasta('2026-11-30')
    .conIngreso('2026-11-01', 300_000)
    .conFijo((f) => f.concepto('Alquiler').estimado(140_000))
    .conFijo((f) => f.concepto('Luz').estimado(10_000).pagado(8_000, '2026-11-03'))
    .conGasto('2026-11-01', 4_000)
    .conGasto('2026-11-02', gastoDel02);
