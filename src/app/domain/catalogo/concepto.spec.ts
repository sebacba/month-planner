import { Concepto } from './concepto';

// H3.1: el concepto se limpia, valida su largo (RN-39) y tiene una forma normalizada para comparar (RN-34).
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

  describe('normalizado y equivalencia (RN-34)', () => {
    it('RN-34: conserva la escritura limpia y guarda la forma normalizada', () => {
      const concepto = Concepto.crear('  ÚBER   Éxprés ');
      expect(concepto.texto).toBe('ÚBER Éxprés');
      expect(concepto.normalizado).toBe('uber expres');
    });

    it.each(['Uber', ' uber ', 'ÚBER', 'uBeR'])('RN-34: "%s" equivale a "Uber"', (texto) => {
      expect(Concepto.crear(texto).equivaleA(Concepto.crear('Uber'))).toBe(true);
      expect(Concepto.crear('Uber').equivaleA(Concepto.crear(texto))).toBe(true);
    });

    it('RN-34: "Ubr" no equivale a "Uber" (variante con otra escritura)', () => {
      expect(Concepto.crear('Ubr').equivaleA(Concepto.crear('Uber'))).toBe(false);
    });

    it('RN-34 (decisión 1): "Año" no equivale a "Ano", pero sí a "AÑO"', () => {
      expect(Concepto.crear('Año').equivaleA(Concepto.crear('Ano'))).toBe(false);
      expect(Concepto.crear('Año').equivaleA(Concepto.crear('AÑO'))).toBe(true);
    });

    it('RN-39: el largo sigue contando sobre la escritura limpia, con tildes y ñ', () => {
      const texto = `Ñandú ${'á'.repeat(34)}`;
      expect(texto).toHaveLength(40);
      expect(Concepto.crear(texto).normalizado).toBe(`ñandu ${'a'.repeat(34)}`);
      expect(() => Concepto.crear(`${texto}x`)).toThrowRegla('RN-39');
    });
  });
});
