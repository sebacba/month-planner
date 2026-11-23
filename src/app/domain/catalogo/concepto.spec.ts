import { Concepto } from './concepto';

// En la iteración 1 el concepto es texto libre: solo se limpia y se valida el largo.
// La normalización para comparar (RN-34) llega en la iteración 3.
describe('Concepto', () => {
  it('quita los espacios al principio y al final y reduce los repetidos', () => {
    expect(Concepto.crear('  Sueldo   de   noviembre ').texto).toBe('Sueldo de noviembre');
  });

  it('RN-39: acepta hasta 40 caracteres', () => {
    const texto = 'a'.repeat(40);
    expect(Concepto.crear(texto).texto).toBe(texto);
  });

  it('RN-39: cuenta el largo después de limpiar los espacios', () => {
    expect(Concepto.crear(`  ${'a'.repeat(40)}  `).texto).toHaveLength(40);
  });

  it('RN-39: rechaza más de 40 caracteres', () => {
    expect(() => Concepto.crear('a'.repeat(41))).toThrowRegla('RN-39');
  });

  it('RN-39: rechaza el texto vacío o solo con espacios', () => {
    expect(() => Concepto.crear('')).toThrowRegla('RN-39');
    expect(() => Concepto.crear('   ')).toThrowRegla('RN-39');
  });

  it('RN-39: el mensaje de largo excedido es el del catálogo', () => {
    expect(() => Concepto.crear('a'.repeat(41))).toThrow(
      'El concepto puede tener hasta 40 caracteres.',
    );
  });
});
