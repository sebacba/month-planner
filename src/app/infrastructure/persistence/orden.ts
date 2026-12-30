/** Los registros en su orden de carga (columna `orden`, arquitectura §7.1). */
export const porOrden = <T extends { orden: number }>(registros: readonly T[]): T[] =>
  [...registros].sort((a, b) => a.orden - b.orden);

/** N9: del último cerrado al primero. No usa la fecha: puede haber dos cierres el mismo día. */
export const porOrdenDeCierre = (
  a: { ordenCierre: number | null },
  b: { ordenCierre: number | null },
): number => (b.ordenCierre ?? 0) - (a.ordenCierre ?? 0);
