import { Categoria, CATEGORIAS } from '../catalogo/categoria';
import { GastoFijo } from '../periodo/gasto-fijo';
import { GastoVariable } from '../periodo/gasto-variable';
import { Periodo } from '../periodo/periodo';
import { FechaLocal } from '../shared/fecha-local';
import { Formulas } from './formulas';

/** Gastos variables de una categoría (P13), en centavos. */
export interface CategoriaCierre {
  readonly categoria: Categoria;
  readonly total: number;
  /** Largo de la barra, de 0 a 1: la categoría con más gasto vale 1. */
  readonly proporcion: number;
  /** RN-40, segundo nivel, de mayor a menor. `null`: gastos sin concepto. */
  readonly conceptos: readonly { readonly concepto: string | null; readonly total: number }[];
}

/** Resumen del período para cerrarlo (P13, RN-28). Montos en centavos. */
export interface ResumenCierre {
  readonly arrastre: number;
  readonly ingresos: number;
  /** Comprometidos al cierre (RN-12). */
  readonly fijos: number;
  /** Suma de los estimados de los fijos no omitidos. */
  readonly fijosEstimado: number;
  readonly variables: number;
  readonly resultado: number;
  /** De mayor a menor; solo las que tienen gastos. */
  readonly categorias: readonly CategoriaCierre[];
  /** RN-27: fijos sin monto real y la suma de sus estimados. */
  readonly sinReal: { readonly fijos: readonly GastoFijo[]; readonly estimado: number };
}

const total = (movimientos: readonly { monto: { centavos: number } }[]): number =>
  Formulas.suma(movimientos.map((m) => m.monto.centavos));

/** De mayor a menor. Con el mismo total, queda el orden en que llegan. */
const deMayorAMenor = <T extends { total: number }>(grupos: readonly T[]): T[] =>
  [...grupos].sort((a, b) => b.total - a.total);

/** RN-40, segundo nivel: junta los conceptos equivalentes (RN-34) con la primera escritura cargada. */
const porConcepto = (gastos: readonly GastoVariable[]): CategoriaCierre['conceptos'] => {
  const claves = [...new Set(gastos.map((g) => g.concepto?.normalizado))];
  return deMayorAMenor(
    claves.map((clave) => {
      const delConcepto = gastos.filter((g) => g.concepto?.normalizado === clave);
      return { concepto: delConcepto[0]?.concepto?.texto ?? null, total: total(delConcepto) };
    }),
  );
};

/** RN-40, primer nivel: solo las categorías con gastos. */
const porCategoria = (gastos: readonly GastoVariable[]): CategoriaCierre[] => {
  const grupos = deMayorAMenor(
    CATEGORIAS.map((categoria) => {
      const propios = gastos.filter((g) => g.categoria === categoria);
      return { categoria, total: total(propios), conceptos: porConcepto(propios) };
    }).filter((g) => g.conceptos.length > 0),
  );
  const mayor = grupos[0]?.total ?? 0;
  return grupos.map((g) => ({ ...g, proporcion: Formulas.proporcionCategoria(g.total, mayor) }));
};

/**
 * Servicio de dominio del cierre (F09): junta los términos desde el `Periodo` y llama a `Formulas`.
 * No hace cuentas propias.
 */
export const CalculadoraCierre = {
  resumir(p: Periodo, hoy: FechaLocal): ResumenCierre {
    const fijos = p.fijos.map((f) => f.comoTerminos());
    const terminos = {
      arrastre: p.arrastre.centavos,
      ingresos: total(p.ingresos),
      fijos: Formulas.fijosComprometidos(fijos, hoy),
      variables: total(p.gastos),
    };
    const sinReal = p.fijosSinReal();
    return {
      ...terminos,
      fijosEstimado: Formulas.totalesFijos(fijos).estimado,
      resultado: Formulas.resultadoPeriodo(terminos),
      categorias: porCategoria(p.gastos),
      sinReal: {
        fijos: sinReal,
        estimado: Formulas.totalesFijos(sinReal.map((f) => f.comoTerminos())).estimado,
      },
    };
  },
};
