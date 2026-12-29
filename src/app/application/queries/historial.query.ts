import { CalculadoraPresupuesto } from '../../domain/calculo/calculadora-presupuesto';
import { Formulas } from '../../domain/calculo/formulas';
import { HistorialDto } from '../dto/historial.dto';
import { PeriodoRepository } from '../ports/periodo.repository';
import { Reloj } from '../ports/reloj';

/**
 * Historial del período abierto (F08, P10): un día por fila, de hoy al inicio, y cuántos hay en cada
 * estado del semáforo. No se guarda: se recalcula completo cada vez (RN-17).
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
    const dias = CalculadoraPresupuesto.calcularRango(periodo, hoy);
    return {
      nombre: periodo.nombre(),
      diaDelPeriodo: Formulas.diaDelPeriodo(periodo.inicio, hoy),
      hoy,
      finEstimado: periodo.finEstimado,
      conteo: Formulas.contarSemaforos(dias.map((d) => d.semaforo)),
      dias: [...dias].reverse().map((d) => ({
        fecha: d.fecha,
        presupuesto: d.presupuesto,
        gasto: d.gastoDelDia,
        saldo: d.saldo,
        semaforo: d.semaforo,
      })),
    };
  }
}
