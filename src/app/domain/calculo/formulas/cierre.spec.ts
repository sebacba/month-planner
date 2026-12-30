import { FormulasCierre } from './cierre';

// H6.1 — Fórmulas del cierre (F09). Montos en centavos.
describe('FormulasCierre', () => {
  it.each`
    caso                               | arrastre      | ingresos      | fijos         | variables    | esperado
    ${'positivo (ejemplo de §7)'}      | ${0}          | ${30_000_000} | ${14_800_000} | ${1_100_000} | ${14_100_000}
    ${'negativo'}                      | ${0}          | ${10_000_000} | ${15_000_000} | ${500_000}   | ${-5_500_000}
    ${'cero, con arrastre positivo'}   | ${5_000_000}  | ${10_000_000} | ${12_000_000} | ${3_000_000} | ${0}
    ${'con arrastre negativo'}         | ${-2_000_000} | ${10_000_000} | ${3_000_000}  | ${1_000_000} | ${4_000_000}
    ${'solo con el arrastre negativo'} | ${-2_000_001} | ${0}          | ${0}          | ${0}         | ${-2_000_001}
  `('RN-28: resultado $caso → $esperado', ({ esperado, arrastre, ingresos, fijos, variables }) => {
    expect(FormulasCierre.resultadoPeriodo({ arrastre, ingresos, fijos, variables })).toBe(
      esperado,
    );
  });

  describe('RN-25: arrastre del período nuevo', () => {
    it('el primer período arranca en cero', () => {
      expect(FormulasCierre.arrastreInicial(null)).toBe(0);
    });

    it.each`
      decision       | resultado     | esperado
      ${'arrastrar'} | ${14_100_000} | ${14_100_000}
      ${'arrastrar'} | ${-5_500_000} | ${-5_500_000}
      ${'arrastrar'} | ${0}          | ${0}
      ${'descartar'} | ${14_100_000} | ${0}
      ${'descartar'} | ${-5_500_000} | ${0}
    `('$decision un resultado de $resultado → $esperado', ({ decision, resultado, esperado }) => {
      // `toBe` distingue 0 de -0.
      expect(FormulasCierre.arrastreInicial({ resultado, decision })).toBe(esperado);
    });
  });

  it.each`
    resultado     | tipo       | monto
    ${14_100_000} | ${'suma'}  | ${14_100_000}
    ${-5_500_000} | ${'resta'} | ${5_500_000}
    ${0}          | ${'nada'}  | ${0}
  `('P13: un resultado de $resultado → $tipo $monto', ({ resultado, tipo, monto }) => {
    expect(FormulasCierre.efectoArrastre(resultado)).toEqual({ tipo, monto });
  });

  it.each`
    resultado | tono
    ${1}      | ${'ok'}
    ${0}      | ${'ok'}
    ${-1}     | ${'bad'}
  `('N6: un resultado de $resultado se ve en tono $tono', ({ resultado, tono }) => {
    expect(FormulasCierre.tonoResultado(resultado)).toBe(tono);
  });

  it.each`
    caso                            | total      | mayor      | esperado
    ${'la categoría mayor'}         | ${400_000} | ${400_000} | ${1}
    ${'un cuarto de la mayor'}      | ${100_000} | ${400_000} | ${0.25}
    ${'sin gastos (no divide)'}     | ${0}       | ${0}       | ${0}
    ${'sin gastos en la categoría'} | ${0}       | ${400_000} | ${0}
  `('P13: largo de la barra, $caso → $esperado', ({ total, mayor, esperado }) => {
    expect(FormulasCierre.proporcionCategoria(total, mayor)).toBe(esperado);
  });

  it('N9: el primer cierre lleva el orden 1 y cada cierre, el siguiente', () => {
    expect(FormulasCierre.siguienteOrdenCierre(null)).toBe(1);
    expect(FormulasCierre.siguienteOrdenCierre(3)).toBe(4);
  });
});
