import { DiaPresupuesto } from '../../domain/calculo/calculadora-presupuesto';
import { FechaLocal } from '../../domain/shared/fecha-local';

/** Avisos de carga inicial del panel Hoy (RN-41). El de fijos llega en la iteración 4. */
export type AvisoPanel = 'cargar-ingresos';

/** Datos del panel Hoy (P02), ya calculados. */
export interface PanelHoyDto {
  /** RN-45: "Período del dd/mm al dd/mm". */
  readonly nombre: string;
  readonly hoy: FechaLocal;
  readonly inicio: FechaLocal;
  readonly finEstimado: FechaLocal;
  /** RN-41, en el orden en que se muestran. */
  readonly avisos: readonly AvisoPanel[];
  /** O3: sin ingresos, la tarjeta principal no se muestra. */
  readonly mostrarTarjeta: boolean;
  /** Cálculo de hoy, con todos los términos del desglose (P03). */
  readonly dia: DiaPresupuesto;
}
