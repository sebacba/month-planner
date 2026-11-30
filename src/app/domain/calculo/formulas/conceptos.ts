/** RN-36: cantidad máxima de sugerencias que se muestran. */
export const MAXIMO_SUGERENCIAS = 5;

/** Un concepto del catálogo con su forma normalizada (RN-34) y su cantidad de usos. */
export interface ConceptoConUsos {
  readonly texto: string;
  readonly normalizado: string;
  readonly usos: number;
}

export const FormulasConceptos = {
  /** RN-36: cantidad de usos de cada concepto, a partir de los conceptos normalizados de los movimientos. */
  contarUsos(normalizados: readonly string[]): ReadonlyMap<string, number> {
    const usos = new Map<string, number>();
    for (const normalizado of normalizados) usos.set(normalizado, (usos.get(normalizado) ?? 0) + 1);
    return usos;
  },

  /**
   * RN-35, RN-36: los conceptos que contienen el texto buscado (ya normalizado), primero los que
   * empiezan con él; en cada grupo, de más a menos usos y, si empatan, por orden alfabético. Como máximo 5.
   */
  sugerencias<T extends ConceptoConUsos>(conceptos: readonly T[], buscado: string): readonly T[] {
    if (buscado === '') return [];
    const empieza = (c: ConceptoConUsos) => (c.normalizado.startsWith(buscado) ? 0 : 1);
    return conceptos
      .filter((c) => c.normalizado.includes(buscado))
      .sort(
        (a, b) =>
          empieza(a) - empieza(b) ||
          b.usos - a.usos ||
          a.normalizado.localeCompare(b.normalizado, 'es'),
      )
      .slice(0, MAXIMO_SUGERENCIAS);
  },
};
