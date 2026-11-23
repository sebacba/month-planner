import { formatearMientrasSeEscribe, parsearMonto, posicionDelCursor } from './formato-monto';

describe('Formato de montos al cargar (diseño funcional §2.5, O2)', () => {
  it.each`
    texto          | centavos
    ${'2.800.000'} | ${280_000_000}
    ${'2800000'}   | ${280_000_000}
    ${'12500,50'}  | ${1_250_050}
    ${'12.500,5'}  | ${1_250_050}
    ${'0,5'}       | ${50}
    ${',5'}        | ${50}
    ${'0'}         | ${0}
    ${' 1.000 '}   | ${100_000}
    ${'1000,'}     | ${100_000}
  `('interpreta "$texto" como $centavos centavos', ({ texto, centavos }) => {
    expect(parsearMonto(texto)).toBe(centavos);
  });

  it.each(['', '   ', 'abc', ',', '1,234', '1,2,3', '-5', '12a'])(
    'no interpreta "%s" como monto',
    (texto) => {
      expect(parsearMonto(texto)).toBeNull();
    },
  );

  it.each`
    escrito         | mostrado
    ${''}           | ${''}
    ${'2'}          | ${'2'}
    ${'2800'}       | ${'2.800'}
    ${'2800000'}    | ${'2.800.000'}
    ${'2.800.0001'} | ${'28.000.001'}
    ${'12500,5'}    | ${'12.500,5'}
    ${'12500,50'}   | ${'12.500,50'}
    ${'12500,567'}  | ${'12.500,56'}
    ${','}          | ${'0,'}
    ${',5'}         | ${'0,5'}
    ${'0012'}       | ${'12'}
    ${'0,25'}       | ${'0,25'}
    ${'1,2,3'}      | ${'1,23'}
    ${'$ 1a2b3'}    | ${'123'}
    ${'1.5'}        | ${'15'}
  `('O2: mientras se escribe "$escrito" se muestra "$mostrado"', ({ escrito, mostrado }) => {
    expect(formatearMientrasSeEscribe(escrito)).toBe(mostrado);
  });

  it.each`
    anterior       | cursor | nuevo          | esperado | caso
    ${'2800'}      | ${4}   | ${'2.800'}     | ${5}     | ${'al final, después de agregar el punto'}
    ${'12.5000'}   | ${7}   | ${'125.000'}   | ${7}     | ${'al final, cuando el punto se mueve'}
    ${'1.2300'}    | ${3}   | ${'12.300'}    | ${2}     | ${'en el medio, se mantiene después del mismo dígito'}
    ${'2.800.000'} | ${0}   | ${'2.800.000'} | ${0}     | ${'al principio'}
    ${'1.000,'}    | ${6}   | ${'1.000,'}    | ${6}     | ${'después de la coma'}
  `('el cursor queda en su lugar: $caso', ({ anterior, cursor, nuevo, esperado }) => {
    expect(posicionDelCursor(anterior, cursor, nuevo)).toBe(esperado);
  });
});
