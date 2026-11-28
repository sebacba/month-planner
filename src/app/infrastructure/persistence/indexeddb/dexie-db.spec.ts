import Dexie from 'dexie';
import { IDBFactory, IDBKeyRange } from 'fake-indexeddb';
import { MonthPlannerDb } from './dexie-db';

/** Abre la base con el esquema de la iteración 1 (versión 1), sin la categoría en los gastos. */
const baseVersion1 = (indexedDB: IDBFactory) => {
  const db = new Dexie('month-planner-migracion', { indexedDB, IDBKeyRange });
  db.version(1).stores({
    periodos: 'id, estado',
    ingresos: 'id, periodoId, [periodoId+fecha]',
    gastosFijos: 'id, periodoId',
    gastosVariables: 'id, periodoId, [periodoId+fecha]',
  });
  return db;
};

describe('Migraciones de Dexie (DT-6)', () => {
  it('versión 2: los gastos guardados sin categoría pasan a "Otros" (RN-33)', async () => {
    const indexedDB = new IDBFactory();
    const vieja = baseVersion1(indexedDB);
    await vieja.table('gastosVariables').bulkAdd([
      {
        id: 'g-1',
        periodoId: 'p',
        orden: 0,
        fecha: '2026-11-02',
        concepto: 'Uber',
        montoCent: 100,
        creadoEn: 1,
      },
      {
        id: 'g-2',
        periodoId: 'p',
        orden: 1,
        fecha: '2026-11-02',
        concepto: null,
        categoria: 'Salud',
        montoCent: 200,
        creadoEn: 2,
      },
    ]);
    vieja.close();

    const nueva = new MonthPlannerDb('month-planner-migracion', { indexedDB, IDBKeyRange });
    const gastos = await nueva.gastosVariables.orderBy('id').toArray();
    expect(nueva.verno).toBe(2);
    expect(gastos.map((g) => g.categoria)).toEqual(['Otros', 'Salud']);
  });
});
