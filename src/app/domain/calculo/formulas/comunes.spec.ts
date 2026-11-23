import { suma, UMBRAL_AMARILLO } from './comunes';

describe('FormulasComunes', () => {
  it.each`
    montos               | esperado
    ${[]}                | ${0}
    ${[5_000]}           | ${5_000}
    ${[4_000, 7_000, 1]} | ${11_001}
    ${[10, -25]}         | ${-15}
  `('suma $montos = $esperado', ({ montos, esperado }) => {
    expect(suma(montos)).toBe(esperado);
  });

  it('RN-21: el umbral del amarillo es el 20 % del presupuesto', () => {
    expect(UMBRAL_AMARILLO).toBe(0.2);
  });
});
