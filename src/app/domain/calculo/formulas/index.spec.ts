import { FormulasAlertas } from './alertas';
import { FormulasCierre } from './cierre';
import { suma } from './comunes';
import { FormulasConceptos } from './conceptos';
import { FormulasDia } from './dia';
import { FormulasFechas } from './fechas';
import { FormulasFijos } from './fijos';
import { Formulas } from './index';

// La fachada compone los módulos sin agregar lógica (arquitectura §6.3, ADR-11).
describe('Formulas (fachada)', () => {
  it('expone las fórmulas de cada módulo, sin reemplazarlas', () => {
    expect(Formulas.suma).toBe(suma);
    expect(Formulas.comprometidoFijo).toBe(FormulasFijos.comprometidoFijo);
    expect(Formulas.fijosComprometidos).toBe(FormulasFijos.fijosComprometidos);
    expect(Formulas.totalesFijos).toBe(FormulasFijos.totalesFijos);
    expect(Formulas.diferenciaPago).toBe(FormulasFijos.diferenciaPago);
    expect(Formulas.diasRestantes).toBe(FormulasDia.diasRestantes);
    expect(Formulas.disponibleInicio).toBe(FormulasDia.disponibleInicio);
    expect(Formulas.presupuestoDia).toBe(FormulasDia.presupuestoDia);
    expect(Formulas.saldoDia).toBe(FormulasDia.saldoDia);
    expect(Formulas.disponiblePeriodo).toBe(FormulasDia.disponiblePeriodo);
    expect(Formulas.progresoDia).toBe(FormulasDia.progresoDia);
    expect(Formulas.excedidoDia).toBe(FormulasDia.excedidoDia);
    expect(Formulas.semaforo).toBe(FormulasAlertas.semaforo);
    expect(Formulas.causaDisponibleNegativo).toBe(FormulasAlertas.causaDisponibleNegativo);
    expect(Formulas.finEstimadoPorDefecto).toBe(FormulasFechas.finEstimadoPorDefecto);
    expect(Formulas.diaDelPeriodo).toBe(FormulasFechas.diaDelPeriodo);
    expect(Formulas.contarUsos).toBe(FormulasConceptos.contarUsos);
    expect(Formulas.sugerencias).toBe(FormulasConceptos.sugerencias);
  });

  it('expone pasoFinEstimado (H5.2)', () => {
    expect(Formulas.pasoFinEstimado).toBeTypeOf('function');
    expect(Formulas.pasoFinEstimado).toBe(FormulasFechas.pasoFinEstimado);
  });

  it('expone contarSemaforos (H5.3)', () => {
    expect(Formulas.contarSemaforos).toBeTypeOf('function');
    expect(Formulas.contarSemaforos).toBe(FormulasAlertas.contarSemaforos);
  });

  it.each([
    'resultadoPeriodo',
    'arrastreInicial',
    'efectoArrastre',
    'tonoResultado',
    'proporcionCategoria',
    'siguienteOrdenCierre',
  ] as const)('expone %s (H6.1)', (nombre) => {
    const fachada: Record<string, unknown> = Formulas;
    expect(fachada[nombre]).toBeTypeOf('function');
    expect(fachada[nombre]).toBe(FormulasCierre[nombre]);
  });
});
