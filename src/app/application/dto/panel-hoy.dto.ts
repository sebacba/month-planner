import { DiaPresupuesto } from '../../domain/calculo/calculadora-presupuesto';
import { CausaDisponibleNegativo, Semaforo } from '../../domain/calculo/formulas';
import { FechaLocal } from '../../domain/shared/fecha-local';
import { GastoDto } from './gasto.dto';

/** Avisos del panel Hoy (RN-41, RN-42), en el orden en que se muestran. */
export type AvisoPanel = 'cargar-ingresos' | 'cargar-fijos' | 'fin-estimado-vencido';

/** Un cuadrado de "Últimos días": la fecha y el semáforo de su saldo (RN-21). */
export interface DiaSemaforoDto {
  readonly fecha: FechaLocal;
  readonly semaforo: Semaforo;
  readonly esHoy: boolean;
}

/** Datos del panel Hoy (P02), ya calculados. */
export interface PanelHoyDto {
  /** RN-45: "Período del dd/mm al dd/mm". */
  readonly nombre: string;
  readonly hoy: FechaLocal;
  readonly inicio: FechaLocal;
  readonly finEstimado: FechaLocal;
  /** RN-41 y RN-42, en el orden en que se muestran. */
  readonly avisos: readonly AvisoPanel[];
  /**
   * RN-22: causa del disponible del período negativo, o `null`.
   * Sin ingresos es siempre `null`: el aviso de ingresos va en su lugar (RN-41).
   */
  readonly alerta: CausaDisponibleNegativo | null;
  /** O3: sin ingresos, la tarjeta principal no se muestra. */
  readonly mostrarTarjeta: boolean;
  /** Gastos de hoy, del más nuevo al más viejo (P02). */
  readonly gastosHoy: readonly GastoDto[];
  /** "Últimos días": hasta 7, terminando hoy (P02). */
  readonly ultimosDias: readonly DiaSemaforoDto[];
  /** Cálculo de hoy, con todos los términos del desglose (P03). */
  readonly dia: DiaPresupuesto;
}
