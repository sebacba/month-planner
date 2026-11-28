/** Datos de un ingreso nuevo, tal como llegan de la UI (P04). */
export interface NuevoIngresoDto {
  /** Monto en centavos. */
  monto: number;
  concepto: string;
  /** Fecha ISO `AAAA-MM-DD`. Si no se indica, es hoy. */
  fecha?: string;
}

/** Corrección de un ingreso ya cargado (P04 en edición): la fecha se indica siempre. */
export type EdicionIngresoDto = NuevoIngresoDto & { fecha: string };
