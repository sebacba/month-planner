/** Datos de un ingreso nuevo, tal como llegan de la UI (P04). */
export interface NuevoIngresoDto {
  /** Monto en centavos. */
  monto: number;
  concepto: string;
  /** Fecha ISO `AAAA-MM-DD`. Si no se indica, es hoy. */
  fecha?: string;
}
