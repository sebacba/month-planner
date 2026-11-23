import { UMBRAL_AMARILLO } from './comunes';
import { FormulasDia, TerminosDia } from './dia';

/** RN-21: `ok` = En ritmo (verde), `warn` = Al límite (amarillo), `bad` = Te pasaste (rojo). */
export type Semaforo = 'ok' | 'warn' | 'bad';

/** RN-22: causa principal del disponible negativo. */
export type CausaDisponibleNegativo = 'fijos-superan-ingresos' | 'ritmo-de-gasto';

export const FormulasAlertas = {
  /** RN-21: semáforo del saldo del día. */
  semaforo(saldo: number, presupuesto: number): Semaforo {
    if (saldo < 0) return 'bad';
    if (presupuesto <= 0 || saldo < presupuesto * UMBRAL_AMARILLO) return 'warn';
    return 'ok';
  },

  /** RN-22: null si el disponible al inicio del día es ≥ 0. */
  causaDisponibleNegativo(t: TerminosDia): CausaDisponibleNegativo | null {
    if (FormulasDia.disponibleInicio(t) >= 0) return null;
    return t.arrastre + t.ingresos - t.fijos < 0 ? 'fijos-superan-ingresos' : 'ritmo-de-gasto';
  },
};
