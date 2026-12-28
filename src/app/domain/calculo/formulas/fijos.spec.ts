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

  describe('totalesFijos (H4.2, fila Total de P07)', () => {
    it('F03: suma los estimados de los no omitidos y los reales cargados', () => {
      const otroPagado: FijoEnFecha = { ...pagado, estimado: 5_000, real: 6_000 };
      expect(FormulasFijos.totalesFijos([pendiente, pagado, omitido, otroPagado])).toEqual({
        estimado: 25_000,
        real: 14_000,
      });
    });

    it('F03: un fijo omitido no suma al estimado ni al real', () => {
      expect(FormulasFijos.totalesFijos([omitido])).toEqual({ estimado: 0, real: 0 });
    });

    it('F03: los pendientes suman solo al estimado', () => {
      expect(FormulasFijos.totalesFijos([pendiente, altaTarde])).toEqual({
        estimado: 20_000,
        real: 0,
      });
    });

    it('F03: un fijo pagado suma su estimado y su real, sin importar la fecha de pago', () => {
      expect(FormulasFijos.totalesFijos([pagado])).toEqual({ estimado: 10_000, real: 8_000 });
    });

    it('F03: sin fijos, los totales son cero', () => {
      expect(FormulasFijos.totalesFijos([])).toEqual({ estimado: 0, real: 0 });
    });
  });

  describe('diferenciaPago (H4.4, mensajes de P08)', () => {
    it.each`
      caso                        | estimado     | real         | esperado
      ${'se pagó menos'}          | ${1_000_000} | ${800_000}   | ${{ tipo: 'menos', monto: 200_000 }}
      ${'se pagó más'}            | ${1_000_000} | ${1_250_050} | ${{ tipo: 'mas', monto: 250_050 }}
      ${'se pagó lo estimado'}    | ${1_000_000} | ${1_000_000} | ${{ tipo: 'igual', monto: 0 }}
      ${'estimado cero, se pagó'} | ${0}         | ${500}       | ${{ tipo: 'mas', monto: 500 }}
    `('RN-12: $caso', ({ estimado, real, esperado }) => {
      expect(FormulasFijos.diferenciaPago(estimado, real)).toEqual(esperado);
    });
  });
});
