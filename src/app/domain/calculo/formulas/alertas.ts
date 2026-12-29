import { UMBRAL_AMARILLO } from './comunes';
import { FormulasDia, TerminosDia } from './dia';

/** RN-21: `ok` = En ritmo (verde), `warn` = Al límite (amarillo), `bad` = Te pasaste (rojo). */
export type Semaforo = 'ok' | 'warn' | 'bad';

/** RN-21: cantidad de días en cada estado del semáforo (F08). */
export type ConteoSemaforos = Readonly<Record<Semaforo, number>>;

/** RN-22: causa principal del disponible negativo. */
export type CausaDisponibleNegativo = 'fijos-superan-ingresos' | 'ritmo-de-gasto';

export const FormulasAlertas = {
  /** RN-21: semáforo del saldo del día. */
  semaforo(saldo: number, presupuesto: number): Semaforo {
    if (saldo < 0) return 'bad';
    if (presupuesto <= 0 || saldo < presupuesto * UMBRAL_AMARILLO) return 'warn';
    return 'ok';
  },

  /**
   * RN-22 (visión v1.8): causa de la alerta, que aparece apenas el disponible del período
   * (con los gastos del día incluidos) es < 0. `null` si es ≥ 0.
   */
  causaDisponibleNegativo(t: TerminosDia): CausaDisponibleNegativo | null {
    if (FormulasDia.disponiblePeriodo(t) >= 0) return null;
    return t.arrastre + t.ingresos - t.fijos < 0 ? 'fijos-superan-ingresos' : 'ritmo-de-gasto';
  },

  /** RN-21: cuenta los días de cada estado. */
  contarSemaforos(semaforos: readonly Semaforo[]): ConteoSemaforos {
    const conteo = { ok: 0, warn: 0, bad: 0 };
    for (const semaforo of semaforos) conteo[semaforo] += 1;
    return conteo;
  },
};
