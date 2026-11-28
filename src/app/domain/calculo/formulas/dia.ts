import { FechaLocal } from '../../shared/fecha-local';

/** Términos del cálculo de un día D, en centavos (notación de la visión §6.5). */
export interface TerminosDia {
  /** A: arrastre del período anterior. */
  arrastre: number;
  /** I(≤D): ingresos con fecha ≤ D. */
  ingresos: number;
  /** F(D): fijos comprometidos en D. */
  fijos: number;
  /** V(<D): gastos variables con fecha < D. */
  gastosPrevios: number;
  /** V(D): gastos variables del día D. */
  gastoDelDia: number;
}

export const FormulasDia = {
  /** RN-18: días desde D hasta el fin estimado, ambos incluidos; como mínimo 1. */
  diasRestantes: (d: FechaLocal, finEstimado: FechaLocal): number =>
    Math.max(1, d.diasHasta(finEstimado) + 1),

  /** RN-19: A + I(≤D) − F(D) − V(<D). */
  disponibleInicio: (t: TerminosDia): number => t.arrastre + t.ingresos - t.fijos - t.gastosPrevios,

  /** RN-19: disponible al inicio del día ÷ días restantes, con precisión completa (RN-24). */
  presupuestoDia: (disponible: number, dias: number): number => disponible / dias,

  /** RN-19, RN-20: presupuesto del día − V(D). Para hoy es "Puedo gastar hoy". */
  saldoDia: (presupuesto: number, gastoDelDia: number): number => presupuesto - gastoDelDia,

  /** RN-20: A + I(≤hoy) − F(hoy) − V(≤hoy). */
  disponiblePeriodo: (t: TerminosDia): number => FormulasDia.disponibleInicio(t) - t.gastoDelDia,

  /** RN-19, RN-20: "Te pasaste $X" en la tarjeta (P02): lo que el saldo del día quedó por debajo de cero. */
  excedidoDia: (saldo: number): number => Math.max(0, -saldo),

  /**
   * Barra de la tarjeta principal (P02): lo gastado en el día sobre su presupuesto, entre 0 y 1.
   * Si el presupuesto es ≤ 0, la barra está llena.
   */
  progresoDia: (gastoDelDia: number, presupuesto: number): number =>
    presupuesto <= 0 ? 1 : Math.min(1, gastoDelDia / presupuesto),
};
