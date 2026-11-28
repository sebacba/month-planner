import { fecha } from '../../../../testing/fechas';
import { FormulasDia, TerminosDia } from './dia';

describe('FormulasDia', () => {
  it.each`
    dia             | fin             | esperado
    ${'2026-11-01'} | ${'2026-11-30'} | ${30}
    ${'2026-11-15'} | ${'2026-11-30'} | ${16}
    ${'2026-11-30'} | ${'2026-11-30'} | ${1}
    ${'2026-12-01'} | ${'2026-11-30'} | ${1}
    ${'2026-12-02'} | ${'2026-11-30'} | ${1}
  `('RN-18: días restantes del $dia con fin $fin → $esperado', ({ dia, fin, esperado }) => {
    expect(FormulasDia.diasRestantes(fecha(dia), fecha(fin))).toBe(esperado);
  });

  const terminos = (parcial: Partial<TerminosDia>): TerminosDia => ({
    arrastre: 0,
    ingresos: 0,
    fijos: 0,
    gastosPrevios: 0,
    gastoDelDia: 0,
    ...parcial,
  });

  it.each`
    caso                         | t                                                                        | esperado
    ${'golden 02/11'}            | ${terminos({ ingresos: 300_000, fijos: 150_000, gastosPrevios: 4_000 })} | ${146_000}
    ${'con arrastre positivo'}   | ${terminos({ arrastre: 20_000, ingresos: 100_000 })}                     | ${120_000}
    ${'con arrastre negativo'}   | ${terminos({ arrastre: -20_000, ingresos: 100_000, fijos: 50_000 })}     | ${30_000}
    ${'no cuenta el gasto de D'} | ${terminos({ ingresos: 100_000, gastoDelDia: 99_000 })}                  | ${100_000}
    ${'negativo'}                | ${terminos({ ingresos: 100_000, fijos: 150_000 })}                       | ${-50_000}
  `('RN-19: disponible al inicio del día, $caso → $esperado', ({ t, esperado }) => {
    expect(FormulasDia.disponibleInicio(t)).toBe(esperado);
  });

  it.each`
    disponible | dias  | esperado
    ${150_000} | ${30} | ${5_000}
    ${146_000} | ${29} | ${146_000 / 29}
    ${-3_000}  | ${3}  | ${-1_000}
    ${0}       | ${10} | ${0}
  `('RN-19: presupuesto de $disponible en $dias días', ({ disponible, dias, esperado }) => {
    expect(FormulasDia.presupuestoDia(disponible, dias)).toBe(esperado);
  });

  it('RN-24: el presupuesto conserva la precisión completa', () => {
    expect(FormulasDia.presupuestoDia(146_000, 29)).toBeCloseTo(5_034.4827586, 6);
  });

  it.each`
    presupuesto | gasto    | esperado
    ${5_000}    | ${4_000} | ${1_000}
    ${5_000}    | ${7_000} | ${-2_000}
    ${-1_000}   | ${0}     | ${-1_000}
  `(
    'RN-19, RN-20: saldo de $presupuesto − $gasto = $esperado',
    ({ presupuesto, gasto, esperado }) => {
      expect(FormulasDia.saldoDia(presupuesto, gasto)).toBe(esperado);
    },
  );

  it.each`
    saldo     | esperado
    ${1_000}  | ${0}
    ${0}      | ${0}
    ${-2_000} | ${2_000}
  `('RN-19, RN-20: "Te pasaste" con saldo $saldo → $esperado', ({ saldo, esperado }) => {
    expect(FormulasDia.excedidoDia(saldo)).toBe(esperado);
  });

  it('RN-20: el disponible del período descuenta también el gasto de hoy', () => {
    const t = terminos({
      arrastre: 1_000,
      ingresos: 300_000,
      fijos: 150_000,
      gastosPrevios: 4_000,
      gastoDelDia: 7_000,
    });
    expect(FormulasDia.disponiblePeriodo(t)).toBe(140_000);
  });

  it.each`
    gasto    | presupuesto | esperado
    ${0}     | ${5_000}    | ${0}
    ${2_500} | ${5_000}    | ${0.5}
    ${5_000} | ${5_000}    | ${1}
    ${7_000} | ${5_000}    | ${1}
    ${0}     | ${0}        | ${1}
    ${100}   | ${-50}      | ${1}
  `(
    'barra de la tarjeta: gastado $gasto sobre presupuesto $presupuesto → $esperado',
    ({ gasto, presupuesto, esperado }) => {
      expect(FormulasDia.progresoDia(gasto, presupuesto)).toBe(esperado);
    },
  );
});
