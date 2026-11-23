import { fecha, pesos } from '../../../testing/fechas';
import { Concepto } from '../catalogo/concepto';
import { Monto } from '../shared/monto';
import { GastoVariable } from './gasto-variable';

const crear = (monto: Monto, concepto: Concepto | null = null) =>
  GastoVariable.crear({ id: 'g-1', fecha: fecha('2026-11-02'), concepto, monto, creadoEn: 42 });

// En la iteración 1 el gasto variable existe solo en el dominio, para el cálculo (H1.1).
describe('GastoVariable', () => {
  it('guarda sus datos, con concepto opcional', () => {
    const g = crear(pesos(7_000));
    expect(g.id).toBe('g-1');
    expect(g.fecha.iso).toBe('2026-11-02');
    expect(g.concepto).toBeNull();
    expect(g.monto.centavos).toBe(700_000);
    expect(g.creadoEn).toBe(42);
    expect(crear(pesos(1), Concepto.crear('Uber')).concepto?.texto).toBe('Uber');
  });

  it.each([0, -1])('RN-15: el monto tiene que ser mayor a cero (%s)', (valor) => {
    expect(() => crear(pesos(valor))).toThrowRegla('RN-15');
  });
});
