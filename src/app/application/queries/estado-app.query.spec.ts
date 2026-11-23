import { unPeriodo } from '../../../testing/builders/periodo.builder';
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
});
