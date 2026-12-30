import { PeriodoRepository } from '../../../application/ports/periodo.repository';
import { Periodo } from '../../../domain/periodo/periodo';
import { aRegistro, desdeRegistro, RegistroPeriodo } from '../periodo.registro';
import { porOrdenDeCierre } from '../orden';
import { MonthPlannerDb } from './dexie-db';

/**
 * `PeriodoRepository` sobre IndexedDB (DT-2). Guarda el agregado completo en una transacción (ADR-07).
 * IndexedDB no tiene índices únicos parciales: RN-02 se verifica dentro de la misma transacción.
 */
export class DexiePeriodoRepository implements PeriodoRepository {
  constructor(private readonly db: MonthPlannerDb) {}

  async abierto(): Promise<Periodo | null> {
    return this.db.transaction('r', this.db.tablas, async () => {
      const registro = await this.db.periodos.where('estado').equals('abierto').first();
      return registro === undefined ? null : this.cargar(registro);
    });
  }

  async porId(id: string): Promise<Periodo | null> {
    return this.db.transaction('r', this.db.tablas, async () => {
      const registro = await this.db.periodos.get(id);
      return registro === undefined ? null : this.cargar(registro);
    });
  }

  async todos(): Promise<Periodo[]> {
    return this.db.transaction('r', this.db.tablas, async () => {
      const registros = await this.db.periodos.toArray();
      return Promise.all(registros.map((r) => this.cargar(r)));
    });
  }

  async cerrados(): Promise<Periodo[]> {
    return this.db.transaction('r', this.db.tablas, async () => {
      const registros = await this.db.periodos.where('estado').equals('cerrado').toArray();
      return Promise.all(registros.sort(porOrdenDeCierre).map((r) => this.cargar(r)));
    });
  }

  async guardar(periodo: Periodo): Promise<void> {
    const registro = aRegistro(periodo);
    await this.db.transaction('rw', this.db.tablas, async () => {
      if (registro.periodo.estado === 'abierto') {
        const abiertos = await this.db.periodos.where('estado').equals('abierto').primaryKeys();
        if (abiertos.some((id) => id !== periodo.id)) {
          throw new Error('RN-02: ya hay otro período abierto.');
        }
      }
      await this.db.periodos.put(registro.periodo);
      for (const tabla of [this.db.ingresos, this.db.gastosFijos, this.db.gastosVariables]) {
        await tabla.where('periodoId').equals(periodo.id).delete();
      }
      await this.db.ingresos.bulkAdd(registro.ingresos);
      await this.db.gastosFijos.bulkAdd(registro.fijos);
      await this.db.gastosVariables.bulkAdd(registro.gastos);
    });
  }

  private async cargar(periodo: RegistroPeriodo): Promise<Periodo> {
    const [ingresos, fijos, gastos] = await Promise.all([
      this.db.ingresos.where('periodoId').equals(periodo.id).toArray(),
      this.db.gastosFijos.where('periodoId').equals(periodo.id).toArray(),
      this.db.gastosVariables.where('periodoId').equals(periodo.id).toArray(),
    ]);
    return desdeRegistro({ periodo, ingresos, fijos, gastos });
  }
}
