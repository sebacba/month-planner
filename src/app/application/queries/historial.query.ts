import { Formulas } from '../../domain/calculo/formulas';
import { aHistorial, aPeriodoCerradoResumen, HistorialDto } from '../dto/historial.dto';
import { PeriodoRepository } from '../ports/periodo.repository';
import { Reloj } from '../ports/reloj';

/**
 * Historial del período abierto (F08, P10): un día por fila, de hoy al inicio, y cuántos hay en cada
 * estado del semáforo, más la lista de períodos cerrados (N9). No se guarda: se recalcula completo cada vez (RN-17).
 * No calcula: las cifras salen del dominio.
 */
export class HistorialQuery {
  constructor(
    private readonly periodos: PeriodoRepository,
    private readonly reloj: Reloj,
  ) {}

  async ejecutar(): Promise<HistorialDto | null> {
    const periodo = await this.periodos.abierto();
    if (periodo === null) return null;
    const hoy = this.reloj.hoy();
    const cerrados = await this.periodos.cerrados();
    return {
      nombre: periodo.nombre(),
      diaDelPeriodo: Formulas.diaDelPeriodo(periodo.inicio, hoy),
      hoy,
      finEstimado: periodo.finEstimado,
      ...aHistorial(periodo, hoy),
      cerrados: cerrados.map(aPeriodoCerradoResumen).filter((c) => c !== null),
    };
  }
}
