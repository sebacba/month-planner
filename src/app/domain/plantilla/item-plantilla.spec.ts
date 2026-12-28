import { pesos } from '../../../testing/fechas';
import { Concepto } from '../catalogo/concepto';
import { ItemPlantilla } from './item-plantilla';

const item = (estimado: number) =>
  ItemPlantilla.crear({
    id: 'item-luz',
    concepto: Concepto.crear('Luz'),
    categoria: 'Hogar',
    estimado: pesos(estimado),
  });

// H4.1 — F02: la plantilla tiene concepto, categoría y monto estimado.
describe('ItemPlantilla', () => {
  it('F02, RN-33: guarda el concepto, la categoría y el estimado', () => {
    const i = item(10_000);
    expect(i.id).toBe('item-luz');
    expect(i.concepto.texto).toBe('Luz');
    expect(i.categoria).toBe('Hogar');
    expect(i.estimado.centavos).toBe(1_000_000);
  });

  it('RN-11: el estimado puede ser cero', () => {
    expect(item(0).estimado.centavos).toBe(0);
  });

  it('RN-11: el estimado no puede ser negativo', () => {
    expect(() => item(-1)).toThrowRegla('RN-11');
    expect(() => item(-1)).toThrow('Ingresá un monto estimado válido (puede ser cero).');
  });

  it('RN-39: el concepto ya llega validado (hasta 40 caracteres)', () => {
    expect(() =>
      ItemPlantilla.crear({
        id: 'x',
        concepto: Concepto.crear('x'.repeat(41)),
        categoria: 'Hogar',
        estimado: pesos(1),
      }),
    ).toThrowRegla('RN-39');
  });
});
