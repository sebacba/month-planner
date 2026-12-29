import { unaPlantilla } from '../../../testing/builders/plantilla.builder';
import { puertosEnMemoria } from '../../../testing/puertos-en-memoria';
import { PanelHoyQuery } from '../queries/panel-hoy.query';
import { IniciarPeriodo } from './iniciar-periodo';

const preparar = (hoy = '2026-11-14') => {
  const puertos = puertosEnMemoria(hoy);
  const { periodos, plantilla, reloj, ids, uow } = puertos;
  return { ...puertos, iniciar: new IniciarPeriodo(periodos, plantilla, reloj, ids, uow) };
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

  describe('H4.1: copia la plantilla de fijos (RN-07)', () => {
    const conPlantilla = async (hoy = '2026-12-01') => {
      const r = preparar(hoy);
      await r.plantilla.guardar(
        unaPlantilla().con('Alquiler', 140_000, 'Hogar').con('Gimnasio', 9_000, 'Salud').build(),
      );
      return r;
    };

    it('RN-07: cada elemento de la plantilla genera un fijo pendiente con alta igual al inicio', async () => {
      const { iniciar, periodos } = await conPlantilla('2026-12-01');
      await iniciar.ejecutar();
      const fijos = (await periodos.abierto())?.fijos ?? [];
      expect(
        fijos.map((f) => [
          f.concepto.texto,
          f.categoria,
          f.estimado.centavos,
          f.fechaAlta.iso,
          f.estado.tipo,
        ]),
      ).toEqual([
        ['Alquiler', 'Hogar', 14_000_000, '2026-12-01', 'pendiente'],
        ['Gimnasio', 'Salud', 900_000, '2026-12-01', 'pendiente'],
      ]);
    });

    it('D-T6: el período y cada fijo reciben un id nuevo del generador', async () => {
      const { iniciar } = await conPlantilla();
      const p = await iniciar.ejecutar();
      expect([p.id, ...p.fijos.map((f) => f.id)]).toEqual(['id-1', 'id-2', 'id-3']);
    });

    it('RN-41: un período que arranca con fijos de la plantilla no muestra el aviso de fijos', async () => {
      const { iniciar, periodos, reloj } = await conPlantilla();
      await iniciar.ejecutar();
      const panel = await new PanelHoyQuery(periodos, reloj).ejecutar();
      expect(panel?.avisos).toEqual(['cargar-ingresos']);
    });

    it('RN-07: iniciar no cambia la plantilla', async () => {
      const { iniciar, plantilla } = await conPlantilla();
      await iniciar.ejecutar();
      expect((await plantilla.obtener()).items).toHaveLength(2);
    });

    it('RN-07: con la plantilla vacía, el período arranca sin fijos', async () => {
      const { iniciar } = preparar();
      expect((await iniciar.ejecutar()).fijos).toEqual([]);
    });
  });
});
