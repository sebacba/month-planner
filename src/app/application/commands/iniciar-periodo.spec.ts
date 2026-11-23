import { puertosEnMemoria } from '../../../testing/puertos-en-memoria';
import { IniciarPeriodo } from './iniciar-periodo';

const preparar = (hoy = '2026-11-14') => {
  const puertos = puertosEnMemoria(hoy);
  const { periodos, reloj, ids, uow } = puertos;
  return { ...puertos, iniciar: new IniciarPeriodo(periodos, reloj, ids, uow) };
};

describe('IniciarPeriodo', () => {
  it('RN-01: crea y guarda un período abierto que empieza hoy', async () => {
    const { iniciar, periodos } = preparar('2026-11-14');
    const p = await iniciar.ejecutar();
    expect(p.inicio.iso).toBe('2026-11-14');
    expect(p.estaAbierto()).toBe(true);
    const guardado = await periodos.abierto();
    expect(guardado?.id).toBe(p.id);
  });

  it('RN-42: con el fin estimado por defecto', async () => {
    const { iniciar } = preparar('2026-11-01');
    expect((await iniciar.ejecutar()).nombre()).toBe('Período del 01/11 al 30/11');
  });

  it('RN-02: no se puede iniciar un período si ya hay uno abierto', async () => {
    const { iniciar } = preparar();
    await iniciar.ejecutar();
    await expect(iniciar.ejecutar()).rejects.toMatchObject({
      codigo: 'RN-02',
      message: 'Ya hay un período abierto.',
    });
  });
});
