/** RN-21: el saldo del día es "al límite" (amarillo) si es menor a este porcentaje del presupuesto. */
export const UMBRAL_AMARILLO = 0.2;

/** Suma de montos en centavos. */
export const suma = (montos: readonly number[]): number => montos.reduce((a, m) => a + m, 0);
