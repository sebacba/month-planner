import { unPeriodoComoElDeLaVision } from '../../../testing/builders/periodo.builder';
import { puertosEnMemoria } from '../../../testing/puertos-en-memoria';
import { HistorialQuery } from '../queries/historial.query';
import { CambiarFinEstimado } from './cambiar-fin-estimado';

/** El ejemplo de la visión (§7), con hoy = 03/11. */
const preparar = async (conPeriodo = true) => {
  const puertos = puertosEnMemoria('2026-11-03');
  if (conPeriodo) await puertos.periodos.guardar(unPeriodoComoElDeLaVision().build());
  const { periodos, reloj, uow } = puertos;
  const fin = async () => (await periodos.abierto())?.finEstimado.iso;
  return { ...puertos, fin, cambiar: new CambiarFinEstimado(periodos, reloj, uow) };
};

// H5.1 — Cambiar el fin estimado (P12, RN-42).
describe('CambiarFinEstimado', () => {
  it('RN-42: guarda la fecha nueva y la devuelve', async () => {
    const { cambiar, fin } = await preparar();
    expect((await cambiar.ejecutar('2026-12-10')).iso).toBe('2026-12-10');
    expect(await fin()).toBe('2026-12-10');
  });

  it('RN-17: el historial se recalcula completo con la fecha nueva', async () => {
    const { cambiar, periodos, reloj } = await preparar();
    await cambiar.ejecutar('2026-12-10');
    const historial = await new HistorialQuery(periodos, reloj).ejecutar();
    const [del03, del02, del01] = historial?.dias ?? [];
    expect(del01?.presupuesto).toBeCloseToPesos(3_750);
    expect(del01?.saldo).toBeCloseToPesos(-250);
    expect(del02?.presupuesto).toBeCloseToPesos(3_743.59);
    expect(del02?.saldo).toBeCloseToPesos(-3_256.41);
    expect(del03?.presupuesto).toBeCloseToPesos(3_710.53);
    expect(historial?.conteo).toEqual({ ok: 1, warn: 0, bad: 2 });
  });

  it('RN-42 (N5): vale el día real al guardar, también en el mensaje', async () => {
    const { cambiar, reloj, fin } = await preparar();
    reloj.avanzar(1);
    await expect(cambiar.ejecutar('2026-11-03')).rejects.toMatchObject({
      codigo: 'RN-42',
      message: 'Elegí una fecha desde hoy, 04/11, en adelante.',
    });
    expect(await fin()).toBe('2026-11-30');
  });

  it.each(['2026-11-02', null])('RN-42: con la fecha %s no guarda nada', async (valor) => {
    const { cambiar, periodos, fin } = await preparar();
    const guardar = vi.spyOn(periodos, 'guardar');
    await expect(cambiar.ejecutar(valor)).rejects.toMatchObject({ codigo: 'RN-42' });
    expect(guardar).not.toHaveBeenCalled();
    expect(await fin()).toBe('2026-11-30');
  });

  it('RN-43: sin un período abierto no se puede cambiar', async () => {
    const { cambiar } = await preparar(false);
    await expect(cambiar.ejecutar('2026-12-10')).rejects.toMatchObject({ codigo: 'RN-43' });
  });
});
