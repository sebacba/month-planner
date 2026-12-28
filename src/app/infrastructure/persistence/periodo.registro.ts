import { aCategoria } from '../../domain/catalogo/categoria';
import { Concepto } from '../../domain/catalogo/concepto';
import { EstadoFijo } from '../../domain/periodo/estado-fijo';
import { GastoFijo } from '../../domain/periodo/gasto-fijo';
import { GastoVariable } from '../../domain/periodo/gasto-variable';
import { Ingreso } from '../../domain/periodo/ingreso';
import { EstadoPeriodo, Periodo } from '../../domain/periodo/periodo';
import { FechaLocal } from '../../domain/shared/fecha-local';
import { Monto } from '../../domain/shared/monto';
import { porOrden } from './orden';

/**
 * Registros planos del agregado `Periodo`, con las tablas de la arquitectura §7.1:
 * montos en centavos, fechas ISO y ningún dato calculado (RN-17).
 * Los usan los repositorios en memoria y Dexie (y, con su propio mapper, SQLite en la iteración 7).
 */
export interface RegistroPeriodo {
  id: string;
  inicio: string;
  finEstimado: string;
  estado: 'abierto' | 'cerrado';
  fechaCierre: string | null;
  arrastreCent: number;
}

interface RegistroHijo {
  id: string;
  periodoId: string;
  /** Orden de carga dentro del período. */
  orden: number;
}

export interface RegistroIngreso extends RegistroHijo {
  fecha: string;
  concepto: string;
  montoCent: number;
}

export interface RegistroGastoFijo extends RegistroHijo {
  concepto: string;
  /** RN-33. Los guardados antes de la versión 4 de Dexie pasan a "Otros" (D-T3). */
  categoria: string;
  estimadoCent: number;
  estado: EstadoFijo['tipo'];
  realCent: number | null;
  fechaPago: string | null;
  fechaAlta: string;
}

export interface RegistroGastoVariable extends RegistroHijo {
  fecha: string;
  concepto: string | null;
  categoria: string;
  montoCent: number;
  creadoEn: number;
}

export interface RegistroPeriodoCompleto {
  periodo: RegistroPeriodo;
  ingresos: RegistroIngreso[];
  fijos: RegistroGastoFijo[];
  gastos: RegistroGastoVariable[];
}

export const aRegistro = (p: Periodo): RegistroPeriodoCompleto => {
  const hijo = (id: string, orden: number): RegistroHijo => ({ id, periodoId: p.id, orden });
  return {
    periodo: {
      id: p.id,
      inicio: p.inicio.iso,
      finEstimado: p.finEstimado.iso,
      estado: p.estado.tipo,
      fechaCierre: p.estado.tipo === 'cerrado' ? p.estado.fechaCierre.iso : null,
      arrastreCent: p.arrastre.centavos,
    },
    ingresos: p.ingresos.map((i, orden) => ({
      ...hijo(i.id, orden),
      fecha: i.fecha.iso,
      concepto: i.concepto.texto,
      montoCent: i.monto.centavos,
    })),
    fijos: p.fijos.map((f, orden) => ({
      ...hijo(f.id, orden),
      concepto: f.concepto.texto,
      categoria: f.categoria,
      estimadoCent: f.estimado.centavos,
      estado: f.estado.tipo,
      realCent: f.estado.tipo === 'pagado' ? f.estado.real.centavos : null,
      fechaPago: f.estado.tipo === 'pagado' ? f.estado.fechaPago.iso : null,
      fechaAlta: f.fechaAlta.iso,
    })),
    gastos: p.gastos.map((g, orden) => ({
      ...hijo(g.id, orden),
      fecha: g.fecha.iso,
      concepto: g.concepto?.texto ?? null,
      categoria: g.categoria,
      montoCent: g.monto.centavos,
      creadoEn: g.creadoEn,
    })),
  };
};

const estadoPeriodo = (r: RegistroPeriodo): EstadoPeriodo => {
  if (r.estado === 'abierto') return { tipo: 'abierto' };
  if (r.fechaCierre === null) {
    throw new Error(`Registro inválido: el período ${r.id} está cerrado sin fecha de cierre.`);
  }
  return { tipo: 'cerrado', fechaCierre: FechaLocal.de(r.fechaCierre) };
};

/** ADR-12: arma la variante del estado y rechaza combinaciones inválidas. */
const estadoFijo = (r: RegistroGastoFijo): EstadoFijo => {
  if (r.estado !== 'pagado') return { tipo: r.estado };
  if (r.realCent === null || r.fechaPago === null) {
    throw new Error(
      `Registro inválido: el fijo ${r.id} está pagado sin monto real o sin fecha de pago.`,
    );
  }
  return {
    tipo: 'pagado',
    real: Monto.deCentavos(r.realCent),
    fechaPago: FechaLocal.de(r.fechaPago),
  };
};

export const desdeRegistro = (r: RegistroPeriodoCompleto): Periodo =>
  Periodo.reconstituir({
    id: r.periodo.id,
    inicio: FechaLocal.de(r.periodo.inicio),
    finEstimado: FechaLocal.de(r.periodo.finEstimado),
    arrastre: Monto.deCentavos(r.periodo.arrastreCent),
    estado: estadoPeriodo(r.periodo),
    ingresos: porOrden(r.ingresos).map((i) =>
      Ingreso.crear({
        id: i.id,
        fecha: FechaLocal.de(i.fecha),
        concepto: Concepto.crear(i.concepto),
        monto: Monto.deCentavos(i.montoCent),
      }),
    ),
    fijos: porOrden(r.fijos).map((f) =>
      GastoFijo.reconstituir({
        id: f.id,
        concepto: Concepto.crear(f.concepto),
        categoria: aCategoria(f.categoria),
        estimado: Monto.deCentavos(f.estimadoCent),
        fechaAlta: FechaLocal.de(f.fechaAlta),
        estado: estadoFijo(f),
      }),
    ),
    gastos: porOrden(r.gastos).map((g) =>
      GastoVariable.crear({
        id: g.id,
        fecha: FechaLocal.de(g.fecha),
        concepto: g.concepto === null ? null : Concepto.crear(g.concepto),
        categoria: aCategoria(g.categoria),
        monto: Monto.deCentavos(g.montoCent),
        creadoEn: g.creadoEn,
      }),
    ),
  });
