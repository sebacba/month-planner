import { unPeriodo } from '../../../testing/builders/periodo.builder';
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

  describe('H6.2: arrastre del período anterior (RN-25)', () => {
    const cerrado = (
      id: string,
      cierre: string,
      datos: { resultado: number; decision: 'arrastrar' | 'descartar'; orden: number },
    ) => unPeriodo().id(id).desde('2026-11-01').cerradoEl(cierre, datos).build();

    it.each`
      decision       | resultado  | arrastre
      ${'arrastrar'} | ${141_000} | ${141_000}
      ${'arrastrar'} | ${-55_000} | ${-55_000}
      ${'descartar'} | ${141_000} | ${0}
      ${'descartar'} | ${-55_000} | ${0}
    `(
      'RN-25: $decision un resultado de $resultado → arranca con $arrastre',
      async ({ decision, resultado, arrastre }) => {
        const { iniciar, periodos } = preparar();
        await periodos.guardar(cerrado('viejo', '2026-11-14', { resultado, decision, orden: 1 }));
        await iniciar.ejecutar();
        expect((await periodos.abierto())?.arrastre.centavos).toBeCloseToPesos(arrastre);
      },
    );

    it('RN-25, N9: usa el que se cerró último, aunque otro tenga una fecha posterior', async () => {
      const { iniciar, periodos } = preparar();
      await periodos.guardar(
        cerrado('ultimo', '2026-11-10', { resultado: 700, decision: 'arrastrar', orden: 2 }),
      );
      await periodos.guardar(
        cerrado('anterior', '2026-11-12', { resultado: 300, decision: 'arrastrar', orden: 1 }),
      );
      expect((await iniciar.ejecutar()).arrastre.centavos).toBeCloseToPesos(700);
    });

    it('RN-01, RN-07: el mismo día del cierre, con la plantilla y el arrastre juntos', async () => {
      const { iniciar, periodos, plantilla } = preparar('2026-11-14');
      await plantilla.guardar(unaPlantilla().con('Alquiler', 140_000).build());
      await periodos.guardar(
        cerrado('viejo', '2026-11-14', { resultado: 156_000, decision: 'arrastrar', orden: 1 }),
      );
      const p = await iniciar.ejecutar();
      expect(p.nombre()).toBe('Período del 14/11 al 13/12');
      expect(p.fijos.map((f) => f.concepto.texto)).toEqual(['Alquiler']);
      expect(p.arrastre.centavos).toBeCloseToPesos(156_000);
    });
  });
});
