import { textosDe, unCatalogo } from '../../../testing/builders/catalogo.builder';
import { unPeriodo } from '../../../testing/builders/periodo.builder';
import { itemsDe, unaPlantilla } from '../../../testing/builders/plantilla.builder';
import { puertosEnMemoria } from '../../../testing/puertos-en-memoria';
import { NuevoFijoDto } from '../dto/nuevo-fijo.dto';
import { AgregarFijo } from './agregar-fijo';

const preparar = async (hoy = '2026-11-14', conPeriodo = true) => {
  const puertos = puertosEnMemoria(hoy);
  if (conPeriodo) await puertos.periodos.guardar(unPeriodo().id('p').desde('2026-11-01').build());
  const { periodos, plantilla, catalogos, reloj, ids, uow } = puertos;
  return {
    ...puertos,
    conceptos: async () => textosDe(await catalogos.obtener('gasto')),
    fijos: async () => (await periodos.abierto())?.fijos ?? [],
    items: async () => itemsDe(await plantilla.obtener()),
    agregar: new AgregarFijo(periodos, plantilla, catalogos, reloj, ids, uow),
  };
};

const dto = (cambios: Partial<NuevoFijoDto> = {}): NuevoFijoDto => ({
  concepto: 'Internet',
  estimado: 900_000,
  categoria: 'Hogar',
  enPlantilla: true,
  ...cambios,
});

// H4.3 — P09: AgregarFijo (RN-07, RN-08, RN-33, RN-37). Todo en la misma unidad de trabajo (DT-26).
describe('AgregarFijo', () => {
  it('RN-08: agrega al período abierto un fijo pendiente con fecha de alta hoy y lo guarda', async () => {
    const { agregar, fijos } = await preparar('2026-11-14');
    const fijo = await agregar.ejecutar(dto({ concepto: ' Internet ', categoria: 'Educación' }));
    const [guardado] = await fijos();
    expect(fijo.id).toBe('id-1');
    expect(guardado?.id).toBe('id-1');
    expect(guardado?.concepto.texto).toBe('Internet');
    expect(guardado?.categoria).toBe('Educación');
    expect(guardado?.estimado.centavos).toBe(900_000);
    expect(guardado?.fechaAlta.iso).toBe('2026-11-14');
    expect(guardado?.estado).toEqual({ tipo: 'pendiente' });
  });

  it('RN-11: el estimado puede ser cero', async () => {
    const { agregar, fijos } = await preparar();
    await agregar.ejecutar(dto({ estimado: 0 }));
    expect((await fijos())[0]?.estimado.centavos).toBe(0);
  });

  describe('plantilla (RN-07)', () => {
    it('RN-07: con la casilla tildada, el fijo queda también en la plantilla', async () => {
      const { agregar, items } = await preparar();
      await agregar.ejecutar(dto({ categoria: 'Hogar', enPlantilla: true }));
      expect(await items()).toEqual([['id-2', 'Internet', 'Hogar', 900_000]]);
    });

    it('RN-07: sin la casilla, el fijo es solo para este período', async () => {
      const { agregar, items, fijos } = await preparar();
      await agregar.ejecutar(dto({ enPlantilla: false }));
      expect(await fijos()).toHaveLength(1);
      expect(await items()).toEqual([]);
    });

    it('RN-07: se agrega al final de la plantilla', async () => {
      const { agregar, items, plantilla } = await preparar();
      await plantilla.guardar(unaPlantilla().con('Alquiler', 140_000).build());
      await agregar.ejecutar(dto());
      expect((await items()).map(([, concepto]) => concepto)).toEqual(['Alquiler', 'Internet']);
    });

    it('D-N3: si la plantilla ya tiene un concepto equivalente, se actualizan su estimado y su categoría', async () => {
      const { agregar, items, plantilla } = await preparar();
      await plantilla.guardar(unaPlantilla().con('Internet', 8_000, 'Hogar').build());
      await agregar.ejecutar(
        dto({ concepto: 'INTERNET', estimado: 950_000, categoria: 'Educación' }),
      );
      expect(await items()).toEqual([['item-1', 'Internet', 'Educación', 950_000]]);
    });

    it('RN-37: el fijo del período usa la escritura del concepto del catálogo', async () => {
      const { agregar, catalogos, fijos } = await preparar();
      await catalogos.guardar(unCatalogo('gasto', 'Internet'));
      await agregar.ejecutar(dto({ concepto: ' internet ' }));
      expect((await fijos())[0]?.concepto.texto).toBe('Internet');
    });
  });

  describe('alta implícita en el catálogo de gastos (RN-37)', () => {
    it('RN-37: un concepto nuevo se agrega al catálogo de gastos', async () => {
      const { agregar, conceptos, catalogos } = await preparar();
      await agregar.ejecutar(dto({ concepto: 'Internet' }));
      expect(await conceptos()).toEqual(['Internet']);
      expect(textosDe(await catalogos.obtener('ingreso'))).toEqual([]);
    });

    it('RN-34, RN-37: si coincide con un concepto existente, se usa su escritura y no se duplica', async () => {
      const { agregar, conceptos, catalogos, items } = await preparar();
      await catalogos.guardar(unCatalogo('gasto', 'Alquiler'));
      const fijo = await agregar.ejecutar(dto({ concepto: '  ALQUILER ' }));
      expect(fijo.concepto.texto).toBe('Alquiler');
      expect(await conceptos()).toEqual(['Alquiler']);
      expect((await items())[0]?.[1]).toBe('Alquiler');
    });
  });

  describe('validaciones: si el fijo no se agrega, no se guarda nada', () => {
    it.each`
      regla      | cambios
      ${'RN-29'} | ${{ concepto: '   ' }}
      ${'RN-39'} | ${{ concepto: 'x'.repeat(41) }}
      ${'RN-11'} | ${{ estimado: null }}
      ${'RN-11'} | ${{ estimado: -100 }}
      ${'RN-32'} | ${{ categoria: 'Mascotas' }}
    `(
      '$regla: rechaza el fijo y no toca el período, la plantilla ni el catálogo',
      async ({ regla, cambios }) => {
        const { agregar, fijos, items, conceptos } = await preparar();
        await expect(agregar.ejecutar(dto(cambios))).rejects.toMatchObject({ codigo: regla });
        expect(await fijos()).toEqual([]);
        expect(await items()).toEqual([]);
        expect(await conceptos()).toEqual([]);
      },
    );

    it('RN-43: sin un período abierto no se pueden agregar fijos ni tocar la plantilla', async () => {
      const { agregar, items, conceptos } = await preparar('2026-11-14', false);
      await expect(agregar.ejecutar(dto())).rejects.toMatchObject({ codigo: 'RN-43' });
      expect(await items()).toEqual([]);
      expect(await conceptos()).toEqual([]);
    });
  });
});
