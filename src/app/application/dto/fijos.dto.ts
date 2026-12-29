import { DiferenciaPago } from '../../domain/calculo/formulas';
import { Categoria } from '../../domain/catalogo/categoria';
import { EstadoFijo } from '../../domain/periodo/estado-fijo';
import { GastoFijo } from '../../domain/periodo/gasto-fijo';
import { FechaLocal } from '../../domain/shared/fecha-local';

/** Un gasto fijo, tal como lo muestran P07 y P08. Montos en centavos. */
export interface FijoDto {
  readonly id: string;
  readonly concepto: string;
  readonly categoria: Categoria;
  readonly estimado: number;
  /** Solo los pagados tienen monto real ("Real cargado"); si no, `null`. */
  readonly real: number | null;
  /** Solo para la UI: "Real vacío", "Real cargado" u "Omitido" (F03). */
  readonly estado: EstadoFijo['tipo'];
  readonly fechaPago: FechaLocal | null;
  readonly fechaAlta: FechaLocal;
}

/** Datos de la pantalla Fijos (P07), ya calculados. */
export interface FijosDto {
  /** Rango de la fecha de pago en P08 (RN-03, RN-04). */
  readonly inicio: FechaLocal;
  readonly hoy: FechaLocal;
  /** En el orden en que se cargaron. */
  readonly fijos: readonly FijoDto[];
  /** Fila Total: estimados de los no omitidos y reales cargados, en centavos (F03). */
  readonly totales: { readonly estimado: number; readonly real: number };
  /** RN-13: "Hoy se descuentan $X del disponible", en centavos. */
  readonly comprometidoHoy: number;
  /** RN-41: el período no tiene ningún fijo (ni omitido): se muestra el aviso. */
  readonly sinFijos: boolean;
}

/** Resultado de «Guardar» en P08, para el mensaje. */
export interface FijoEditadoDto {
  readonly concepto: string;
  /** Con monto real cargado, cuánto menos o más que el estimado se pagó; sin real, `null`. */
  readonly diferencia: DiferenciaPago | null;
}

/** Resultado de «Omitir este mes», para el mensaje "<Concepto> omitido. Se liberan $X." (D-T7). */
export interface FijoOmitidoDto {
  readonly id: string;
  readonly concepto: string;
  /** Lo que el fijo descontaba hoy antes de omitirlo, en centavos. */
  readonly liberado: number;
}

/** Arma el DTO de un fijo del dominio. */
export const aFijoDto = (f: GastoFijo): FijoDto => ({
  id: f.id,
  concepto: f.concepto.texto,
  categoria: f.categoria,
  estimado: f.estimado.centavos,
  real: f.estado.tipo === 'pagado' ? f.estado.real.centavos : null,
  estado: f.estado.tipo,
  fechaPago: f.estado.tipo === 'pagado' ? f.estado.fechaPago : null,
  fechaAlta: f.fechaAlta,
});
