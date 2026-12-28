import Dexie from 'dexie';
import { IDBFactory, IDBKeyRange } from 'fake-indexeddb';
import { MonthPlannerDb } from './dexie-db';

const NOMBRE = 'month-planner-migracion';

/** Tablas de las versiones 1 y 2 (la versión 2 no cambió los índices, solo migró datos). */
const TABLAS_V1 = {
  periodos: 'id, estado',
  ingresos: 'id, periodoId, [periodoId+fecha]',
  gastosFijos: 'id, periodoId',
  gastosVariables: 'id, periodoId, [periodoId+fecha]',
};

/** Abre la base con el esquema de la iteración 1 (versión 1), sin la categoría en los gastos. */
const baseVersion1 = (indexedDB: IDBFactory) => {
  const db = new Dexie(NOMBRE, { indexedDB, IDBKeyRange });
  db.version(1).stores(TABLAS_V1);
  return db;
};

/** Abre la base con el esquema de la iteración 2 (versión 2), todavía sin la tabla `conceptos`. */
const baseVersion2 = (indexedDB: IDBFactory) => {
  const db = new Dexie(NOMBRE, { indexedDB, IDBKeyRange });
  db.version(2).stores(TABLAS_V1);
  return db;
};

/** Abre la base con el esquema de la iteración 3 (versión 3), todavía sin la tabla `plantilla`. */
const baseVersion3 = (indexedDB: IDBFactory) => {
  const db = new Dexie(NOMBRE, { indexedDB, IDBKeyRange });
  db.version(3).stores({ ...TABLAS_V1, conceptos: '[tipo+normalizado], tipo' });
  return db;
};

const abrirNueva = (indexedDB: IDBFactory) =>
  new MonthPlannerDb(NOMBRE, { indexedDB, IDBKeyRange });

/** Conceptos del catálogo después de migrar, como `tipo:texto`, ordenados. */
const conceptosMigrados = async (db: MonthPlannerDb) =>
  (await db.table<{ tipo: string; normalizado: string; texto: string }>('conceptos').toArray())
    .map((c) => `${c.tipo}:${c.texto}`)
    .sort((a, b) => a.localeCompare(b, 'es'));

const ingreso = (id: string, orden: number, concepto: string, periodoId = 'p') => ({
  id,
  periodoId,
  orden,
  fecha: '2026-11-01',
  concepto,
  montoCent: 100,
});

const gasto = (
  id: string,
  orden: number,
  concepto: string | null,
  creadoEn = orden,
  periodoId = 'p',
) => ({
  id,
  periodoId,
  orden,
  fecha: '2026-11-02',
  concepto,
  categoria: 'Otros',
  montoCent: 100,
  creadoEn,
});

const fijo = (id: string, orden: number, concepto: string) => ({
  id,
  periodoId: 'p',
  orden,
  concepto,
  estimadoCent: 100,
  estado: 'pendiente',
  realCent: null,
  fechaPago: null,
  fechaAlta: '2026-11-01',
});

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

    const nueva = abrirNueva(indexedDB);
    const gastos = await nueva.gastosVariables.orderBy('id').toArray();
    // Iteración 4: la base ya abre en la versión 4, después de pasar por la 2 y la 3.
    expect(nueva.verno).toBe(4);
    expect(gastos.map((g) => g.categoria)).toEqual(['Otros', 'Salud']);
  });

  describe('versión 3: catálogo de conceptos (H3.5)', () => {
    it('la base abre en la versión 4, con la tabla conceptos en las transacciones del agregado (T4)', async () => {
      const db = abrirNueva(new IDBFactory());
      await db.open();
      // Iteración 4: la versión actual es la 4 (plantilla de fijos).
      expect(db.verno).toBe(4);
      expect(db.tables.map((t) => t.name)).toContain('conceptos');
      expect(db.tablas.map((t) => t.name)).toContain('conceptos');
    });

    it('la clave de la tabla conceptos es [tipo+normalizado] (arquitectura §7.1)', async () => {
      const db = abrirNueva(new IDBFactory());
      await db.open();
      expect(db.table('conceptos').schema.primKey.keyPath).toEqual(['tipo', 'normalizado']);
    });

    it('RN-35: los conceptos de los ingresos pasan al catálogo de ingresos; los de los gastos variables y fijos, al de gastos', async () => {
      const indexedDB = new IDBFactory();
      const vieja = baseVersion2(indexedDB);
      await vieja.table('ingresos').bulkAdd([ingreso('i-1', 0, 'Sueldo')]);
      await vieja.table('gastosVariables').bulkAdd([gasto('g-1', 0, 'Uber')]);
      await vieja.table('gastosFijos').bulkAdd([fijo('f-1', 0, 'Alquiler')]);
      vieja.close();

      expect(await conceptosMigrados(abrirNueva(indexedDB))).toEqual([
        'gasto:Alquiler',
        'gasto:Uber',
        'ingreso:Sueldo',
      ]);
    });

    it('RN-29: los gastos sin concepto no agregan nada', async () => {
      const indexedDB = new IDBFactory();
      const vieja = baseVersion2(indexedDB);
      await vieja.table('gastosVariables').bulkAdd([gasto('g-1', 0, null)]);
      vieja.close();

      expect(await conceptosMigrados(abrirNueva(indexedDB))).toEqual([]);
    });

    it('RN-34, RN-37 (T3): sin duplicados equivalentes; queda la escritura del primero que se cargó', async () => {
      const indexedDB = new IDBFactory();
      const vieja = baseVersion2(indexedDB);
      await vieja
        .table('ingresos')
        .bulkAdd([
          ingreso('i-2', 1, 'SUELDO'),
          ingreso('i-1', 0, 'Sueldo'),
          ingreso('i-3', 2, 'Súeldo'),
        ]);
      await vieja
        .table('gastosVariables')
        .bulkAdd([
          gasto('g-1', 1, 'Uber', 20),
          gasto('g-2', 0, 'uber', 10),
          gasto('g-3', 2, 'Ubr'),
        ]);
      vieja.close();

      expect(await conceptosMigrados(abrirNueva(indexedDB))).toEqual([
        'gasto:uber',
        'gasto:Ubr',
        'ingreso:Sueldo',
      ]);
    });

    it('RN-35: un mismo concepto en ingresos y en gastos queda en los dos catálogos', async () => {
      const indexedDB = new IDBFactory();
      const vieja = baseVersion2(indexedDB);
      await vieja.table('ingresos').bulkAdd([ingreso('i-1', 0, 'Efectivo')]);
      await vieja.table('gastosVariables').bulkAdd([gasto('g-1', 0, 'efectivo')]);
      vieja.close();

      expect(await conceptosMigrados(abrirNueva(indexedDB))).toEqual([
        'gasto:efectivo',
        'ingreso:Efectivo',
      ]);
    });

    it('RN-34: cada concepto migrado guarda su forma normalizada', async () => {
      const indexedDB = new IDBFactory();
      const vieja = baseVersion2(indexedDB);
      await vieja.table('gastosVariables').bulkAdd([gasto('g-1', 0, 'Verdulería Ñandú')]);
      vieja.close();

      const [concepto] = await abrirNueva(indexedDB).table('conceptos').toArray();
      expect(concepto).toEqual({
        tipo: 'gasto',
        normalizado: 'verduleria ñandu',
        texto: 'Verdulería Ñandú',
      });
    });

    it('DT-6: la migración no toca los movimientos', async () => {
      const indexedDB = new IDBFactory();
      const vieja = baseVersion2(indexedDB);
      await vieja.table('ingresos').bulkAdd([ingreso('i-1', 0, 'Sueldo')]);
      await vieja.table('gastosVariables').bulkAdd([gasto('g-1', 0, 'Uber')]);
      vieja.close();

      const nueva = abrirNueva(indexedDB);
      expect(await nueva.ingresos.toArray()).toEqual([ingreso('i-1', 0, 'Sueldo')]);
      expect(await nueva.gastosVariables.toArray()).toEqual([gasto('g-1', 0, 'Uber')]);
    });

    it('DT-6: una base de la versión 1 pasa por las dos migraciones', async () => {
      const indexedDB = new IDBFactory();
      const vieja = baseVersion1(indexedDB);
      const { categoria, ...sinCategoria } = gasto('g-1', 0, 'Uber');
      expect(categoria).toBe('Otros');
      await vieja.table('gastosVariables').bulkAdd([sinCategoria]);
      vieja.close();

      const nueva = abrirNueva(indexedDB);
      expect((await nueva.gastosVariables.get('g-1'))?.categoria).toBe('Otros');
      expect(await conceptosMigrados(nueva)).toEqual(['gasto:Uber']);
    });

    it('una base nueva arranca con el catálogo vacío', async () => {
      expect(await conceptosMigrados(abrirNueva(new IDBFactory()))).toEqual([]);
    });
  });

  describe('versión 4: plantilla de fijos y categoría de los fijos (H4.1, H4.3)', () => {
    /** Un fijo guardado en la versión 3, sin categoría. */
    const fijoSinCategoria = (id: string, orden: number, concepto: string) =>
      fijo(id, orden, concepto);

    it('la base abre en la versión 4, con la tabla plantilla en las transacciones del agregado (DT-26)', async () => {
      const db = abrirNueva(new IDBFactory());
      await db.open();
      expect(db.verno).toBe(4);
      expect(db.tables.map((t) => t.name)).toContain('plantilla');
      expect(db.tablas.map((t) => t.name)).toContain('plantilla');
    });

    it('la clave de la tabla plantilla es el id (PLANTILLA_ITEM, arquitectura §7.1)', async () => {
      const db = abrirNueva(new IDBFactory());
      await db.open();
      expect(db.table('plantilla').schema.primKey.keyPath).toBe('id');
    });

    it('una base nueva arranca con la plantilla vacía', async () => {
      expect(await abrirNueva(new IDBFactory()).table('plantilla').toArray()).toEqual([]);
    });

    it('RN-33, D-T3: los fijos guardados sin categoría pasan a "Otros"', async () => {
      const indexedDB = new IDBFactory();
      const vieja = baseVersion3(indexedDB);
      await vieja
        .table('gastosFijos')
        .bulkAdd([
          fijoSinCategoria('f-1', 0, 'Alquiler'),
          { ...fijoSinCategoria('f-2', 1, 'Colegio'), categoria: 'Educación' },
        ]);
      vieja.close();

      const nueva = abrirNueva(indexedDB);
      const fijos = await nueva.gastosFijos.orderBy('id').toArray();
      expect(fijos.map((f) => f.categoria)).toEqual(['Otros', 'Educación']);
    });

    it('DT-6: la migración no toca el resto de los datos de los fijos ni los demás movimientos', async () => {
      const indexedDB = new IDBFactory();
      const vieja = baseVersion3(indexedDB);
      await vieja.table('gastosFijos').bulkAdd([fijoSinCategoria('f-1', 0, 'Alquiler')]);
      await vieja.table('ingresos').bulkAdd([ingreso('i-1', 0, 'Sueldo')]);
      await vieja.table('gastosVariables').bulkAdd([gasto('g-1', 0, 'Uber')]);
      await vieja
        .table('conceptos')
        .bulkAdd([{ tipo: 'gasto', normalizado: 'uber', texto: 'Uber' }]);
      vieja.close();

      const nueva = abrirNueva(indexedDB);
      expect(await nueva.gastosFijos.toArray()).toEqual([
        { ...fijoSinCategoria('f-1', 0, 'Alquiler'), categoria: 'Otros' },
      ]);
      expect(await nueva.ingresos.toArray()).toEqual([ingreso('i-1', 0, 'Sueldo')]);
      expect(await nueva.gastosVariables.toArray()).toEqual([gasto('g-1', 0, 'Uber')]);
      expect(await conceptosMigrados(nueva)).toEqual(['gasto:Uber']);
      expect(await nueva.table('plantilla').toArray()).toEqual([]);
    });

    it('DT-6: una base de la versión 1 pasa por las tres migraciones', async () => {
      const indexedDB = new IDBFactory();
      const vieja = baseVersion1(indexedDB);
      const { categoria, ...sinCategoria } = gasto('g-1', 0, 'Uber');
      expect(categoria).toBe('Otros');
      await vieja.table('gastosVariables').bulkAdd([sinCategoria]);
      await vieja.table('gastosFijos').bulkAdd([fijoSinCategoria('f-1', 0, 'Alquiler')]);
      vieja.close();

      const nueva = abrirNueva(indexedDB);
      expect(nueva.verno).toBe(4);
      expect((await nueva.gastosVariables.get('g-1'))?.categoria).toBe('Otros');
      expect((await nueva.gastosFijos.get('f-1'))?.categoria).toBe('Otros');
      expect(await conceptosMigrados(nueva)).toEqual(['gasto:Alquiler', 'gasto:Uber']);
    });
  });
});
