/** Datos de un gasto fijo nuevo, tal como llegan de la UI (P09). La fecha de alta es hoy (RN-08). */
export interface NuevoFijoDto {
  concepto: string;
  /** Monto estimado en centavos, o `null` si el campo quedó vacío. */
  estimado: number | null;
  categoria: string;
  /** «Agregarlo también a la plantilla…» (RN-07). */
  enPlantilla: boolean;
}

/** «Guardar» de P08 (D-T1): el estimado y el pago. */
export interface EdicionFijoDto {
  /** Monto estimado en centavos, o `null` si el campo quedó vacío. */
  estimado: number | null;
  /** Monto real en centavos; `null` (campo vacío) vuelve el fijo a pendiente (RN-10). */
  real: number | null;
  /** Fecha de pago ISO `AAAA-MM-DD`. Si no se indica, es hoy (RN-10). Se ignora sin monto real. */
  fechaPago?: string;
}
