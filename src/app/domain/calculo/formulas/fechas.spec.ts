import { fecha } from '../../../../testing/fechas';
import { FormulasFechas } from './fechas';

describe('FormulasFechas', () => {
  it.each`
    inicio          | esperado
    ${'2026-11-01'} | ${'2026-11-30'}
    ${'2026-11-15'} | ${'2026-12-14'}
    ${'2027-01-31'} | ${'2027-02-27'}
    ${'2027-01-29'} | ${'2027-02-27'}
    ${'2027-01-28'} | ${'2027-02-27'}
    ${'2028-01-31'} | ${'2028-02-28'}
    ${'2028-01-29'} | ${'2028-02-28'}
    ${'2026-03-31'} | ${'2026-04-29'}
    ${'2026-12-20'} | ${'2027-01-19'}
    ${'2026-12-01'} | ${'2026-12-31'}
  `(
    'RN-42: el fin estimado por defecto de un período iniciado el $inicio es el $esperado',
    ({ inicio, esperado }) => {
      expect(FormulasFechas.finEstimadoPorDefecto(fecha(inicio)).iso).toBe(esperado);
    },
  );

  it.each`
    hoy             | esperado
    ${'2026-11-29'} | ${false}
    ${'2026-11-30'} | ${false}
    ${'2026-12-01'} | ${true}
  `(
    'RN-42: el $hoy, con el fin estimado el 30/11, ¿pasó el fin estimado? $esperado',
    ({ hoy, esperado }) => {
      expect(FormulasFechas.pasoFinEstimado(fecha(hoy), fecha('2026-11-30'))).toBe(esperado);
    },
  );

  it.each`
    inicio          | dia             | esperado
    ${'2026-11-01'} | ${'2026-11-01'} | ${1}
    ${'2026-11-01'} | ${'2026-11-14'} | ${14}
    ${'2026-11-15'} | ${'2026-12-01'} | ${17}
  `(
    '"Día N": el $dia es el día $esperado del período iniciado el $inicio',
    ({ inicio, dia, esperado }) => {
      expect(FormulasFechas.diaDelPeriodo(fecha(inicio), fecha(dia))).toBe(esperado);
    },
  );
});
