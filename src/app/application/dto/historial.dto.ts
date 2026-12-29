import { ConteoSemaforos, Semaforo } from '../../domain/calculo/formulas';
import { FechaLocal } from '../../domain/shared/fecha-local';

/** Una fila de la tabla del historial (P10). Montos en centavos. */
export interface DiaHistorialDto {
  readonly fecha: FechaLocal;
  readonly presupuesto: number;
  readonly gasto: number;
  readonly saldo: number;
  readonly semaforo: Semaforo;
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
}
