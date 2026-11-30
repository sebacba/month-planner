import { CatalogoConceptos, TipoConcepto } from '../../app/domain/catalogo/catalogo-conceptos';
import { Concepto } from '../../app/domain/catalogo/concepto';

/** Catálogo con conceptos ya guardados, en el orden dado: `unCatalogo('gasto', 'Uber', 'Super')`. */
export const unCatalogo = (tipo: TipoConcepto, ...textos: string[]): CatalogoConceptos =>
  CatalogoConceptos.reconstituir(
    tipo,
    textos.map((texto) => Concepto.crear(texto)),
  );

/** Textos de los conceptos de un catálogo, en orden. */
export const textosDe = (catalogo: CatalogoConceptos): string[] =>
  catalogo.conceptos.map((c) => c.texto);
