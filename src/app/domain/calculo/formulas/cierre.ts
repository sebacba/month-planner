/** RN-28: qué hacer con el resultado al cerrar. */
export type DecisionSaldo = 'arrastrar' | 'descartar';

/** Términos del resultado de un período, en centavos (RN-28). */
export interface TerminosCierre {
  /** A: arrastre del período anterior. */
  arrastre: number;
  ingresos: number;
  /** Fijos comprometidos al cierre (RN-12, RN-13). */
  fijos: number;
  variables: number;
}

/** P13: qué le hace el resultado al próximo período, con el monto en valor absoluto (centavos). */
export interface EfectoArrastre {
  readonly tipo: 'suma' | 'resta' | 'nada';
  readonly monto: number;
}

export const FormulasCierre = {
  /** RN-28: A + Σ ingresos − Σ fijos comprometidos al cierre − Σ gastos variables. */
  resultadoPeriodo: (t: TerminosCierre): number => t.arrastre + t.ingresos - t.fijos - t.variables,

  /** RN-25: arrastre del período nuevo, según el último cierre (`null`: es el primer período). */
  arrastreInicial: (cierre: { resultado: number; decision: DecisionSaldo } | null): number =>
    cierre?.decision === 'arrastrar' ? cierre.resultado : 0,

  /** P13: si el resultado suma, resta o no cambia el disponible del próximo período. */
  efectoArrastre(resultado: number): EfectoArrastre {
    if (resultado === 0) return { tipo: 'nada', monto: 0 };
    return resultado > 0
      ? { tipo: 'suma', monto: resultado }
      : { tipo: 'resta', monto: -resultado };
  },

  /** P11, P13, P14: verde desde cero, carmesí si es negativo (N6). */
  tonoResultado: (resultado: number): 'ok' | 'bad' => (resultado < 0 ? 'bad' : 'ok'),

  /** P13: largo de la barra de una categoría, de 0 a 1, contra la mayor. */
  proporcionCategoria: (total: number, mayor: number): number => (mayor <= 0 ? 0 : total / mayor),

  /** N9: orden del próximo cierre, a partir del último (`null`: no hay cerrados). */
  siguienteOrdenCierre: (ultimo: number | null): number => (ultimo ?? 0) + 1,
};
