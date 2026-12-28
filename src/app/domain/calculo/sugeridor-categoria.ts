import { Categoria, CATEGORIA_POR_DEFECTO } from '../catalogo/categoria';
import { Concepto } from '../catalogo/concepto';
import { GastoFijo } from '../periodo/gasto-fijo';
import { GastoVariable } from '../periodo/gasto-variable';
import { normalizarTexto } from '../shared/texto-normalizado';

/** RN-16 (decisión 3): el gasto con la fecha más reciente; si empatan, el cargado último. */
const esGastoMasReciente = (a: GastoVariable, b: GastoVariable): boolean =>
  a.fecha.esPosteriorA(b.fecha) || (a.fecha.equivaleA(b.fecha) && a.creadoEn > b.creadoEn);

/** D-N2: el fijo con la fecha de alta más reciente; si empatan, el que viene después en la lista. */
const esFijoMasReciente = (a: GastoFijo, b: GastoFijo): boolean =>
  !a.fechaAlta.esAnteriorA(b.fechaAlta);

/**
 * La categoría del movimiento más reciente con ese concepto (comparado por equivalencia, RN-34),
 * o `null` si no hay ninguno o no se indicó un concepto.
 */
const ultimaCategoria = <T extends { concepto: Concepto | null; categoria: Categoria }>(
  concepto: string | null,
  movimientos: readonly T[],
  esMasReciente: (a: T, b: T) => boolean,
): Categoria | null => {
  const buscado = normalizarTexto(concepto ?? '');
  if (buscado === '') return null;
  let ultimo: T | null = null;
  for (const movimiento of movimientos) {
    if (movimiento.concepto?.normalizado !== buscado) continue;
    if (ultimo === null || esMasReciente(movimiento, ultimo)) ultimo = movimiento;
  }
  return ultimo?.categoria ?? null;
};

/**
 * Servicio de dominio que propone la categoría de un concepto según su historial:
 * en los gastos variables (P05), RN-16; en los fijos (P09), D-N2.
 */
export const SugeridorCategoria = {
  /** RN-16: la última categoría usada con el concepto. Si es nuevo o no se indicó, "Otros". */
  sugerir(concepto: string | null, gastos: readonly GastoVariable[]): Categoria {
    return ultimaCategoria(concepto, gastos, esGastoMasReciente) ?? CATEGORIA_POR_DEFECTO;
  },

  /**
   * P09 (D-N2): la categoría del fijo más reciente con ese concepto (por fecha de alta y, si empatan,
   * el último de la lista, que llega en orden de carga); si no hay, la de RN-16 (último gasto variable);
   * si tampoco (o sin concepto), `null`: no hay historial y P09 deja la categoría que ya está elegida.
   */
  sugerirParaFijo(
    concepto: string | null,
    fijos: readonly GastoFijo[],
    gastos: readonly GastoVariable[],
  ): Categoria | null {
    return (
      ultimaCategoria(concepto, fijos, esFijoMasReciente) ??
      ultimaCategoria(concepto, gastos, esGastoMasReciente)
    );
  },
};
