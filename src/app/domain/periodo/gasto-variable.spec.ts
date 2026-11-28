import { fecha, pesos } from '../../../testing/fechas';
import { Categoria } from '../catalogo/categoria';
import { Concepto } from '../catalogo/concepto';
import { Monto } from '../shared/monto';
import { GastoVariable } from './gasto-variable';

const crear = (monto: Monto, concepto: Concepto | null = null, categoria: Categoria = 'Otros') =>
  GastoVariable.crear({
    id: 'g-1',
    fecha: fecha('2026-11-02'),
    concepto,
    categoria,
    monto,
    creadoEn: 42,
  });

describe('GastoVariable', () => {
  it('guarda sus datos, con concepto opcional (RN-29) y categoría (RN-33)', () => {
    const g = crear(pesos(7_000), null, 'Transporte');
    expect(g.id).toBe('g-1');
    expect(g.fecha.iso).toBe('2026-11-02');
    expect(g.concepto).toBeNull();
    expect(g.categoria).toBe('Transporte');
    expect(g.monto.centavos).toBe(700_000);
    expect(g.creadoEn).toBe(42);
    expect(crear(pesos(1), Concepto.crear('Uber')).concepto?.texto).toBe('Uber');
  });

  it.each([0, -1])('RN-15: el monto tiene que ser mayor a cero (%s)', (valor) => {
    expect(() => crear(pesos(valor))).toThrowRegla('RN-15');
  });

  it('RN-32: rechaza una categoría que no está en la lista cerrada', () => {
    expect(() => crear(pesos(1), null, 'Mascotas' as Categoria)).toThrowRegla('RN-32');
  });
});
