/** Datos de un gasto nuevo, tal como llegan de la UI (P05). */
export interface NuevoGastoDto {
  /** Monto en centavos. */
  monto: number;
  /** Opcional (RN-29). */
  concepto?: string;
  categoria: string;
  /** Fecha ISO `AAAA-MM-DD`. Si no se indica, es hoy (RN-15). */
  fecha?: string;
}

/** Corrección de un gasto ya cargado (P05 en edición): la fecha se indica siempre. */
export type EdicionGastoDto = NuevoGastoDto & { fecha: string };
