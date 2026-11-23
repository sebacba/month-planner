import { unPeriodo } from '../../../testing/builders/periodo.builder';
import { puertosEnMemoria } from '../../../testing/puertos-en-memoria';
import { PanelHoyQuery } from './panel-hoy.query';

const consultar = async (hoy: string, configurar = unPeriodo()) => {
  const { periodos, reloj } = puertosEnMemoria(hoy);
  await periodos.guardar(configurar.build());
  return new PanelHoyQuery(periodos, reloj).ejecutar();
};

describe('PanelHoyQuery', () => {
  it('sin un período abierto no hay panel', async () => {
    const { periodos, reloj } = puertosEnMemoria();
    expect(await new PanelHoyQuery(periodos, reloj).ejecutar()).toBeNull();
  });

  it('RN-45: encabezado con el nombre del período, el día y el fin estimado', async () => {
    const panel = await consultar(
      '2026-11-14',
      unPeriodo().desde('2026-11-01').hasta('2026-11-30'),
    );
    expect(panel?.nombre).toBe('Período del 01/11 al 30/11');
    expect(panel?.hoy.iso).toBe('2026-11-14');
    expect(panel?.inicio.iso).toBe('2026-11-01');
    expect(panel?.finEstimado.iso).toBe('2026-11-30');
    expect(panel?.dia.diaDelPeriodo).toBe(14);
  });

  it('RN-41: sin ingresos, muestra el aviso "Cargá tus ingresos del mes" y oculta la tarjeta (O3)', async () => {
    const panel = await consultar('2026-11-14');
    expect(panel?.avisos).toEqual(['cargar-ingresos']);
    expect(panel?.mostrarTarjeta).toBe(false);
  });

  it('RN-41: con el primer ingreso, el aviso desaparece y se muestra la tarjeta', async () => {
    const panel = await consultar('2026-11-14', unPeriodo().conIngreso('2026-11-14', 170_000));
    expect(panel?.avisos).toEqual([]);
    expect(panel?.mostrarTarjeta).toBe(true);
  });

  it('RN-18 a RN-20: "Hoy podés gastar" vale ingresos ÷ días restantes', async () => {
    const panel = await consultar(
      '2026-11-14',
      unPeriodo().hasta('2026-11-30').conIngreso('2026-11-14', 170_000),
    );
    expect(panel?.dia.diasRestantes).toBe(17);
    expect(panel?.dia.presupuesto).toBeCloseToPesos(10_000);
    expect(panel?.dia.saldo).toBeCloseToPesos(10_000);
    expect(panel?.dia.disponiblePeriodo).toBeCloseToPesos(170_000);
    expect(panel?.dia.semaforo).toBe('ok');
  });

  it('RN-17: el panel se calcula con los movimientos vigentes de hoy', async () => {
    const panel = await consultar(
      '2026-11-03',
      unPeriodo()
        .conIngreso('2026-11-01', 300_000)
        .conFijo((f) => f.estimado(140_000))
        .conFijo((f) => f.estimado(10_000).pagado(8_000, '2026-11-03'))
        .conGasto('2026-11-01', 4_000)
        .conGasto('2026-11-02', 7_000),
    );
    expect(panel?.dia.presupuesto).toBeCloseToPesos(5_035.71, 2);
  });

  it('RN-42: después del fin estimado, todo el disponible queda para hoy', async () => {
    const panel = await consultar(
      '2026-12-02',
      unPeriodo().hasta('2026-11-30').conIngreso('2026-11-01', 30_000),
    );
    expect(panel?.dia.diasRestantes).toBe(1);
    expect(panel?.dia.saldo).toBeCloseToPesos(30_000);
  });
});
