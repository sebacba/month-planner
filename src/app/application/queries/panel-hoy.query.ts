import { CalculadoraPresupuesto } from '../../domain/calculo/calculadora-presupuesto';
import { Formulas } from '../../domain/calculo/formulas';
import { aGastoDto } from '../dto/gasto.dto';
import { AvisoPanel, PanelHoyDto } from '../dto/panel-hoy.dto';
import { PeriodoRepository } from '../ports/periodo.repository';
import { Reloj } from '../ports/reloj';

/** Cantidad de cuadrados de "Últimos días" (P02). */
const ULTIMOS_DIAS = 7;

/**
 * Panel Hoy (F07, P02): coordina `CalculadoraPresupuesto` para hoy y los avisos (RN-41, RN-42).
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
    const avisos: AvisoPanel[] = [];
    if (!tieneIngresos) avisos.push('cargar-ingresos');
    if (!periodo.tieneFijos()) avisos.push('cargar-fijos');
    if (Formulas.pasoFinEstimado(hoy, periodo.finEstimado)) avisos.push('fin-estimado-vencido');
    const dia = CalculadoraPresupuesto.calcularDia(periodo, hoy);
    return {
      nombre: periodo.nombre(),
      hoy,
      inicio: periodo.inicio,
      finEstimado: periodo.finEstimado,
      avisos,
      // RN-41: sin ingresos, el aviso de ingresos va en lugar de la alerta de RN-22.
      alerta: tieneIngresos ? dia.causa : null,
      mostrarTarjeta: tieneIngresos,
      gastosHoy: [...periodo.gastosDel(hoy)].reverse().map(aGastoDto),
      ultimosDias: CalculadoraPresupuesto.calcularRango(periodo, hoy)
        .slice(-ULTIMOS_DIAS)
        .map((d) => ({ fecha: d.fecha, semaforo: d.semaforo, esHoy: d.fecha.equivaleA(hoy) })),
      dia,
    };
  }
}
