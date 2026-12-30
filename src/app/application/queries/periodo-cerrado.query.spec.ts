import {
  PeriodoBuilder,
  unPeriodo,
  unPeriodoComoElDeLaVision,
} from '../../../testing/builders/periodo.builder';
import { puertosEnMemoria } from '../../../testing/puertos-en-memoria';
import { PeriodoCerradoQuery } from './periodo-cerrado.query';

const consultar = async (periodo: PeriodoBuilder, id = 'p') => {
  // Hoy es muy posterior al cierre: no tiene que influir en el detalle.
  const { periodos } = puertosEnMemoria('2027-01-20');
  await periodos.guardar(periodo.id('p').build());
  return new PeriodoCerradoQuery(periodos).ejecutar(id);
};

// H6.3 — Detalle de un período cerrado (P11, F08).
describe('PeriodoCerradoQuery', () => {
  it('RN-28, RN-45: trae el nombre con la fecha de cierre, el resultado y la decisión', async () => {
    const detalle = await consultar(
      unPeriodoComoElDeLaVision().cerradoEl('2026-11-03', {
        resultado: 141_000,
        decision: 'arrastrar',
      }),
    );
    expect(detalle).toMatchObject({
      id: 'p',
      nombre: 'Período del 01/11 al 03/11',
      resultado: 14_100_000,
      tono: 'ok',
      decision: 'arrastrar',
    });
  });

  it('F08: una fila por día, del cierre al inicio, aunque hoy sea posterior', async () => {
    const detalle = await consultar(unPeriodoComoElDeLaVision().cerradoEl('2026-11-03'));
    const dias = detalle?.dias ?? [];
    expect(dias.map((d) => [d.fecha.iso, d.gasto, d.semaforo])).toEqual([
      ['2026-11-03', 0, 'ok'],
      ['2026-11-02', 700_000, 'bad'],
      ['2026-11-01', 400_000, 'ok'],
    ]);
    // El presupuesto se reparte hasta el fin estimado, no hasta el cierre (RN-18).
    expect(dias[0]?.presupuesto).toBeCloseToPesos(5_035.71);
    expect(dias[1]?.saldo).toBeCloseToPesos(-1_965.52);
    expect(dias[2]?.saldo).toBeCloseToPesos(1_000);
    expect(detalle?.conteo).toEqual({ ok: 2, warn: 0, bad: 1 });
  });

  it('N6: un resultado negativo va en tono "bad" y con la decisión de descartar', async () => {
    const detalle = await consultar(
      unPeriodo().cerradoEl('2026-11-03', { resultado: -10, decision: 'descartar' }),
    );
    expect(detalle).toMatchObject({ resultado: -1_000, tono: 'bad', decision: 'descartar' });
  });

  it('no hay detalle si el período está abierto o no existe', async () => {
    expect(await consultar(unPeriodo())).toBeNull();
    expect(await consultar(unPeriodo().cerradoEl('2026-11-03'), 'no-existe')).toBeNull();
  });
});
