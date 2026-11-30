import { CatalogoRepository } from '../../../application/ports/catalogo.repository';
import { CatalogoConceptos, TipoConcepto } from '../../../domain/catalogo/catalogo-conceptos';
import { aRegistrosCatalogo, desdeRegistrosCatalogo, RegistroConcepto } from '../catalogo.registro';

/**
 * Repositorio de catálogos en memoria, para tests y desarrollo. La clave es `(tipo, normalizado)`:
 * guardar agrega los conceptos nuevos y nunca borra ni cambia los que ya están (RN-37, RN-38).
 */
export class InMemoryCatalogoRepository implements CatalogoRepository {
  private readonly registros = new Map<string, RegistroConcepto>();

  async obtener(tipo: TipoConcepto): Promise<CatalogoConceptos> {
    const delTipo = [...this.registros.values()].filter((r) => r.tipo === tipo);
    return desdeRegistrosCatalogo(tipo, delTipo);
  }

  async guardar(catalogo: CatalogoConceptos): Promise<void> {
    for (const registro of aRegistrosCatalogo(catalogo)) {
      const clave = `${registro.tipo}|${registro.normalizado}`;
      if (!this.registros.has(clave)) this.registros.set(clave, { ...registro });
    }
  }
}
