import { aCategoria, CATEGORIA_POR_DEFECTO, CATEGORIAS } from './categoria';

describe('Categoria', () => {
  it('RN-32: es la lista cerrada de F06, en ese orden', () => {
    expect(CATEGORIAS).toEqual([
      'Alimentos',
      'Transporte',
      'Salidas',
      'Hogar',
      'Salud',
      'Educación',
      'Ocio',
      'Otros',
    ]);
  });

  it('RN-32: la lista no se puede modificar', () => {
    expect(Object.isFrozen(CATEGORIAS)).toBe(true);
  });

  it('RN-16: la categoría por defecto de un gasto variable es "Otros"', () => {
    expect(CATEGORIA_POR_DEFECTO).toBe('Otros');
  });

  it.each([...CATEGORIAS])('RN-32: acepta "%s"', (valor) => {
    expect(aCategoria(valor)).toBe(valor);
  });

  it('RN-32: rechaza una categoría que no está en la lista', () => {
    expect(() => aCategoria('Mascotas')).toThrowRegla('RN-32');
    expect(() => aCategoria('Mascotas')).toThrow('La categoría «Mascotas» no existe.');
    expect(() => aCategoria('otros')).toThrowRegla('RN-32');
  });

  it('RN-33: la categoría es obligatoria', () => {
    expect(() => aCategoria('')).toThrowRegla('RN-33');
    expect(() => aCategoria('')).toThrow('Elegí una categoría.');
  });
});
