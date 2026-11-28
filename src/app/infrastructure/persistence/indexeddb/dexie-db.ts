import { CATEGORIA_POR_DEFECTO } from '../../../domain/catalogo/categoria';
import Dexie, { DexieOptions, Table } from 'dexie';
import {
  RegistroGastoFijo,
  RegistroGastoVariable,
  RegistroIngreso,
  RegistroPeriodo,
} from '../periodo.registro';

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

  constructor(nombre = 'month-planner', opciones?: DexieOptions) {
    super(nombre, opciones);
    this.version(1).stores({
      periodos: 'id, estado',
      ingresos: 'id, periodoId, [periodoId+fecha]',
      gastosFijos: 'id, periodoId',
      gastosVariables: 'id, periodoId, [periodoId+fecha]',
    });
    // Iteración 2: los gastos variables tienen categoría (RN-33). Los guardados sin ella pasan a "Otros".
    this.version(2).upgrade((tx) =>
      tx
        .table<Partial<RegistroGastoVariable>>('gastosVariables')
        .toCollection()
        .modify((gasto) => {
          gasto.categoria ??= CATEGORIA_POR_DEFECTO;
        }),
    );
  }

  /** Todas las tablas, para las transacciones que abarcan el agregado completo. */
  get tablas(): Table[] {
    return [this.periodos, this.ingresos, this.gastosFijos, this.gastosVariables];
  }
}
