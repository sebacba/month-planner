import { PlantillaRepository } from '../../../application/ports/plantilla.repository';
import { PlantillaFijos } from '../../../domain/plantilla/plantilla-fijos';
import { aRegistrosPlantilla, desdeRegistrosPlantilla } from '../plantilla.registro';
import { MonthPlannerDb } from './dexie-db';

/**
 * `PlantillaRepository` sobre IndexedDB (DT-2): tabla `plantilla` (versión 4). Guardar reemplaza
 * la plantilla completa. Usa las mismas tablas que la unidad de trabajo, así se integra a su transacción.
 */
export class DexiePlantillaRepository implements PlantillaRepository {
  constructor(private readonly db: MonthPlannerDb) {}

  async obtener(): Promise<PlantillaFijos> {
    return this.db.transaction('r', this.db.tablas, async () =>
      desdeRegistrosPlantilla(await this.db.plantilla.toArray()),
    );
  }

  async guardar(plantilla: PlantillaFijos): Promise<void> {
    const registros = aRegistrosPlantilla(plantilla);
    await this.db.transaction('rw', this.db.tablas, async () => {
      await this.db.plantilla.clear();
      await this.db.plantilla.bulkAdd(registros);
    });
  }
}
