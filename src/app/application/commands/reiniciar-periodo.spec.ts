import { unPeriodo, unPeriodoComoElDeLaVision } from '../../../testing/builders/periodo.builder';
import { instantanea } from '../../../testing/contracts/periodo-repository.contract';
import { puertosEnMemoria } from '../../../testing/puertos-en-memoria';
import { Periodo } from '../../domain/periodo/periodo';
import { PanelHoyQuery } from '../queries/panel-hoy.query';
import { CerrarPeriodo } from './cerrar-periodo';
import { ReiniciarPeriodo } from './reiniciar-periodo';

const preparar = (hoy = '2026-11-14') => {
  const puertos = puertosEnMemoria(hoy);
  const { periodos, uow } = puertos;
  return { ...puertos, reiniciar: new ReiniciarPeriodo(periodos, uow) };
};

const cerrado = (id: string, cierre: string, orden: number) =>
  unPeriodo()
    .id(id)
    .desde('2026-11-01')
    .cerradoEl(cierre, { resultado: 5_000, decision: 'arrastrar', orden })
    .build();

// H6.2 — Reiniciar el último período cerrado (P14, RN-44).
describe('ReiniciarPeriodo', () => {
  it('RN-44: vuelve abierto, con todos sus movimientos y el mismo fin estimado', async () => {
    const { reiniciar, periodos } = preparar();
    await periodos.guardar(
      unPeriodoComoElDeLaVision()
        .id('p')
        .conArrastre(-500)
        .cerradoEl('2026-11-10', { resultado: 140_500, decision: 'arrastrar', orden: 1 })
        .build(),
    );
    const reabierto = await reiniciar.ejecutar();
    const esperado = instantanea(unPeriodoComoElDeLaVision().id('p').conArrastre(-500).build());
    expect(instantanea(reabierto)).toEqual(esperado);
    expect(instantanea((await periodos.abierto()) as Periodo)).toEqual(esperado);
    expect(reabierto.nombre()).toBe('Período del 01/11 al 30/11');
  });

  it('RN-44, N9: reabre solo el que se cerró último, aunque otro tenga una fecha posterior', async () => {
    const { reiniciar, periodos } = preparar();
    await periodos.guardar(cerrado('ultimo', '2026-11-10', 2));
    await periodos.guardar(cerrado('anterior', '2026-11-12', 1));
    expect((await reiniciar.ejecutar()).id).toBe('ultimo');
    expect((await periodos.abierto())?.id).toBe('ultimo');
    expect((await periodos.porId('anterior'))?.estaAbierto()).toBe(false);
  });

  it('RN-02: con otro período abierto no se puede reiniciar', async () => {
    const { reiniciar, periodos } = preparar();
    await periodos.guardar(cerrado('viejo', '2026-11-10', 1));
    await periodos.guardar(unPeriodo().id('actual').desde('2026-11-10').build());
    await expect(reiniciar.ejecutar()).rejects.toMatchObject({
      codigo: 'RN-02',
      message: 'Ya hay un período abierto.',
    });
    expect((await periodos.porId('viejo'))?.estaAbierto()).toBe(false);
  });

  it('RN-44: sin períodos cerrados no hay nada para reiniciar', async () => {
    const { reiniciar } = preparar();
    await expect(reiniciar.ejecutar()).rejects.toMatchObject({
      codigo: 'RN-44',
      message: 'No hay un período cerrado para reiniciar.',
    });
  });

  it('RN-42: reiniciado con el fin estimado vencido, el panel vuelve a avisar', async () => {
    const { reiniciar, periodos, reloj } = preparar('2026-12-02');
    await periodos.guardar(cerrado('p', '2026-12-02', 1));
    await reiniciar.ejecutar();
    const panel = await new PanelHoyQuery(periodos, reloj).ejecutar();
    expect(panel?.avisos).toContain('fin-estimado-vencido');
    expect(panel?.finEstimado.iso).toBe('2026-11-30');
  });

  it('N9: si se vuelve a cerrar, sigue siendo el último', async () => {
    const { reiniciar, periodos, reloj, uow } = preparar();
    await periodos.guardar(cerrado('anterior', '2026-11-14', 1));
    await periodos.guardar(cerrado('ultimo', '2026-11-14', 2));
    await reiniciar.ejecutar();
    await new CerrarPeriodo(periodos, reloj, uow).ejecutar({
      decision: 'descartar',
      fijosAlEstimado: false,
      confirmado: true,
    });
    expect((await periodos.cerrados()).map((p) => p.id)).toEqual(['ultimo', 'anterior']);
  });
});
