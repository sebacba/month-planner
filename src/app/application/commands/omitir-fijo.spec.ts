import { unPeriodo } from '../../../testing/builders/periodo.builder';
import { puertosEnMemoria } from '../../../testing/puertos-en-memoria';
import { PanelHoyQuery } from '../queries/panel-hoy.query';
import { OmitirFijo } from './omitir-fijo';

/** Sueldo $ 300.000 · fijo-1 Alquiler $ 140.000 pendiente · fijo-2 Luz pagada $ 8.000 el 03/11. */
const preparar = async (hoy = '2026-11-14', conPeriodo = true) => {
  const puertos = puertosEnMemoria(hoy);
  if (conPeriodo) {
    await puertos.periodos.guardar(
      unPeriodo()
        .id('p')
        .desde('2026-11-01')
        .hasta('2026-11-30')
        .conIngreso('2026-11-01', 300_000)
        .conFijo((f) => f.concepto('Alquiler').estimado(140_000))
        .conFijo((f) => f.concepto('Luz').estimado(10_000).pagado(8_000, '2026-11-03'))
        .build(),
    );
  }
  const { periodos, reloj, uow } = puertos;
  const fijo = async (id: string) => (await periodos.abierto())?.fijos.find((f) => f.id === id);
  return { ...puertos, fijo, omitir: new OmitirFijo(periodos, reloj, uow) };
};

// H4.4 — «Omitir este mes» (RN-09, D-N1) y lo que se libera (D-T7).
describe('OmitirFijo', () => {
  it('RN-09: el fijo pendiente queda omitido y se guarda', async () => {
    const { omitir, fijo } = await preparar();
    await omitir.ejecutar('fijo-1');
    expect((await fijo('fijo-1'))?.estado).toEqual({ tipo: 'omitido' });
  });

  it('D-T7: devuelve el concepto y lo que el fijo descontaba hoy ("Se liberan $X")', async () => {
    const { omitir } = await preparar();
    expect(await omitir.ejecutar('fijo-1')).toEqual({
      id: 'fijo-1',
      concepto: 'Alquiler',
      liberado: 14_000_000,
    });
  });

  it('RN-12, RN-13: al omitirlo deja de contar y el presupuesto de hoy sube', async () => {
    const { omitir, periodos, reloj } = await preparar();
    const panel = new PanelHoyQuery(periodos, reloj);
    const antes = (await panel.ejecutar())?.dia.fijosComprometidos;
    await omitir.ejecutar('fijo-1');
    const despues = (await panel.ejecutar())?.dia.fijosComprometidos;
    expect(antes).toBe(14_800_000);
    expect(despues).toBe(800_000);
  });

  it('RN-09, D-N1: un fijo con monto real cargado no se puede omitir', async () => {
    const { omitir, fijo } = await preparar();
    await expect(omitir.ejecutar('fijo-2')).rejects.toMatchObject({ codigo: 'RN-09' });
    expect((await fijo('fijo-2'))?.estado.tipo).toBe('pagado');
  });

  it('RN-43: sin un período abierto no se pueden omitir fijos', async () => {
    const { omitir } = await preparar('2026-11-14', false);
    await expect(omitir.ejecutar('fijo-1')).rejects.toMatchObject({ codigo: 'RN-43' });
  });
});
