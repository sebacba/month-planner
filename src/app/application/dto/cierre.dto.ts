import { DecisionSaldo, EfectoArrastre } from '../../domain/calculo/formulas';
import { Categoria } from '../../domain/catalogo/categoria';
import { FechaLocal } from '../../domain/shared/fecha-local';

/** Lo que se elige en P13 al cerrar el período (RN-26 a RN-28). */
export interface CierreDto {
  decision: DecisionSaldo;
  /** Casilla "Cerrar esos fijos con su monto estimado" (RN-27). */
  fijosAlEstimado: boolean;
  /** Casilla "Sí, quiero cerrar el período" (RN-26). */
  confirmado: boolean;
}

/** Datos de la hoja de cierre (P13), ya calculados. Montos en centavos. */
export interface ResumenCierreDto {
  /** RN-45: "Período del dd/mm al dd/mm". */
  readonly nombre: string;
  readonly inicio: FechaLocal;
  readonly hoy: FechaLocal;
  readonly finEstimado: FechaLocal;
  readonly arrastre: number;
  readonly ingresos: number;
  readonly fijos: number;
  readonly fijosEstimado: number;
  readonly variables: number;
  readonly resultado: number;
  readonly tono: 'ok' | 'bad';
  readonly efecto: EfectoArrastre;
  /** De mayor a menor. */
  readonly categorias: readonly {
    readonly categoria: Categoria;
    readonly total: number;
    readonly proporcion: number;
  }[];
  /** RN-27: fijos sin monto real. */
  readonly sinReal: {
    readonly fijos: readonly {
      readonly id: string;
      readonly concepto: string;
      readonly estimado: number;
    }[];
    readonly estimado: number;
  };
}
