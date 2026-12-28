import { Categoria } from '../../domain/catalogo/categoria';

/**
 * Para qué se pide el concepto (D-T2). Solo cambia la categoría sugerida en los gastos:
 * `variable` (P05) usa RN-16; `fijo` (P09) usa D-N2.
 */
export type ContextoConcepto = 'variable' | 'fijo';

/** Un concepto sugerido por el autocompletado (P04, P05, P09), con su cantidad de usos (RN-36). */
export interface SugerenciaDto {
  readonly texto: string;
  readonly usos: number;
  /**
   * Solo en los gastos, la categoría sugerida para el concepto. En P05 (contexto `variable`, RN-16)
   * está siempre: la última usada con el concepto, u "Otros" si no tiene. En P09 (contexto `fijo`,
   * D-N2) falta cuando no hay historial (ni fijos ni gastos con el concepto): la hoja deja la
   * categoría que ya estaba elegida.
   */
  readonly categoria?: Categoria;
}

/** Respuesta del autocompletado para un texto. */
export interface SugerenciasDto {
  /** RN-35, RN-36: hasta 5 sugerencias, en orden. */
  readonly sugerencias: readonly SugerenciaDto[];
  /** RN-37: el texto no coincide con ningún concepto del catálogo, así que se ofrece «Usar «texto»». */
  readonly conceptoNuevo: boolean;
}
