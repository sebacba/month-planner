import { TerminosDia } from './dia';
import { FormulasAlertas } from './alertas';

describe('FormulasAlertas', () => {
  it.each`
    saldo     | presupuesto | esperado
    ${-1}     | ${5_000}    | ${'bad'}
    ${0}      | ${5_000}    | ${'warn'}
    ${999}    | ${5_000}    | ${'warn'}
    ${999.99} | ${5_000}    | ${'warn'}
    ${1_000}  | ${5_000}    | ${'ok'}
    ${5_000}  | ${5_000}    | ${'ok'}
    ${0}      | ${0}        | ${'warn'}
    ${10}     | ${-50}      | ${'warn'}
    ${-100}   | ${-50}      | ${'bad'}
  `(
    'RN-21: saldo $saldo / presupuesto $presupuesto → $esperado',
    ({ saldo, presupuesto, esperado }) => {
      expect(FormulasAlertas.semaforo(saldo, presupuesto)).toBe(esperado);
    },
  );

  it('RN-21: sin días, el conteo de semáforos queda en cero', () => {
    expect(FormulasAlertas.contarSemaforos([])).toEqual({ ok: 0, warn: 0, bad: 0 });
  });

  it('RN-21: cuenta los días de cada estado', () => {
    expect(FormulasAlertas.contarSemaforos(['ok', 'bad', 'ok', 'warn'])).toEqual({
      ok: 2,
      warn: 1,
      bad: 1,
    });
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
    caso                                       | t                                                                        | esperado
    ${'disponible positivo'}                   | ${terminos({ ingresos: 100_000, fijos: 50_000 })}                        | ${null}
    ${'disponible en cero'}                    | ${terminos({ ingresos: 100_000, fijos: 100_000 })}                       | ${null}
    ${'fijos mayores a los ingresos'}          | ${terminos({ ingresos: 100_000, fijos: 150_000 })}                       | ${'fijos-superan-ingresos'}
    ${'arrastre negativo que deja sin margen'} | ${terminos({ arrastre: -60_000, ingresos: 100_000, fijos: 50_000 })}     | ${'fijos-superan-ingresos'}
    ${'gastos de días anteriores'}             | ${terminos({ ingresos: 100_000, fijos: 50_000, gastosPrevios: 60_000 })} | ${'ritmo-de-gasto'}
    ${'el gasto de hoy lo deja negativo'}      | ${terminos({ ingresos: 100_000, fijos: 50_000, gastoDelDia: 60_000 })}   | ${'ritmo-de-gasto'}
    ${'el gasto de hoy lo deja en cero'}       | ${terminos({ ingresos: 100_000, fijos: 50_000, gastoDelDia: 50_000 })}   | ${null}
  `(
    'RN-22 (v1.8): causa del disponible del período negativo, $caso → $esperado',
    ({ t, esperado }) => {
      expect(FormulasAlertas.causaDisponibleNegativo(t)).toBe(esperado);
    },
  );
});
