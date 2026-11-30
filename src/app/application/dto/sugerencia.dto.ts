import { Categoria } from '../../domain/catalogo/categoria';

/** Un concepto sugerido por el autocompletado (P04, P05), con su cantidad de usos (RN-36). */
export interface SugerenciaDto {
  readonly texto: string;
  readonly usos: number;
  /** RN-16: solo en los gastos, la última categoría usada con el concepto ("Otros" si no tiene). */
  readonly categoria?: Categoria;
}

/** Respuesta del autocompletado para un texto. */
export interface SugerenciasDto {
  /** RN-35, RN-36: hasta 5 sugerencias, en orden. */
  readonly sugerencias: readonly SugerenciaDto[];
  /** RN-37: el texto no coincide con ningún concepto del catálogo, así que se ofrece «Usar «texto»». */
  readonly conceptoNuevo: boolean;
}
