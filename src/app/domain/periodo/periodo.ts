import { DecisionSaldo } from '../calculo/formulas/cierre';
import { aCategoria } from '../catalogo/categoria';
import { Concepto } from '../catalogo/concepto';
import { FechaLocal } from '../shared/fecha-local';
import { Monto } from '../shared/monto';
import { ReglaNegocioError } from '../shared/regla-negocio.error';
import { GastoFijo } from './gasto-fijo';
import { GastoVariable } from './gasto-variable';
import { Ingreso } from './ingreso';

/** RN-06: estado del período. Solo uno cerrado tiene los datos del cierre (ADR-12). */
export type EstadoPeriodo =
  | { readonly tipo: 'abierto' }
  | {
      readonly tipo: 'cerrado';
      readonly fechaCierre: FechaLocal;
      /** RN-28; puede ser negativo. */
      readonly resultado: Monto;
      readonly decision: DecisionSaldo;
      /** N9: 1, 2, 3… El mayor es el último que se cerró. */
      readonly orden: number;
    };

/** Datos para cerrar el período (P13). El resultado llega calculado (RN-28). */
export interface DatosCierre {
  fecha: FechaLocal;
  resultado: Monto;
  decision: DecisionSaldo;
  orden: number;
  /** Casilla "Cerrar esos fijos con su monto estimado" (RN-27). */
  fijosAlEstimado: boolean;
  /** Casilla "Sí, quiero cerrar el período" (RN-26). */
  confirmado: boolean;
}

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

/** Gasto fijo agregado durante el período (P09, F02). La fecha de alta es hoy (RN-08). */
export interface NuevoFijo {
  id: string;
  /** Obligatorio (RN-29). */
  concepto: string;
  categoria: string;
  /** `null` si el campo quedó vacío (RN-11: "Ingresá el monto estimado (puede ser cero)."). */
  estimado: Monto | null;
}

/** Pago de un fijo (RN-10): monto real y fecha de pago. */
export interface PagoFijo {
  real: Monto;
  fecha: FechaLocal;
}

/**
 * «Guardar» de P08 (D-T1): el estimado y, si se cargó, el pago. Sin pago, el fijo vuelve a pendiente
 * (RN-10); con pago, queda pagado (y si ya lo estaba, se corrige el pago).
 */
export interface CambiosFijo {
  /** `null` si el campo quedó vacío. */
  estimado: Monto | null;
  pago: PagoFijo | null;
}

/** Lo que hace falta para deshacer una eliminación (RN-31): el movimiento y su lugar en la lista. */
export interface Eliminado<T> {
  readonly movimiento: T;
  readonly posicion: number;
}

const MENSAJE_SIN_MOVIMIENTOS = 'El período está cerrado: no se pueden cargar movimientos.';

type TipoMovimiento = 'gasto' | 'ingreso' | 'fijo';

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

/** RN-11: el estimado de un fijo no puede quedar vacío ni ser negativo (sí puede ser cero). */
const estimadoObligatorio = (estimado: Monto | null): Monto => {
  if (estimado === null) {
    throw new ReglaNegocioError('RN-11', 'Ingresá el monto estimado (puede ser cero).');
  }
  GastoFijo.verificarEstimado(estimado);
  return estimado;
};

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
    private _finEstimado: FechaLocal,
    readonly arrastre: Monto,
    private _estado: EstadoPeriodo,
    movimientos: Pick<DatosPeriodo, 'ingresos' | 'fijos' | 'gastos'>,
  ) {
    this._ingresos = [...movimientos.ingresos];
    this._fijos = [...movimientos.fijos];
    this._gastos = [...movimientos.gastos];
  }

  /**
   * RN-01: un período nuevo empieza abierto, sin ingresos ni gastos, y con los fijos que le pasa
   * `GeneradorPeriodo` desde la plantilla (RN-07).
   */
  static iniciar(
    datos: Pick<DatosPeriodo, 'id' | 'inicio' | 'finEstimado' | 'arrastre'> & {
      fijos?: readonly GastoFijo[];
    },
  ): Periodo {
    return Periodo.reconstituir({
      ...datos,
      estado: { tipo: 'abierto' },
      ingresos: [],
      fijos: datos.fijos ?? [],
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

  /** RN-06: cambia solo con `cerrar` y `reiniciar`. */
  get estado(): EstadoPeriodo {
    return this._estado;
  }

  /** RN-42: último día hasta el que se reparte el presupuesto. */
  get finEstimado(): FechaLocal {
    return this._finEstimado;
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

  /** P12 (RN-42): la fecha tiene que ser hoy o posterior. `null` si el campo quedó vacío o incompleto. */
  cambiarFinEstimado(fecha: FechaLocal | null, hoy: FechaLocal): void {
    this.verificarAbierto('El período está cerrado: no se puede cambiar el fin estimado.');
    if (fecha === null || fecha.esAnteriorA(hoy)) {
      throw new ReglaNegocioError(
        'RN-42',
        `Elegí una fecha desde hoy, ${hoy.ddmm()}, en adelante.`,
      );
    }
    this._finEstimado = fecha;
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

  /** P09 (F02): agrega un fijo pendiente con fecha de alta hoy (RN-08), en el orden del formulario. */
  agregarFijo(datos: NuevoFijo, hoy: FechaLocal): GastoFijo {
    this.verificarAbierto();
    if (datos.concepto.trim().length === 0) {
      throw new ReglaNegocioError('RN-29', 'Escribí un concepto para el gasto fijo.');
    }
    const fijo = GastoFijo.crear({
      id: datos.id,
      concepto: Concepto.crear(datos.concepto),
      estimado: estimadoObligatorio(datos.estimado),
      categoria: aCategoria(datos.categoria),
      fechaAlta: hoy,
    });
    this._fijos.push(fijo);
    return fijo;
  }

  /** «Guardar» de P08 (D-T1, RN-09 a RN-11, RN-03, RN-04): cambia el estimado y paga, corrige o revierte. */
  editarFijo(id: string, cambios: CambiosFijo, hoy: FechaLocal): GastoFijo {
    this.verificarAbierto();
    const posicion = posicionDe(this._fijos, id, 'fijo');
    // Se edita una copia, que reemplaza al fijo recién al final: si algo falla, no cambia nada.
    const fijo = GastoFijo.reconstituir(this._fijos[posicion] as GastoFijo);
    fijo.cambiarEstimado(estimadoObligatorio(cambios.estimado));
    if (fijo.estado.tipo === 'pagado') fijo.revertir();
    if (cambios.pago !== null) {
      fijo.pagar(cambios.pago.fecha, cambios.pago.real);
      this.verificarFecha(cambios.pago.fecha, hoy, 'La fecha de pago');
    }
    this._fijos[posicion] = fijo;
    return fijo;
  }

  /** «Omitir este mes» (RN-09, D-N1): solo un fijo pendiente. */
  omitirFijo(id: string): GastoFijo {
    this.verificarAbierto();
    const fijo = this.fijoPorId(id);
    fijo.omitir();
    return fijo;
  }

  /**
   * «Incluir este mes» y «Deshacer» del omitir (RN-09): el fijo omitido vuelve a pendiente.
   * Si ya no está omitido, no cambia: un «Deshacer» tardío no puede borrar un pago.
   */
  revertirFijo(id: string): GastoFijo {
    this.verificarAbierto();
    const fijo = this.fijoPorId(id);
    if (fijo.estado.tipo !== 'omitido') {
      throw new ReglaNegocioError('RN-09', 'Solo se puede volver a incluir un gasto fijo omitido.');
    }
    fijo.revertir();
    return fijo;
  }

  /** RN-27: los fijos pendientes, también con estimado cero. */
  fijosSinReal(): readonly GastoFijo[] {
    return this._fijos.filter((f) => f.estado.tipo === 'pendiente');
  }

  /**
   * P13 (RN-26 a RN-28): cierra el período. Valida en el orden de la hoja y, si algo falla, no cambia nada.
   * Los fijos sin monto real siguen pendientes y se computan al estimado (RN-12, N4).
   */
  cerrar(datos: DatosCierre): void {
    if (!this.estaAbierto()) throw new ReglaNegocioError('RN-06', 'El período ya está cerrado.');
    const sinReal = this.fijosSinReal().length;
    if (sinReal > 0 && !datos.fijosAlEstimado) {
      throw new ReglaNegocioError(
        'RN-27',
        sinReal === 1
          ? 'Cargá el monto real de ese fijo o confirmá que se cierre con el estimado.'
          : 'Cargá el monto real de esos fijos o confirmá que se cierren con el estimado.',
      );
    }
    if (!datos.confirmado) {
      throw new ReglaNegocioError('RN-26', 'Marcá la confirmación para cerrar el período.');
    }
    this._estado = {
      tipo: 'cerrado',
      fechaCierre: datos.fecha,
      resultado: datos.resultado,
      decision: datos.decision,
      orden: datos.orden,
    };
  }

  /** RN-44: vuelve a abrir el período y borra los datos del cierre. */
  reiniciar(): void {
    if (this.estaAbierto()) throw new ReglaNegocioError('RN-06', 'El período ya está abierto.');
    this._estado = { tipo: 'abierto' };
  }

  /** Un fijo del período. Si no existe, es un error de programación, no una regla de negocio. */
  fijoPorId(id: string): GastoFijo {
    return this._fijos[posicionDe(this._fijos, id, 'fijo')] as GastoFijo;
  }

  /** RN-41: el aviso "Cargá tus gastos fijos del mes" se muestra mientras no haya ningún fijo. */
  tieneFijos(): boolean {
    return this._fijos.length > 0;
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
  private verificarAbierto(mensaje = MENSAJE_SIN_MOVIMIENTOS): void {
    if (!this.estaAbierto()) throw new ReglaNegocioError('RN-05', mensaje);
  }

  /** RN-03 y RN-04: la fecha de un movimiento está entre el inicio del período y hoy. */
  private verificarFecha(fecha: FechaLocal, hoy: FechaLocal, campo = 'La fecha'): void {
    const mensaje = `${campo} tiene que estar entre el ${this.inicio.ddmm()} y el ${hoy.ddmm()}.`;
    if (fecha.esAnteriorA(this.inicio)) throw new ReglaNegocioError('RN-03', mensaje);
    if (fecha.esPosteriorA(hoy)) throw new ReglaNegocioError('RN-04', mensaje);
  }
}
