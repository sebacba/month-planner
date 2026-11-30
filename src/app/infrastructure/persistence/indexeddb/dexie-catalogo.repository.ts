import { CatalogoRepository } from '../../../application/ports/catalogo.repository';
import { CatalogoConceptos, TipoConcepto } from '../../../domain/catalogo/catalogo-conceptos';
import { aRegistrosCatalogo, desdeRegistrosCatalogo } from '../catalogo.registro';
import { MonthPlannerDb } from './dexie-db';

/**
 * `CatalogoRepository` sobre IndexedDB (DT-2): tabla `conceptos` con la clave `[tipo+normalizado]`.
 * Guardar agrega los conceptos nuevos y nunca borra ni cambia los que ya están (RN-37, RN-38).
 * Usa las mismas tablas que la unidad de trabajo, así se integra a su transacción (T4).
 */
export class DexieCatalogoRepository implements CatalogoRepository {
  constructor(private readonly db: MonthPlannerDb) {}

  async obtener(tipo: TipoConcepto): Promise<CatalogoConceptos> {
    return this.db.transaction('r', this.db.tablas, async () => {
      const registros = await this.db.conceptos.where('tipo').equals(tipo).toArray();
      return desdeRegistrosCatalogo(tipo, registros);
    });
  }

  async guardar(catalogo: CatalogoConceptos): Promise<void> {
    await this.db.transaction('rw', this.db.tablas, async () => {
      const guardados = new Set(
        (await this.db.conceptos.where('tipo').equals(catalogo.tipo).toArray()).map(
          (r) => r.normalizado,
        ),
      );
      const nuevos = aRegistrosCatalogo(catalogo).filter((r) => !guardados.has(r.normalizado));
      await this.db.conceptos.bulkAdd(nuevos);
    });
  }
}
