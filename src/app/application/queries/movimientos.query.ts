import { ResumenMovimientos } from '../../domain/calculo/resumen-movimientos';
import { aGastoDto } from '../dto/gasto.dto';
import { aIngresoDto } from '../dto/ingreso.dto';
import { MovimientosDto } from '../dto/movimientos.dto';
import { PeriodoRepository } from '../ports/periodo.repository';
import { Reloj } from '../ports/reloj';

/**
 * Movimientos (P06): gastos agrupados por día e ingresos del período abierto, con sus totales.
 * No calcula: el orden, los grupos y los totales salen de `ResumenMovimientos`.
 */
export class MovimientosQuery {
  constructor(
    private readonly periodos: PeriodoRepository,
    private readonly reloj: Reloj,
  ) {}

  async ejecutar(): Promise<MovimientosDto | null> {
    const periodo = await this.periodos.abierto();
    if (periodo === null) return null;
    const { gastos, ingresos } = ResumenMovimientos.resumir(periodo);
    return {
      inicio: periodo.inicio,
      hoy: this.reloj.hoy(),
      totalGastos: gastos.total,
      diasGastos: gastos.dias.map((d) => ({
        fecha: d.fecha,
        total: d.total,
        gastos: d.gastos.map(aGastoDto),
      })),
      totalIngresos: ingresos.total,
      ingresos: ingresos.lista.map(aIngresoDto),
      arrastre: periodo.arrastre.centavos,
    };
  }
}
