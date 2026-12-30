import { unPeriodo } from '../../../testing/builders/periodo.builder';
import { fecha } from '../../../testing/fechas';
import { puertosEnMemoria } from '../../../testing/puertos-en-memoria';
import { EstadoAppQuery } from './estado-app.query';

describe('EstadoAppQuery', () => {
  it('RN-43: sin períodos, la app queda en el primer uso con la propuesta de inicio hoy', async () => {
    const { periodos, reloj } = puertosEnMemoria('2026-11-14');
    const estado = await new EstadoAppQuery(periodos, reloj).ejecutar();
    expect(estado.tipo).toBe('sin-periodos');
    if (estado.tipo !== 'sin-periodos') return;
    expect(estado.inicioPropuesto.iso).toBe('2026-11-14');
    expect(estado.finEstimadoPropuesto.iso).toBe('2026-12-13');
  });

  it('con un período abierto, la app se usa normalmente', async () => {
    const { periodos, reloj } = puertosEnMemoria();
    await periodos.guardar(unPeriodo().build());
    expect(await new EstadoAppQuery(periodos, reloj).ejecutar()).toEqual({ tipo: 'abierto' });
  });

  describe('después del cierre (H6.2, RN-44)', () => {
    it('RN-44, N9: queda en "post-cierre" con los datos del último que se cerró', async () => {
      const { periodos, reloj } = puertosEnMemoria('2026-11-20');
      await periodos.guardar(
        unPeriodo()
          .id('ultimo')
          .desde('2026-11-01')
          .cerradoEl('2026-11-14', { resultado: 141_000, decision: 'arrastrar', orden: 2 })
          .build(),
      );
      await periodos.guardar(
        unPeriodo()
          .id('anterior')
          .desde('2026-10-01')
          .cerradoEl('2026-11-15', { resultado: 9, decision: 'descartar', orden: 1 })
          .build(),
      );
      expect(await new EstadoAppQuery(periodos, reloj).ejecutar()).toEqual({
        tipo: 'post-cierre',
        inicio: fecha('2026-11-01'),
        fechaCierre: fecha('2026-11-14'),
        hoy: fecha('2026-11-20'),
        resultado: 14_100_000,
        tono: 'ok',
        decision: 'arrastrar',
        arrastreSiguiente: 14_100_000,
      });
    });

    it.each`
      decision       | arrastreSiguiente
      ${'arrastrar'} | ${-5_500_000}
      ${'descartar'} | ${0}
    `(
      'RN-25: con un resultado negativo y la decisión de $decision, el próximo arrancaría con $arrastreSiguiente',
      async ({ decision, arrastreSiguiente }) => {
        const { periodos, reloj } = puertosEnMemoria('2026-11-14');
        await periodos.guardar(
          unPeriodo().cerradoEl('2026-11-14', { resultado: -55_000, decision }).build(),
        );
        expect(await new EstadoAppQuery(periodos, reloj).ejecutar()).toMatchObject({
          tipo: 'post-cierre',
          resultado: -5_500_000,
          tono: 'bad',
          decision,
          arrastreSiguiente,
        });
      },
    );

    it('RN-44: con un período abierto, los cerrados no bloquean la app', async () => {
      const { periodos, reloj } = puertosEnMemoria('2026-11-14');
      await periodos.guardar(unPeriodo().id('viejo').cerradoEl('2026-11-14').build());
      await periodos.guardar(unPeriodo().id('actual').desde('2026-11-14').build());
      expect(await new EstadoAppQuery(periodos, reloj).ejecutar()).toEqual({ tipo: 'abierto' });
    });
  });
});
