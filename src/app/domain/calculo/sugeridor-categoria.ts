import { Categoria, CATEGORIA_POR_DEFECTO } from '../catalogo/categoria';
import { GastoVariable } from '../periodo/gasto-variable';
import { normalizarTexto } from '../shared/texto-normalizado';

/** RN-16 (decisión 3): el gasto con la fecha más reciente; si empatan, el cargado último. */
const esMasReciente = (a: GastoVariable, b: GastoVariable): boolean =>
  a.fecha.esPosteriorA(b.fecha) || (a.fecha.equivaleA(b.fecha) && a.creadoEn > b.creadoEn);

/**
 * Servicio de dominio de RN-16: la última categoría usada con un concepto (comparado por
 * equivalencia, RN-34). Si el concepto es nuevo o no se indicó, "Otros".
 */
export const SugeridorCategoria = {
  sugerir(concepto: string | null, gastos: readonly GastoVariable[]): Categoria {
    const buscado = normalizarTexto(concepto ?? '');
    if (buscado === '') return CATEGORIA_POR_DEFECTO;
    let ultimo: GastoVariable | null = null;
    for (const gasto of gastos) {
      if (gasto.concepto?.normalizado !== buscado) continue;
      if (ultimo === null || esMasReciente(gasto, ultimo)) ultimo = gasto;
    }
    return ultimo?.categoria ?? CATEGORIA_POR_DEFECTO;
  },
};
