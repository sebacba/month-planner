import { aCategoria } from '../catalogo/categoria';
import { Concepto } from '../catalogo/concepto';
import { FechaLocal } from '../shared/fecha-local';
import { Monto } from '../shared/monto';
import { ReglaNegocioError } from '../shared/regla-negocio.error';
import { GastoFijo } from './gasto-fijo';
import { GastoVariable } from './gasto-variable';
import { Ingreso } from './ingreso';

/** RN-06: estado del período. Solo uno cerrado tiene fecha de cierre (ADR-12). */
export type EstadoPeriodo =
  { readonly tipo: 'abierto' } | { readonly tipo: 'cerrado'; readonly fechaCierre: FechaLocal };

export interface DatosPeriodo {
  id: string;
  inicio: FechaLocal;
  finEstimado: FechaLocal;
  arrastre: Monto;
  estado: EstadoPeriodo;
  ingresos: readonly Ingreso[];
  fijos: readonly GastoFijo[];
  gastos: readonly GastoVariable[];
}

export interface NuevoIngreso {
  id: string;
  fecha: FechaLocal;
  monto: Monto;
  concepto: string;
}

export interface NuevoGasto {
  id: string;
  fecha: FechaLocal;
  monto: Monto;
  /** Texto libre y opcional (RN-29): vacío o solo espacios equivale a sin concepto. */
  concepto: string | null;
  categoria: string;
  creadoEn: number;
}

/** Cambios de un gasto ya cargado (P05 en edición). */
export type CambiosGasto = Omit<NuevoGasto, 'id' | 'creadoEn'>;

/** Cambios de un ingreso ya cargado (P04 en edición). */
export type CambiosIngreso = Omit<NuevoIngreso, 'id'>;

/** Lo que hace falta para deshacer una eliminación (RN-31): el movimiento y su lugar en la lista. */
export interface Eliminado<T> {
  readonly movimiento: T;
  readonly posicion: number;
}

type TipoMovimiento = 'gasto' | 'ingreso';

const posicionDe = (lista: readonly { id: string }[], id: string, tipo: TipoMovimiento): number => {
  const posicion = lista.findIndex((m) => m.id === id);
  if (posicion < 0) throw new Error(`No existe el ${tipo} ${id}.`);
  return posicion;
};

const eliminarDe = <T extends { id: string }>(
  lista: T[],
  id: string,
  tipo: TipoMovimiento,
): Eliminado<T> => {
  const posicion = posicionDe(lista, id, tipo);
  const [movimiento] = lista.splice(posicion, 1) as [T];
  return { movimiento, posicion };
};

const restaurarEn = <T extends { id: string }>(
  lista: T[],
  { movimiento, posicion }: Eliminado<T>,
  tipo: TipoMovimiento,
): void => {
  if (lista.some((m) => m.id === movimiento.id)) {
    throw new Error(`El ${tipo} ${movimiento.id} ya está en el período.`);
  }
  lista.splice(posicion, 0, movimiento);
};

/** RN-29: en los gastos variables, el concepto es opcional. */
const conceptoOpcional = (texto: string | null): Concepto | null =>
  texto === null || texto.trim().length === 0 ? null : Concepto.crear(texto);

/**
 * Raíz del agregado (arquitectura §6.2): dueño de sus movimientos y única puerta para crearlos o modificarlos.
 * Valida las fechas contra su inicio y contra hoy, y bloquea los cambios si está cerrado.
 * Selecciona movimientos para el cálculo, pero no suma ni compara montos.
 */
export class Periodo {
  private readonly _ingresos: Ingreso[];
  private readonly _fijos: GastoFijo[];
  private readonly _gastos: GastoVariable[];

  private constructor(
    readonly id: string,
    readonly inicio: FechaLocal,
    readonly finEstimado: FechaLocal,
    readonly arrastre: Monto,
    readonly estado: EstadoPeriodo,
    movimientos: Pick<DatosPeriodo, 'ingresos' | 'fijos' | 'gastos'>,
  ) {
    this._ingresos = [...movimientos.ingresos];
    this._fijos = [...movimientos.fijos];
    this._gastos = [...movimientos.gastos];
  }

  /** RN-01: un período nuevo empieza abierto y sin movimientos. Lo usa `GeneradorPeriodo`. */
  static iniciar(datos: Pick<DatosPeriodo, 'id' | 'inicio' | 'finEstimado' | 'arrastre'>): Periodo {
    return Periodo.reconstituir({
      ...datos,
      estado: { tipo: 'abierto' },
      ingresos: [],
      fijos: [],
      gastos: [],
    });
  }

  /** Arma el agregado desde datos ya guardados (repositorios y builders de test). */
  static reconstituir(datos: DatosPeriodo): Periodo {
    return new Periodo(
      datos.id,
      datos.inicio,
      datos.finEstimado,
      datos.arrastre,
      datos.estado,
      datos,
    );
  }

  get ingresos(): readonly Ingreso[] {
    return Object.freeze([...this._ingresos]);
  }

  get fijos(): readonly GastoFijo[] {
    return Object.freeze([...this._fijos]);
  }

  get gastos(): readonly GastoVariable[] {
    return Object.freeze([...this._gastos]);
  }

  estaAbierto(): boolean {
    return this.estado.tipo === 'abierto';
  }

  /** RN-45: "Período del <inicio> al <fin>", con el fin estimado si está abierto o la fecha de cierre si está cerrado. */
  nombre(): string {
    const fin = this.estado.tipo === 'cerrado' ? this.estado.fechaCierre : this.finEstimado;
    return `Período del ${this.inicio.ddmm()} al ${fin.ddmm()}`;
  }

  /** F04: valida en el orden del formulario (monto, concepto y fecha). */
  registrarIngreso(datos: NuevoIngreso, hoy: FechaLocal): Ingreso {
    this.verificarAbierto();
    const ingreso = this.armarIngreso(datos.id, datos, hoy);
    this._ingresos.push(ingreso);
    return ingreso;
  }

  /** RN-17: corrige un ingreso; conserva su id y su lugar. Valida igual que al registrarlo. */
  editarIngreso(id: string, cambios: CambiosIngreso, hoy: FechaLocal): Ingreso {
    this.verificarAbierto();
    const posicion = posicionDe(this._ingresos, id, 'ingreso');
    const ingreso = this.armarIngreso(id, cambios, hoy);
    this._ingresos[posicion] = ingreso;
    return ingreso;
  }

  /** RN-31: saca el ingreso y devuelve lo necesario para deshacer. */
  eliminarIngreso(id: string): Eliminado<Ingreso> {
    this.verificarAbierto();
    return eliminarDe(this._ingresos, id, 'ingreso');
  }

  /** RN-31: deshace la eliminación de un ingreso, en su lugar original. */
  restaurarIngreso(eliminado: Eliminado<Ingreso>): void {
    this.verificarAbierto();
    restaurarEn(this._ingresos, eliminado, 'ingreso');
  }

  /** F05: valida en el orden del formulario (monto, concepto, categoría y fecha). */
  registrarGasto(datos: NuevoGasto, hoy: FechaLocal): GastoVariable {
    this.verificarAbierto();
    const gasto = this.armarGasto(datos.id, datos.creadoEn, datos, hoy);
    this._gastos.push(gasto);
    return gasto;
  }

  /** RN-17: corrige un gasto; conserva su id, su momento de carga y su lugar. */
  editarGasto(id: string, cambios: CambiosGasto, hoy: FechaLocal): GastoVariable {
    this.verificarAbierto();
    const posicion = posicionDe(this._gastos, id, 'gasto');
    const anterior = this._gastos[posicion] as GastoVariable;
    const gasto = this.armarGasto(id, anterior.creadoEn, cambios, hoy);
    this._gastos[posicion] = gasto;
    return gasto;
  }

  /** RN-31: saca el gasto y devuelve lo necesario para deshacer. */
  eliminarGasto(id: string): Eliminado<GastoVariable> {
    this.verificarAbierto();
    return eliminarDe(this._gastos, id, 'gasto');
  }

  /** RN-31: deshace la eliminación de un gasto, en su lugar original. */
  restaurarGasto(eliminado: Eliminado<GastoVariable>): void {
    this.verificarAbierto();
    restaurarEn(this._gastos, eliminado, 'gasto');
  }

  /** I(≤D). */
  ingresosHasta(d: FechaLocal): readonly Ingreso[] {
    return this._ingresos.filter((i) => !i.fecha.esPosteriorA(d));
  }

  /** V(<D). */
  gastosAntesDe(d: FechaLocal): readonly GastoVariable[] {
    return this._gastos.filter((g) => g.fecha.esAnteriorA(d));
  }

  /** V(D). */
  gastosDel(d: FechaLocal): readonly GastoVariable[] {
    return this._gastos.filter((g) => g.fecha.equivaleA(d));
  }

  /** RN-41: el aviso "Cargá tus ingresos del mes" se muestra mientras no haya ingresos. */
  tieneIngresos(): boolean {
    return this._ingresos.length > 0;
  }

  /** RN-14, RN-29, RN-39, RN-03, RN-04: arma un ingreso válido, en el orden del formulario. */
  private armarIngreso(id: string, datos: CambiosIngreso, hoy: FechaLocal): Ingreso {
    Ingreso.verificarMonto(datos.monto);
    if (datos.concepto.trim().length === 0) {
      throw new ReglaNegocioError('RN-29', 'Escribí un concepto, por ejemplo «Sueldo».');
    }
    const concepto = Concepto.crear(datos.concepto);
    this.verificarFecha(datos.fecha, hoy);
    return Ingreso.crear({ id, fecha: datos.fecha, monto: datos.monto, concepto });
  }

  /** RN-15, RN-29, RN-39, RN-32, RN-33, RN-03, RN-04: arma un gasto válido, en el orden del formulario. */
  private armarGasto(
    id: string,
    creadoEn: number,
    datos: CambiosGasto,
    hoy: FechaLocal,
  ): GastoVariable {
    GastoVariable.verificarMonto(datos.monto);
    const concepto = conceptoOpcional(datos.concepto);
    const categoria = aCategoria(datos.categoria);
    this.verificarFecha(datos.fecha, hoy);
    return GastoVariable.crear({
      id,
      fecha: datos.fecha,
      monto: datos.monto,
      concepto,
      categoria,
      creadoEn,
    });
  }

  /** RN-05: un período cerrado es de solo lectura. */
  private verificarAbierto(): void {
    if (!this.estaAbierto()) {
      throw new ReglaNegocioError(
        'RN-05',
        'El período está cerrado: no se pueden cargar movimientos.',
      );
    }
  }

  /** RN-03 y RN-04: la fecha de un movimiento está entre el inicio del período y hoy. */
  private verificarFecha(fecha: FechaLocal, hoy: FechaLocal): void {
    const mensaje = `La fecha tiene que estar entre el ${this.inicio.ddmm()} y el ${hoy.ddmm()}.`;
    if (fecha.esAnteriorA(this.inicio)) throw new ReglaNegocioError('RN-03', mensaje);
    if (fecha.esPosteriorA(hoy)) throw new ReglaNegocioError('RN-04', mensaje);
  }
}
