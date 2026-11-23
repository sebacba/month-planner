import { UnitOfWork } from '../../../application/ports/unit-of-work';
import { MonthPlannerDb } from './dexie-db';

/**
 * Transacción de IndexedDB sobre todas las tablas: si la operación falla, no se guarda nada.
 * Los repositorios abren transacciones anidadas sobre las mismas tablas, que Dexie integra a esta.
 */
export class DexieUnidadDeTrabajo implements UnitOfWork {
  constructor(private readonly db: MonthPlannerDb) {}

  ejecutar<T>(fn: () => Promise<T>): Promise<T> {
    return this.db.transaction('rw', this.db.tablas, fn);
  }
}
