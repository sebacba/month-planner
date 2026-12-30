import { unPeriodo } from '../../../testing/builders/periodo.builder';
import { puertosEnMemoria } from '../../../testing/puertos-en-memoria';
import { MovimientosQuery } from './movimientos.query';

const consultar = async (configurar = unPeriodo()) => {
  const { periodos, reloj } = puertosEnMemoria('2026-11-14');
  await periodos.guardar(configurar.build());
  return new MovimientosQuery(periodos, reloj).ejecutar();
};

describe('MovimientosQuery (P06)', () => {
  it('sin un período abierto no hay movimientos', async () => {
    const { periodos, reloj } = puertosEnMemoria();
    expect(await new MovimientosQuery(periodos, reloj).ejecutar()).toBeNull();
  });

  it('informa el rango de fechas para editar (RN-03, RN-04)', async () => {
    const r = await consultar(unPeriodo().desde('2026-11-01'));
    expect(r?.inicio.iso).toBe('2026-11-01');
    expect(r?.hoy.iso).toBe('2026-11-14');
  });

  it('gastos por día con sus totales y el total del período', async () => {
    const r = await consultar(
      unPeriodo()
        .conGasto('2026-11-02', 1_000, 'Uber', 'Transporte')
        .conGasto('2026-11-03', 2_000, null, 'Salud')
        .conGasto('2026-11-02', 500),
    );
    expect(r?.totalGastos).toBe(350_000);
    expect(r?.diasGastos).toEqual([
      {
        fecha: expect.objectContaining({ iso: '2026-11-03' }),
        total: 200_000,
        gastos: [expect.objectContaining({ id: 'gasto-2', concepto: null, categoria: 'Salud' })],
      },
      {
        fecha: expect.objectContaining({ iso: '2026-11-02' }),
        total: 150_000,
        gastos: [
          expect.objectContaining({ id: 'gasto-3', monto: 50_000 }),
          expect.objectContaining({ id: 'gasto-1', concepto: 'Uber' }),
        ],
      },
    ]);
  });

  it('ingresos del más reciente al más antiguo, con el total', async () => {
    const r = await consultar(
      unPeriodo()
        .conIngreso('2026-11-01', 300_000, 'Sueldo')
        .conIngreso('2026-11-10', 20_000, 'Venta'),
    );
    expect(r?.totalIngresos).toBe(32_000_000);
    expect(r?.ingresos).toEqual([
      {
        id: 'ingreso-2',
        fecha: expect.objectContaining({ iso: '2026-11-10' }),
        concepto: 'Venta',
        monto: 2_000_000,
      },
      {
        id: 'ingreso-1',
        fecha: expect.objectContaining({ iso: '2026-11-01' }),
        concepto: 'Sueldo',
        monto: 30_000_000,
      },
    ]);
  });

  it('sin movimientos, las listas están vacías', async () => {
    const r = await consultar();
    expect([r?.totalGastos, r?.diasGastos, r?.totalIngresos, r?.ingresos]).toEqual([0, [], 0, []]);
  });

  it.each`
    arrastre   | centavos
    ${16_000}  | ${1_600_000}
    ${-55_000} | ${-5_500_000}
    ${0}       | ${0}
  `(
    'RN-25 (H6.4): informa el arrastre de $arrastre aparte del total de ingresos',
    async ({ arrastre, centavos }) => {
      const r = await consultar(
        unPeriodo().conArrastre(arrastre).conIngreso('2026-11-01', 300_000),
      );
      expect(r?.arrastre).toBe(centavos);
      expect(r?.totalIngresos).toBe(30_000_000);
      expect(r?.ingresos).toHaveLength(1);
    },
  );
});
