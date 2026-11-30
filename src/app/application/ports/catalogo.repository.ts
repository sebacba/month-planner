import { CatalogoConceptos, TipoConcepto } from '../../domain/catalogo/catalogo-conceptos';

/**
 * Puerto: persistencia de los catálogos de conceptos (arquitectura §6.4), uno por tipo.
 * La clave de cada concepto es `(tipo, normalizado)`: no hay duplicados equivalentes (RN-37).
 * Guardar agrega los conceptos nuevos y nunca borra ni cambia los que ya están (RN-38).
 */
export interface CatalogoRepository {
  /** El catálogo del tipo pedido; vacío si todavía no tiene conceptos. */
  obtener(tipo: TipoConcepto): Promise<CatalogoConceptos>;
  guardar(catalogo: CatalogoConceptos): Promise<void>;
}
