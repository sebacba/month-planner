import { Monto } from './monto';

describe('Monto', () => {
  it.each`
    pesos        | centavos
    ${5000}      | ${500_000}
    ${12_500.5}  | ${1_250_050}
    ${0.1 + 0.2} | ${30}
    ${-1_965.52} | ${-196_552}
    ${0}         | ${0}
  `('$pesos pesos son $centavos centavos', ({ pesos, centavos }) => {
    expect(Monto.de(pesos).centavos).toBe(centavos);
  });

  it('RN-24: rechaza más de 2 decimales', () => {
    expect(() => Monto.de(12.345)).toThrow(RangeError);
  });

  it.each([NaN, Infinity, -Infinity])('rechaza %s', (valor) => {
    expect(() => Monto.de(valor)).toThrow(RangeError);
    expect(() => Monto.deCentavos(valor)).toThrow(RangeError);
  });

  it('se crea desde centavos enteros', () => {
    expect(Monto.deCentavos(150).centavos).toBe(150);
    expect(() => Monto.deCentavos(1.5)).toThrow(RangeError);
  });

  it('nunca guarda un cero negativo', () => {
    expect(Object.is(Monto.de(-0).centavos, 0)).toBe(true);
    expect(Object.is(Monto.deCentavos(-0).centavos, 0)).toBe(true);
  });

  it('expone el valor en pesos', () => {
    expect(Monto.deCentavos(1_250_050).pesos).toBe(12_500.5);
  });

  it('suma y resta de forma exacta', () => {
    const a = Monto.de(0.1);
    const b = Monto.de(0.2);
    expect(a.sumar(b).centavos).toBe(30);
    expect(a.restar(b).centavos).toBe(-10);
    expect(Monto.cero().centavos).toBe(0);
  });

  it('sabe si es positivo o negativo', () => {
    expect(Monto.de(1).esPositivo()).toBe(true);
    expect(Monto.cero().esPositivo()).toBe(false);
    expect(Monto.de(-1).esPositivo()).toBe(false);
    expect(Monto.de(-1).esNegativo()).toBe(true);
    expect(Monto.cero().esNegativo()).toBe(false);
  });

  it('la igualdad es por valor', () => {
    expect(Monto.de(10).equivaleA(Monto.deCentavos(1000))).toBe(true);
    expect(Monto.de(10).equivaleA(Monto.de(11))).toBe(false);
  });
});
