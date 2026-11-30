import { IDBFactory, IDBKeyRange } from 'fake-indexeddb';
import { textosDe, unCatalogo } from '../../../../testing/builders/catalogo.builder';
import { unPeriodo } from '../../../../testing/builders/periodo.builder';
import { describeContratoCatalogoRepository } from '../../../../testing/contracts/catalogo-repository.contract';
import { DexieCatalogoRepository } from './dexie-catalogo.repository';
import { DexiePeriodoRepository } from './dexie-periodo.repository';
import { DexieUnidadDeTrabajo } from './dexie-unidad-de-trabajo';
import { MonthPlannerDb } from './dexie-db';

/** Cada test usa una base nueva en un IndexedDB simulado (`fake-indexeddb`). */
const nuevaBase = (nombre = 'month-planner-test', indexedDB = new IDBFactory()) =>
  new MonthPlannerDb(nombre, { indexedDB, IDBKeyRange });

describeContratoCatalogoRepository('Dexie (IndexedDB)', async () => {
  return new DexieCatalogoRepository(nuevaBase());
});

// Decisión técnica T4: la tabla `conceptos` está en la transacción de la unidad de trabajo,
// así el período y el catálogo se guardan juntos o no se guarda ninguno.
describe('Catálogo con Dexie', () => {
  it('H3.2: los conceptos sobreviven al cerrar y volver a abrir la base', async () => {
    const indexedDB = new IDBFactory();
    const primera = nuevaBase('persistente', indexedDB);
    await new DexieCatalogoRepository(primera).guardar(unCatalogo('gasto', 'Uber'));
    primera.close();

    const segunda = nuevaBase('persistente', indexedDB);
    expect(textosDe(await new DexieCatalogoRepository(segunda).obtener('gasto'))).toEqual(['Uber']);
  });

  it('T4: la unidad de trabajo guarda el período y el catálogo en la misma transacción', async () => {
    const db = nuevaBase();
    const periodos = new DexiePeriodoRepository(db);
    const catalogos = new DexieCatalogoRepository(db);
    await new DexieUnidadDeTrabajo(db).ejecutar(async () => {
      await periodos.guardar(unPeriodo().id('p').build());
      await catalogos.guardar(unCatalogo('gasto', 'Pizza'));
    });
    expect((await periodos.abierto())?.id).toBe('p');
    expect(textosDe(await catalogos.obtener('gasto'))).toEqual(['Pizza']);
  });

  it('T4: si la operación falla, no se guarda ni el período ni el catálogo', async () => {
    const db = nuevaBase();
    const periodos = new DexiePeriodoRepository(db);
    const catalogos = new DexieCatalogoRepository(db);
    await expect(
      new DexieUnidadDeTrabajo(db).ejecutar(async () => {
        await periodos.guardar(unPeriodo().id('p').build());
        await catalogos.guardar(unCatalogo('gasto', 'Pizza'));
        throw new Error('falla a mitad de camino');
      }),
    ).rejects.toThrow('falla a mitad de camino');
    expect(await periodos.porId('p')).toBeNull();
    expect(textosDe(await catalogos.obtener('gasto'))).toEqual([]);
  });
});
