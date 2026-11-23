import { MontoPipe } from './monto.pipe';

/** Espacio duro entre el signo y el número, para que "$" no quede solo al final de una línea. */
const ESPACIO = ' ';

describe('MontoPipe (RN-24, diseño funcional §2.5)', () => {
  const pipe = new MontoPipe();

  it.each`
    centavos         | esperado
    ${0}             | ${'$ 0'}
    ${2_929_600}     | ${'$ 29.296'}
    ${280_000_000}   | ${'$ 2.800.000'}
    ${-157_500}      | ${'-$ 1.575'}
    ${100}           | ${'$ 1'}
    ${99_999}        | ${'$ 1.000'}
    ${1_250_050}     | ${'$ 12.501'}
    ${503_448.27586} | ${'$ 5.034'}
    ${-196_551.72}   | ${'-$ 1.966'}
    ${-150}          | ${'-$ 2'}
  `('RN-24: $centavos centavos se muestran "$esperado"', ({ centavos, esperado }) => {
    expect(pipe.transform(centavos)).toBe(esperado.replace(' ', ESPACIO));
  });

  it.each([-1, -49, -49.99, -0])('RN-24: nunca muestra "-$ 0" (%s centavos)', (centavos) => {
    expect(pipe.transform(centavos)).toBe(`$${ESPACIO}0`);
  });
});
