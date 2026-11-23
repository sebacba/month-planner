import { fecha } from '../../../../testing/fechas';
import { FijoEnFecha, FormulasFijos } from './fijos';

describe('FormulasFijos', () => {
  const base = { estimado: 10_000, fechaAlta: fecha('2026-11-01') };
  const pendiente: FijoEnFecha = { ...base, tipo: 'pendiente' };
  const pagado: FijoEnFecha = {
    ...base,
    tipo: 'pagado',
    real: 8_000,
    fechaPago: fecha('2026-11-03'),
  };
  const omitido: FijoEnFecha = { ...base, tipo: 'omitido' };
  const altaTarde: FijoEnFecha = { ...pendiente, fechaAlta: fecha('2026-11-10') };

  it.each`
    caso                          | f            | dia             | esperado
    ${'pendiente → estimado'}     | ${pendiente} | ${'2026-11-05'} | ${10_000}
    ${'pagado, antes del pago'}   | ${pagado}    | ${'2026-11-02'} | ${10_000}
    ${'pagado, el día del pago'}  | ${pagado}    | ${'2026-11-03'} | ${8_000}
    ${'pagado, después del pago'} | ${pagado}    | ${'2026-11-20'} | ${8_000}
    ${'alta posterior a D'}       | ${altaTarde} | ${'2026-11-09'} | ${0}
    ${'alta el mismo día D'}      | ${altaTarde} | ${'2026-11-10'} | ${10_000}
    ${'omitido'}                  | ${omitido}   | ${'2026-11-05'} | ${0}
  `('RN-12: $caso', ({ f, dia, esperado }) => {
    expect(FormulasFijos.comprometidoFijo(f, fecha(dia))).toBe(esperado);
  });

  it('RN-12: un fijo omitido con alta posterior no compromete nada', () => {
    const omitidoTarde: FijoEnFecha = { ...omitido, fechaAlta: fecha('2026-11-10') };
    expect(FormulasFijos.comprometidoFijo(omitidoTarde, fecha('2026-11-05'))).toBe(0);
  });

  it('RN-13: suma los montos comprometidos de todos los fijos en la fecha', () => {
    const fijos = [pendiente, pagado, omitido, altaTarde];
    expect(FormulasFijos.fijosComprometidos(fijos, fecha('2026-11-02'))).toBe(20_000);
    expect(FormulasFijos.fijosComprometidos(fijos, fecha('2026-11-05'))).toBe(18_000);
    expect(FormulasFijos.fijosComprometidos(fijos, fecha('2026-11-10'))).toBe(28_000);
  });

  it('RN-13: sin fijos, no hay nada comprometido', () => {
    expect(FormulasFijos.fijosComprometidos([], fecha('2026-11-05'))).toBe(0);
  });
});
