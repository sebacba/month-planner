import { IDBFactory, IDBKeyRange } from 'fake-indexeddb';
import { unPeriodo } from '../../../../testing/builders/periodo.builder';
import { describeContratoPeriodoRepository } from '../../../../testing/contracts/periodo-repository.contract';
import { DexiePeriodoRepository } from './dexie-periodo.repository';
import { DexieUnidadDeTrabajo } from './dexie-unidad-de-trabajo';
import { MonthPlannerDb } from './dexie-db';

/** Cada test usa una base nueva en un IndexedDB simulado (`fake-indexeddb`). */
const nuevaBase = (nombre = 'month-planner-test', indexedDB = new IDBFactory()) =>
  new MonthPlannerDb(nombre, { indexedDB, IDBKeyRange });

describeContratoPeriodoRepository('Dexie (IndexedDB)', async () => {
  return new DexiePeriodoRepository(nuevaBase());
});

describe('Persistencia con Dexie', () => {
  it('H1.5: los datos sobreviven al cerrar y volver a abrir la base', async () => {
    const indexedDB = new IDBFactory();
    const primera = nuevaBase('persistente', indexedDB);
    await new DexiePeriodoRepository(primera).guardar(
      unPeriodo().id('p').conIngreso('2026-11-01', 1_000).build(),
    );
    primera.close();

    const segunda = nuevaBase('persistente', indexedDB);
    const recuperado = await new DexiePeriodoRepository(segunda).abierto();
    expect(recuperado?.id).toBe('p');
    expect(recuperado?.ingresos).toHaveLength(1);
  });

  it('la unidad de trabajo deshace todo si la operación falla', async () => {
    const db = nuevaBase();
    const repo = new DexiePeriodoRepository(db);
    const uow = new DexieUnidadDeTrabajo(db);
    await expect(
      uow.ejecutar(async () => {
        await repo.guardar(unPeriodo().id('p').build());
        throw new Error('falla a mitad de camino');
      }),
    ).rejects.toThrow('falla a mitad de camino');
    expect(await repo.porId('p')).toBeNull();
  });

  it('la unidad de trabajo confirma los cambios y devuelve el resultado', async () => {
    const db = nuevaBase();
    const repo = new DexiePeriodoRepository(db);
    const resultado = await new DexieUnidadDeTrabajo(db).ejecutar(async () => {
      await repo.guardar(unPeriodo().id('p').build());
      return 'ok';
    });
    expect(resultado).toBe('ok');
    expect((await repo.abierto())?.id).toBe('p');
  });

  it('al guardar de nuevo, reemplaza los movimientos del período', async () => {
    const db = nuevaBase();
    const repo = new DexiePeriodoRepository(db);
    await repo.guardar(
      unPeriodo().id('p').conIngreso('2026-11-01', 1).conIngreso('2026-11-02', 2).build(),
    );
    await repo.guardar(unPeriodo().id('p').conIngreso('2026-11-03', 3).build());
    expect(await db.ingresos.count()).toBe(1);
  });

  it('RN-44: al reiniciar y guardar, los datos del cierre quedan en null en la base', async () => {
    const db = nuevaBase();
    const repo = new DexiePeriodoRepository(db);
    const p = unPeriodo()
      .id('p')
      .cerradoEl('2026-11-10', { resultado: 500, decision: 'arrastrar', orden: 1 })
      .build();
    await repo.guardar(p);
    expect(await db.periodos.get('p')).toMatchObject({ resultadoCent: 50_000, ordenCierre: 1 });
    p.reiniciar();
    await repo.guardar(p);
    expect(await db.periodos.get('p')).toMatchObject({
      estado: 'abierto',
      fechaCierre: null,
      resultadoCent: null,
      decision: null,
      ordenCierre: null,
    });
  });
});
