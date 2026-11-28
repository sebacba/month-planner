import { unPeriodo } from '../../../testing/builders/periodo.builder';
import { ResumenMovimientos } from './resumen-movimientos';

describe('ResumenMovimientos (P06)', () => {
  const periodo = unPeriodo()
    .conIngreso('2026-11-01', 300_000, 'Sueldo')
    .conIngreso('2026-11-10', 20_000, 'Venta')
    .conIngreso('2026-11-01', 5_000, 'Regalo')
    .conGasto('2026-11-02', 1_000, 'Uber')
    .conGasto('2026-11-04', 2_000, 'Farmacia')
    .conGasto('2026-11-02', 500.5)
    .build();
  const resumen = ResumenMovimientos.resumir(periodo);

  it('total gastado en el período', () => {
    expect(resumen.gastos.total).toBe(350_050);
  });

  it('gastos agrupados por día, del más reciente al más antiguo, con el total de cada día', () => {
    expect(
      resumen.gastos.dias.map((d) => [d.fecha.iso, d.total, d.gastos.map((g) => g.id)]),
    ).toEqual([
      ['2026-11-04', 200_000, ['gasto-2']],
      ['2026-11-02', 150_050, ['gasto-3', 'gasto-1']],
    ]);
  });

  it('total de ingresos del período', () => {
    expect(resumen.ingresos.total).toBe(32_500_000);
  });

  it('ingresos por fecha, del más reciente al más antiguo; en la misma fecha, el último cargado primero', () => {
    expect(resumen.ingresos.lista.map((i) => i.id)).toEqual([
      'ingreso-2',
      'ingreso-3',
      'ingreso-1',
    ]);
  });

  it('sin movimientos, todo vale cero y las listas están vacías', () => {
    const vacio = ResumenMovimientos.resumir(unPeriodo().build());
    expect(vacio).toEqual({ gastos: { total: 0, dias: [] }, ingresos: { total: 0, lista: [] } });
  });
});
