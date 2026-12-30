import { unPeriodo, unPeriodoComoElDeLaVision } from '../../../testing/builders/periodo.builder';
import { fecha, pesos } from '../../../testing/fechas';
import { puertosEnMemoria } from '../../../testing/puertos-en-memoria';
import { CierreDto } from '../dto/cierre.dto';
import { CerrarPeriodo } from './cerrar-periodo';

const dto = (cambios: Partial<CierreDto> = {}): CierreDto => ({
  decision: 'arrastrar',
  fijosAlEstimado: true,
  confirmado: true,
  ...cambios,
});

/** El ejemplo de la visión (§7), con hoy = 03/11 y Alquiler sin monto real. */
const preparar = async (conPeriodo = true) => {
  const puertos = puertosEnMemoria('2026-11-03');
  if (conPeriodo) await puertos.periodos.guardar(unPeriodoComoElDeLaVision().id('actual').build());
  const { periodos, reloj, uow } = puertos;
  return { ...puertos, cerrar: new CerrarPeriodo(periodos, reloj, uow) };
};

// H6.1 — Cerrar el período (P13, F09).
describe('CerrarPeriodo', () => {
  it('RN-28: guarda la fecha, el resultado, la decisión y el orden, y devuelve el período', async () => {
    const { cerrar, periodos } = await preparar();
    const cerrado = await cerrar.ejecutar(dto());
    const esperado = {
      tipo: 'cerrado',
      fechaCierre: fecha('2026-11-03'),
      resultado: pesos(141_000),
      decision: 'arrastrar',
      orden: 1,
    };
    expect(cerrado.id).toBe('actual');
    expect(cerrado.estado).toEqual(esperado);
    expect(await periodos.abierto()).toBeNull();
    expect((await periodos.porId('actual'))?.estado).toEqual(esperado);
  });

  it('RN-28: guarda la decisión de descartar, con el resultado', async () => {
    const { cerrar, periodos } = await preparar();
    await cerrar.ejecutar(dto({ decision: 'descartar' }));
    expect((await periodos.porId('actual'))?.estado).toMatchObject({
      decision: 'descartar',
      resultado: pesos(141_000),
    });
  });

  it('RN-26: la fecha de cierre es el día real al confirmar', async () => {
    const { cerrar, periodos, reloj } = await preparar();
    reloj.avanzar(1);
    await cerrar.ejecutar(dto());
    const cerrado = await periodos.porId('actual');
    expect(cerrado?.estado).toMatchObject({ fechaCierre: fecha('2026-11-04') });
    expect(cerrado?.nombre()).toBe('Período del 01/11 al 04/11');
  });

  it('N9: el segundo cierre lleva el orden 2', async () => {
    const { cerrar, periodos } = await preparar();
    await periodos.guardar(
      unPeriodo().id('viejo').desde('2026-10-01').cerradoEl('2026-10-31', { orden: 1 }).build(),
    );
    expect((await cerrar.ejecutar(dto())).estado).toMatchObject({ orden: 2 });
  });

  it('N9: el orden sigue al último cierre, aunque el reloj haya retrocedido', async () => {
    const { cerrar, periodos } = await preparar();
    for (const [id, cierre, orden] of [
      ['a', '2026-11-20', 4],
      ['b', '2026-11-25', 3],
    ] as const) {
      await periodos.guardar(
        unPeriodo().id(id).desde('2026-10-01').cerradoEl(cierre, { orden }).build(),
      );
    }
    expect((await cerrar.ejecutar(dto())).estado).toMatchObject({
      fechaCierre: fecha('2026-11-03'),
      orden: 5,
    });
  });

  it.each([
    ['RN-26', { confirmado: false }],
    ['RN-27', { fijosAlEstimado: false }],
  ])('%s: si falta una casilla, no guarda nada', async (codigo, cambios) => {
    const { cerrar, periodos } = await preparar();
    const guardar = vi.spyOn(periodos, 'guardar');
    await expect(cerrar.ejecutar(dto(cambios))).rejects.toMatchObject({ codigo });
    expect(guardar).not.toHaveBeenCalled();
    expect((await periodos.abierto())?.id).toBe('actual');
  });

  it('RN-43: sin un período abierto no se puede cerrar', async () => {
    const { cerrar } = await preparar(false);
    await expect(cerrar.ejecutar(dto())).rejects.toMatchObject({
      codigo: 'RN-43',
      message: 'No hay un período abierto.',
    });
  });
});
