import { fecha, pesos } from '../../../testing/fechas';
import { Concepto } from '../catalogo/concepto';
import { Monto } from '../shared/monto';
import { Ingreso } from './ingreso';

const crear = (monto: Monto) =>
  Ingreso.crear({
    id: 'i-1',
    fecha: fecha('2026-11-01'),
    concepto: Concepto.crear('Sueldo'),
    monto,
  });

describe('Ingreso', () => {
  it('guarda sus datos', () => {
    const i = crear(pesos(300_000));
    expect(i.id).toBe('i-1');
    expect(i.fecha.iso).toBe('2026-11-01');
    expect(i.concepto.texto).toBe('Sueldo');
    expect(i.monto.centavos).toBe(30_000_000);
  });

  it('RN-33: los ingresos no tienen categoría', () => {
    expect('categoria' in crear(pesos(1))).toBe(false);
  });

  it.each([0, -1])('RN-14: el monto tiene que ser mayor a cero (%s)', (valor) => {
    expect(() => crear(pesos(valor))).toThrowRegla('RN-14');
    expect(() => crear(pesos(valor))).toThrow('Ingresá un monto mayor a cero.');
  });
});
