import { FechaLocal } from '../../domain/shared/fecha-local';
import { GastoDto } from './gasto.dto';
import { IngresoDto } from './ingreso.dto';

/** Gastos de un día en la lista de Movimientos (P06), con el total del día. */
export interface DiaGastosDto {
  readonly fecha: FechaLocal;
  /** Centavos. */
  readonly total: number;
  readonly gastos: readonly GastoDto[];
}

/** Datos de la pantalla Movimientos (P06), ya calculados. */
export interface MovimientosDto {
  /** Rango de fechas para editar un movimiento (RN-03, RN-04). */
  readonly inicio: FechaLocal;
  readonly hoy: FechaLocal;
  /** Total gastado en el período, en centavos. */
  readonly totalGastos: number;
  /** Del día más reciente al más antiguo. */
  readonly diasGastos: readonly DiaGastosDto[];
  /** Total de ingresos del período, en centavos. */
  readonly totalIngresos: number;
  /** Del más reciente al más antiguo. */
  readonly ingresos: readonly IngresoDto[];
  /** RN-25: arrastre del período anterior, en centavos. No forma parte del total de ingresos. */
  readonly arrastre: number;
}
