import { CATEGORIA_POR_DEFECTO } from '../../../domain/catalogo/categoria';
import { TipoConcepto } from '../../../domain/catalogo/catalogo-conceptos';
import { Concepto } from '../../../domain/catalogo/concepto';
import Dexie, { DexieOptions, Table, Transaction } from 'dexie';
import { aRegistroConcepto, RegistroConcepto } from '../catalogo.registro';
import {
  RegistroGastoFijo,
  RegistroGastoVariable,
  RegistroIngreso,
  RegistroPeriodo,
} from '../periodo.registro';
import { RegistroItemPlantilla } from '../plantilla.registro';

/** Movimiento guardado con concepto, tal como lo lee la migración de la versión 3. */
interface ConConcepto {
  orden: number;
  concepto: string | null;
  creadoEn?: number;
}

/** T3: en el orden en que se cargaron (por `orden` y, en los gastos variables, por `creadoEn`). */
const enOrdenDeCarga = <T extends ConConcepto>(movimientos: T[]): T[] =>
  [...movimientos].sort((a, b) => a.orden - b.orden || (a.creadoEn ?? 0) - (b.creadoEn ?? 0));

/** RN-33: los movimientos guardados sin categoría pasan a "Otros" (DT-16 en los gastos, D-T3 en los fijos). */
const completarCategoria = (tx: Transaction, tabla: 'gastosVariables' | 'gastosFijos') =>
  tx
    .table<{ categoria?: string }>(tabla)
    .toCollection()
    .modify((movimiento) => {
      movimiento.categoria ??= CATEGORIA_POR_DEFECTO;
    });

/**
 * Versión 3 (H3.5, DT-6): pasa al catálogo los conceptos de los movimientos que ya existen.
 * Ingresos → catálogo de ingresos; gastos variables y después fijos → catálogo de gastos (RN-35).
 * Sin duplicados equivalentes: queda la escritura del primero que se cargó (T3). Si un gasto variable
 * y un fijo tienen el mismo concepto, gana la escritura del gasto variable.
 */
const migrarConceptos = async (tx: Transaction): Promise<void> => {
  const leer = async <T extends ConConcepto>(tabla: string) =>
    enOrdenDeCarga(await tx.table<T>(tabla).toArray());
  const fuentes: [TipoConcepto, ConConcepto[]][] = [
    ['ingreso', await leer<RegistroIngreso>('ingresos')],
    ['gasto', await leer<RegistroGastoVariable>('gastosVariables')],
    ['gasto', await leer<RegistroGastoFijo>('gastosFijos')],
  ];
  const conceptos = new Map<string, RegistroConcepto>();
  for (const [tipo, movimientos] of fuentes) {
    for (const { concepto } of movimientos) {
      if (concepto === null || concepto.trim() === '') continue;
      const registro = aRegistroConcepto(tipo, Concepto.crear(concepto));
      const clave = `${tipo}|${registro.normalizado}`;
      if (!conceptos.has(clave)) conceptos.set(clave, registro);
    }
  }
  await tx.table<RegistroConcepto>('conceptos').bulkAdd([...conceptos.values()]);
};

/**
 * Versión 5 (RN-28, N9): los períodos suman los datos del cierre, vacíos. No se inventan los de uno
 * que ya estuviera cerrado: ninguna versión anterior cierra períodos, y el mapper lo rechaza (T3).
 */
const completarCierre = (tx: Transaction) =>
  tx
    .table<Partial<RegistroPeriodo>>('periodos')
    .toCollection()
    .modify((periodo) => {
      periodo.resultadoCent ??= null;
      periodo.decision ??= null;
      periodo.ordenCierre ??= null;
    });

/**
 * Base IndexedDB de la app web (DT-2): las tablas de la arquitectura §7.1 como stores de Dexie.
 * Si una iteración cambia el esquema, agrega `version(n).upgrade(...)` (DT-6).
 */
export class MonthPlannerDb extends Dexie {
  // `declare`: Dexie crea las tablas; un campo de clase normal las pisaría con `undefined`.
  declare readonly periodos: Table<RegistroPeriodo, string>;
  declare readonly ingresos: Table<RegistroIngreso, string>;
  declare readonly gastosFijos: Table<RegistroGastoFijo, string>;
  declare readonly gastosVariables: Table<RegistroGastoVariable, string>;
  declare readonly conceptos: Table<RegistroConcepto, [string, string]>;
  declare readonly plantilla: Table<RegistroItemPlantilla, string>;

  constructor(nombre = 'month-planner', opciones?: DexieOptions) {
    super(nombre, opciones);
    this.version(1).stores({
      periodos: 'id, estado',
      ingresos: 'id, periodoId, [periodoId+fecha]',
      gastosFijos: 'id, periodoId',
      gastosVariables: 'id, periodoId, [periodoId+fecha]',
    });
    // Iteración 2: los gastos variables tienen categoría (RN-33). Los guardados sin ella pasan a "Otros".
    this.version(2).upgrade((tx) => completarCategoria(tx, 'gastosVariables'));
    // Iteración 3: catálogo de conceptos con la clave (tipo, normalizado) (RN-34 a RN-38).
    this.version(3).stores({ conceptos: '[tipo+normalizado], tipo' }).upgrade(migrarConceptos);
    // Iteración 4: plantilla de fijos (RN-07) y categoría de los fijos (RN-33).
    this.version(4)
      .stores({ plantilla: 'id' })
      .upgrade((tx) => completarCategoria(tx, 'gastosFijos'));
    // Iteración 6: resultado, decisión y orden de los períodos cerrados (RN-28, N9).
    this.version(5).upgrade(completarCierre);
  }

  /** Todas las tablas, para las transacciones que abarcan el agregado, el catálogo (T4) y la plantilla (DT-26). */
  get tablas(): Table[] {
    return [
      this.periodos,
      this.ingresos,
      this.gastosFijos,
      this.gastosVariables,
      this.conceptos,
      this.plantilla,
    ];
  }
}
