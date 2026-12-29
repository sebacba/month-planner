import { IDBFactory, IDBKeyRange } from 'fake-indexeddb';
import { unPeriodo } from '../../../../testing/builders/periodo.builder';
import { itemsDe, unaPlantilla } from '../../../../testing/builders/plantilla.builder';
import { describeContratoPlantillaRepository } from '../../../../testing/contracts/plantilla-repository.contract';
import { DexiePeriodoRepository } from './dexie-periodo.repository';
import { DexiePlantillaRepository } from './dexie-plantilla.repository';
import { DexieUnidadDeTrabajo } from './dexie-unidad-de-trabajo';
import { MonthPlannerDb } from './dexie-db';

/** Cada test usa una base nueva en un IndexedDB simulado (`fake-indexeddb`). */
const nuevaBase = (nombre = 'month-planner-test', indexedDB = new IDBFactory()) =>
  new MonthPlannerDb(nombre, { indexedDB, IDBKeyRange });

describeContratoPlantillaRepository('Dexie (IndexedDB)', async () => {
  return new DexiePlantillaRepository(nuevaBase());
});

// H4.1 y DT-26: la tabla `plantilla` está en la transacción de la unidad de trabajo, así
// `AgregarFijo` guarda el período y la plantilla juntos o no guarda ninguno.
describe('Plantilla con Dexie', () => {
  it('H4.1: la plantilla sobrevive al cerrar y volver a abrir la base', async () => {
    const indexedDB = new IDBFactory();
    const primera = nuevaBase('persistente', indexedDB);
    await new DexiePlantillaRepository(primera).guardar(unaPlantilla().con('Alquiler', 1).build());
    primera.close();

    const segunda = nuevaBase('persistente', indexedDB);
    expect(itemsDe(await new DexiePlantillaRepository(segunda).obtener())).toEqual([
      ['item-1', 'Alquiler', 'Hogar', 100],
    ]);
  });

  it('DT-26: la unidad de trabajo guarda el período y la plantilla en la misma transacción', async () => {
    const db = nuevaBase();
    const periodos = new DexiePeriodoRepository(db);
    const plantilla = new DexiePlantillaRepository(db);
    await new DexieUnidadDeTrabajo(db).ejecutar(async () => {
      await periodos.guardar(unPeriodo().id('p').conFijo().build());
      await plantilla.guardar(unaPlantilla().con('Fijo', 10_000).build());
    });
    expect((await periodos.abierto())?.fijos).toHaveLength(1);
    expect((await plantilla.obtener()).items).toHaveLength(1);
  });

  it('DT-26: si la operación falla, no se guarda ni el período ni la plantilla', async () => {
    const db = nuevaBase();
    const periodos = new DexiePeriodoRepository(db);
    const plantilla = new DexiePlantillaRepository(db);
    await expect(
      new DexieUnidadDeTrabajo(db).ejecutar(async () => {
        await periodos.guardar(unPeriodo().id('p').build());
        await plantilla.guardar(unaPlantilla().con('Fijo', 10_000).build());
        throw new Error('falla a mitad de camino');
      }),
    ).rejects.toThrow('falla a mitad de camino');
    expect(await periodos.porId('p')).toBeNull();
    expect((await plantilla.obtener()).items).toEqual([]);
  });
});
