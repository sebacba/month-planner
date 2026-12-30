import { CalculadoraPresupuesto } from '../../domain/calculo/calculadora-presupuesto';
import { ConteoSemaforos, DecisionSaldo, Formulas, Semaforo } from '../../domain/calculo/formulas';
import { Periodo } from '../../domain/periodo/periodo';
import { FechaLocal } from '../../domain/shared/fecha-local';

/** Una fila de la tabla del historial (P10). Montos en centavos. */
export interface DiaHistorialDto {
  readonly fecha: FechaLocal;
  readonly presupuesto: number;
  readonly gasto: number;
  readonly saldo: number;
  readonly semaforo: Semaforo;
}

/** Una fila de "Períodos cerrados" (P10). */
export interface PeriodoCerradoResumenDto {
  readonly id: string;
  /** RN-45: con la fecha de cierre. */
  readonly nombre: string;
  /** RN-28, en centavos. */
  readonly resultado: number;
  readonly tono: 'ok' | 'bad';
  readonly decision: DecisionSaldo;
}

/** Detalle de un período cerrado (P11), ya calculado. */
export interface PeriodoCerradoDto extends PeriodoCerradoResumenDto {
  readonly conteo: ConteoSemaforos;
  /** Un día por fila, del cierre al inicio del período. */
  readonly dias: readonly DiaHistorialDto[];
}

/** Historial del período abierto (P10, F08), ya calculado. */
export interface HistorialDto {
  /** RN-45: "Período del dd/mm al dd/mm". */
  readonly nombre: string;
  readonly diaDelPeriodo: number;
  readonly hoy: FechaLocal;
  readonly finEstimado: FechaLocal;
  /** RN-21: días en ritmo, al límite y excedidos. */
  readonly conteo: ConteoSemaforos;
  /** Un día por fila, de hoy al inicio del período, incluidos los días sin gastos. */
  readonly dias: readonly DiaHistorialDto[];
  /** Períodos cerrados, del último cerrado al primero (N9). */
  readonly cerrados: readonly PeriodoCerradoResumenDto[];
}

/** F08: los días del período, de `hasta` al inicio, y cuántos hay en cada estado (P10 y P11). */
export const aHistorial = (
  periodo: Periodo,
  hasta: FechaLocal,
): Pick<HistorialDto, 'conteo' | 'dias'> => {
  const dias = CalculadoraPresupuesto.calcularRango(periodo, hasta);
  return {
    conteo: Formulas.contarSemaforos(dias.map((d) => d.semaforo)),
    dias: [...dias].reverse().map((d) => ({
      fecha: d.fecha,
      presupuesto: d.presupuesto,
      gasto: d.gastoDelDia,
      saldo: d.saldo,
      semaforo: d.semaforo,
    })),
  };
};

/** Lo que P10 y P11 muestran de un período cerrado. `null` si está abierto. */
export const aPeriodoCerradoResumen = (periodo: Periodo): PeriodoCerradoResumenDto | null => {
  const { estado } = periodo;
  if (estado.tipo === 'abierto') return null;
  return {
    id: periodo.id,
    nombre: periodo.nombre(),
    resultado: estado.resultado.centavos,
    tono: Formulas.tonoResultado(estado.resultado.centavos),
    decision: estado.decision,
  };
};
