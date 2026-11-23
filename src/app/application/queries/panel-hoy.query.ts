import { CalculadoraPresupuesto } from '../../domain/calculo/calculadora-presupuesto';
import { AvisoPanel, PanelHoyDto } from '../dto/panel-hoy.dto';
import { PeriodoRepository } from '../ports/periodo.repository';
import { Reloj } from '../ports/reloj';

/**
 * Panel Hoy (F07, P02): coordina `CalculadoraPresupuesto` para hoy y los avisos de carga inicial (RN-41).
 * No calcula: las cifras salen del dominio.
 */
export class PanelHoyQuery {
  constructor(
    private readonly periodos: PeriodoRepository,
    private readonly reloj: Reloj,
  ) {}

  async ejecutar(): Promise<PanelHoyDto | null> {
    const periodo = await this.periodos.abierto();
    if (periodo === null) return null;
    const hoy = this.reloj.hoy();
    const tieneIngresos = periodo.tieneIngresos();
    const avisos: AvisoPanel[] = tieneIngresos ? [] : ['cargar-ingresos'];
    return {
      nombre: periodo.nombre(),
      hoy,
      inicio: periodo.inicio,
      finEstimado: periodo.finEstimado,
      avisos,
      mostrarTarjeta: tieneIngresos,
      dia: CalculadoraPresupuesto.calcularDia(periodo, hoy),
    };
  }
}
