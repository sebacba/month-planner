import { CatalogoConceptos } from '../../domain/catalogo/catalogo-conceptos';
import { Concepto } from '../../domain/catalogo/concepto';
import { CatalogoRepository } from '../ports/catalogo.repository';

/**
 * RN-34, RN-37: si el texto coincide con un concepto del catálogo, se usa su escritura original;
 * si no, el texto tal como llegó (el dominio lo limpia y lo valida).
 */
export const escrituraDelCatalogo = (catalogo: CatalogoConceptos, texto: string): string =>
  catalogo.buscar(texto)?.texto ?? texto;

/**
 * RN-37: alta implícita al guardar. Se llama después de que el movimiento pasó las validaciones,
 * dentro de la misma unidad de trabajo (T4). Sin concepto, no toca el catálogo (RN-29).
 */
export const agregarAlCatalogo = async (
  catalogos: CatalogoRepository,
  catalogo: CatalogoConceptos,
  concepto: Concepto | null,
): Promise<void> => {
  if (concepto === null) return;
  catalogo.registrar(concepto.texto);
  await catalogos.guardar(catalogo);
};
