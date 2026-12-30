import { FormulasAlertas } from './alertas';
import { FormulasCierre } from './cierre';
import { suma } from './comunes';
import { FormulasConceptos } from './conceptos';
import { FormulasDia } from './dia';
import { FormulasFechas } from './fechas';
import { FormulasFijos } from './fijos';

/**
 * Fachada `Formulas` (arquitectura §6.3, DR-7, ADR-10 y ADR-11): única puerta a las fórmulas del producto.
 * Compone los módulos de esta carpeta y no agrega lógica propia.
 */
export const Formulas = {
  suma,
  ...FormulasFijos,
  ...FormulasDia,
  ...FormulasAlertas,
  ...FormulasFechas,
  ...FormulasConceptos,
  ...FormulasCierre,
} as const;

export type { CausaDisponibleNegativo, ConteoSemaforos, Semaforo } from './alertas';
export type { DecisionSaldo, EfectoArrastre, TerminosCierre } from './cierre';
export type { ConceptoConUsos } from './conceptos';
export type { TerminosDia } from './dia';
export type { DiferenciaPago, FijoEnFecha, TotalesFijos } from './fijos';
