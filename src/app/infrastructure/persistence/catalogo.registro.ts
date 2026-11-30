import { CatalogoConceptos, TipoConcepto } from '../../domain/catalogo/catalogo-conceptos';
import { Concepto } from '../../domain/catalogo/concepto';

/**
 * Registro plano de un concepto (tabla `CONCEPTO`, arquitectura §7.1).
 * La clave es `(tipo, normalizado)`: no hay duplicados equivalentes en un catálogo (RN-37).
 */
export interface RegistroConcepto {
  tipo: TipoConcepto;
  normalizado: string;
  texto: string;
}

export const aRegistroConcepto = (tipo: TipoConcepto, concepto: Concepto): RegistroConcepto => ({
  tipo,
  normalizado: concepto.normalizado,
  texto: concepto.texto,
});

export const aRegistrosCatalogo = (catalogo: CatalogoConceptos): RegistroConcepto[] =>
  catalogo.conceptos.map((c) => aRegistroConcepto(catalogo.tipo, c));

export const desdeRegistrosCatalogo = (
  tipo: TipoConcepto,
  registros: readonly RegistroConcepto[],
): CatalogoConceptos =>
  CatalogoConceptos.reconstituir(
    tipo,
    registros.map((r) => Concepto.crear(r.texto)),
  );
