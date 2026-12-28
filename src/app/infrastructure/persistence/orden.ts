/** Los registros en su orden de carga (columna `orden`, arquitectura §7.1). */
export const porOrden = <T extends { orden: number }>(registros: readonly T[]): T[] =>
  [...registros].sort((a, b) => a.orden - b.orden);
