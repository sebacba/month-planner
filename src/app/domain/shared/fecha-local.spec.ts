import { FechaLocal } from './fecha-local';

const f = (iso: string) => FechaLocal.de(iso);

describe('FechaLocal', () => {
  it('se crea desde ISO y conserva el formato YYYY-MM-DD', () => {
    expect(f('2026-11-01').iso).toBe('2026-11-01');
  });

  it.each([
    '2026-02-29',
    '2026-11-31',
    '2026-13-01',
    '2026-00-10',
    '2026-11-00',
    '2026-1-01',
    '2026-11-01T00:00',
    'hola',
    '',
  ])('rechaza la fecha inválida "%s"', (iso) => {
    expect(() => f(iso)).toThrow(RangeError);
  });

  it('acepta el 29/02 de un año bisiesto', () => {
    expect(f('2028-02-29').iso).toBe('2028-02-29');
  });

  it('se arma desde año, mes y día, con ceros a la izquierda', () => {
    expect(FechaLocal.desdePartes(2026, 3, 5).iso).toBe('2026-03-05');
  });

  it('rechaza partes que no forman una fecha', () => {
    expect(() => FechaLocal.desdePartes(2026, 2, 30)).toThrow(RangeError);
    expect(() => FechaLocal.desdePartes(2026, 1.5, 1)).toThrow(RangeError);
  });

  it('expone año, mes y día', () => {
    const d = f('2026-11-14');
    expect([d.anio, d.mes, d.dia]).toEqual([2026, 11, 14]);
  });

  it.each`
    anio    | mes   | esperado
    ${2026} | ${2}  | ${28}
    ${2028} | ${2}  | ${29}
    ${2100} | ${2}  | ${28}
    ${2000} | ${2}  | ${29}
    ${2026} | ${11} | ${30}
    ${2026} | ${12} | ${31}
  `('el último día de $mes/$anio es $esperado', ({ anio, mes, esperado }) => {
    expect(FechaLocal.ultimoDiaDelMes(anio, mes)).toBe(esperado);
  });

  it.each`
    desde           | dias  | esperado
    ${'2026-11-14'} | ${0}  | ${'2026-11-14'}
    ${'2026-11-30'} | ${1}  | ${'2026-12-01'}
    ${'2026-12-31'} | ${1}  | ${'2027-01-01'}
    ${'2028-02-28'} | ${1}  | ${'2028-02-29'}
    ${'2026-03-01'} | ${-1} | ${'2026-02-28'}
    ${'2026-01-15'} | ${30} | ${'2026-02-14'}
  `('$desde + $dias días = $esperado', ({ desde, dias, esperado }) => {
    expect(f(desde).sumarDias(dias).iso).toBe(esperado);
  });

  it.each`
    desde           | hasta           | esperado
    ${'2026-11-01'} | ${'2026-11-30'} | ${29}
    ${'2026-11-30'} | ${'2026-11-01'} | ${-29}
    ${'2026-12-31'} | ${'2027-01-01'} | ${1}
    ${'2026-11-14'} | ${'2026-11-14'} | ${0}
  `('de $desde a $hasta hay $esperado días', ({ desde, hasta, esperado }) => {
    expect(f(desde).diasHasta(f(hasta))).toBe(esperado);
  });

  it('compara fechas', () => {
    const a = f('2026-11-01');
    const b = f('2026-11-02');
    expect(a.esAnteriorA(b)).toBe(true);
    expect(b.esAnteriorA(a)).toBe(false);
    expect(a.esAnteriorA(a)).toBe(false);
    expect(b.esPosteriorA(a)).toBe(true);
    expect(a.esPosteriorA(b)).toBe(false);
    expect(a.esPosteriorA(a)).toBe(false);
    expect(a.equivaleA(f('2026-11-01'))).toBe(true);
    expect(a.equivaleA(b)).toBe(false);
  });

  it('se muestra como dd/mm', () => {
    expect(f('2026-11-01').ddmm()).toBe('01/11');
    expect(f('2027-02-27').ddmm()).toBe('27/02');
  });

  it.each`
    iso             | esperado
    ${'1970-01-01'} | ${4}
    ${'2026-11-01'} | ${0}
    ${'2026-11-12'} | ${4}
    ${'2026-11-14'} | ${6}
    ${'1969-12-31'} | ${3}
  `('el día de la semana de $iso es $esperado (0 = domingo)', ({ iso, esperado }) => {
    expect(f(iso).diaDeLaSemana()).toBe(esperado);
  });
});
