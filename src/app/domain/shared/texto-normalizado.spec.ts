import { normalizarTexto } from './texto-normalizado';

// H3.1 — RN-34: la forma normalizada sirve para comparar conceptos.
// Decisión 1 del usuario: la ñ se conserva y no cuenta como tilde ("Año" y "Ano" son distintos).
describe('normalizarTexto', () => {
  it.each`
    caso                                    | texto                  | esperado
    ${'quita los espacios de los extremos'} | ${'  Uber  '}          | ${'uber'}
    ${'reduce los espacios repetidos'}      | ${'Uber    Eats'}      | ${'uber eats'}
    ${'reduce tabulaciones y saltos'}       | ${'Uber\t\n Eats'}     | ${'uber eats'}
    ${'pasa a minúsculas'}                  | ${'UBER'}              | ${'uber'}
    ${'quita las tildes'}                   | ${'áéíóú'}             | ${'aeiou'}
    ${'quita las tildes en mayúsculas'}     | ${'ÁÉÍÓÚ'}             | ${'aeiou'}
    ${'quita la diéresis'}                  | ${'Pingüino PINGÜINO'} | ${'pinguino pinguino'}
    ${'todo junto'}                         | ${'  ÚBER   Éxprés  '} | ${'uber expres'}
    ${'el texto vacío queda vacío'}         | ${''}                  | ${''}
    ${'solo espacios queda vacío'}          | ${'   '}               | ${''}
  `('RN-34: $caso', ({ texto, esperado }) => {
    expect(normalizarTexto(texto)).toBe(esperado);
  });

  it('RN-34: "Uber", " uber " y "ÚBER" tienen la misma forma normalizada', () => {
    expect(normalizarTexto(' uber ')).toBe(normalizarTexto('Uber'));
    expect(normalizarTexto('ÚBER')).toBe(normalizarTexto('Uber'));
  });

  it('RN-34: una variante con otra escritura ("Ubr") es distinta', () => {
    expect(normalizarTexto('Ubr')).not.toBe(normalizarTexto('Uber'));
  });

  it('RN-34 (decisión 1): la ñ se conserva y solo pasa a minúscula', () => {
    expect(normalizarTexto('Año')).toBe('año');
    expect(normalizarTexto('AÑO')).toBe('año');
    expect(normalizarTexto('Peña')).toBe('peña');
  });

  it('RN-34 (decisión 1): "Año" y "Ano" son distintos', () => {
    expect(normalizarTexto('Año')).not.toBe(normalizarTexto('Ano'));
  });
});
