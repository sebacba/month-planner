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
    Ingreso.verificarMonto(datos.monto);
    if (datos.concepto.trim().length === 0) {
      throw new ReglaNegocioError('RN-29', 'Escribí un concepto, por ejemplo «Sueldo».');
    }
    const concepto = Concepto.crear(datos.concepto);
    this.verificarFecha(datos.fecha, hoy);
    const ingreso = Ingreso.crear({ ...datos, concepto });
    this._ingresos.push(ingreso);
    return ingreso;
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
