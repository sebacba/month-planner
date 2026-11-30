import { textosDe, unCatalogo } from '../../../testing/builders/catalogo.builder';
import { unPeriodo } from '../../../testing/builders/periodo.builder';
import { puertosEnMemoria } from '../../../testing/puertos-en-memoria';
import { RegistrarGasto } from './registrar-gasto';

const preparar = async (hoy = '2026-11-14', conPeriodo = true) => {
  const puertos = puertosEnMemoria(hoy);
  if (conPeriodo) await puertos.periodos.guardar(unPeriodo().id('p').desde('2026-11-01').build());
  const { periodos, catalogos, reloj, ids, uow } = puertos;
  const conceptos = async (tipo: 'gasto' | 'ingreso' = 'gasto') =>
    textosDe(await catalogos.obtener(tipo));
  return {
    ...puertos,
    conceptos,
    registrar: new RegistrarGasto(periodos, catalogos, reloj, ids, uow),
  };
};

describe('RegistrarGasto', () => {
  it('RN-15: agrega el gasto al período abierto y lo guarda', async () => {
    const { registrar, periodos } = await preparar();
    await registrar.ejecutar({
      monto: 400_000,
      concepto: ' Uber ',
      categoria: 'Transporte',
      fecha: '2026-11-10',
    });
    const [gasto] = (await periodos.abierto())?.gastos ?? [];
    expect(gasto?.id).toBe('id-1');
    expect(gasto?.monto.centavos).toBe(400_000);
    expect(gasto?.concepto?.texto).toBe('Uber');
    expect(gasto?.categoria).toBe('Transporte');
    expect(gasto?.fecha.iso).toBe('2026-11-10');
    // RN-16: el momento de la carga sale del reloj (el RelojFijo cuenta 1, 2, 3…).
    expect(gasto?.creadoEn).toBe(1);
  });

  it('RN-15: la fecha por defecto es hoy', async () => {
    const { registrar, periodos } = await preparar('2026-11-14');
    await registrar.ejecutar({ monto: 100, categoria: 'Otros' });
    expect((await periodos.abierto())?.gastos[0]?.fecha.iso).toBe('2026-11-14');
  });

  it('RN-29: sin concepto, el gasto queda sin concepto', async () => {
    const { registrar } = await preparar();
    const gasto = await registrar.ejecutar({ monto: 100, categoria: 'Otros' });
    expect(gasto.concepto).toBeNull();
  });

  it.each`
    regla      | dto
    ${'RN-15'} | ${{ monto: 0, categoria: 'Otros' }}
    ${'RN-39'} | ${{ monto: 100, concepto: 'x'.repeat(41), categoria: 'Otros' }}
    ${'RN-32'} | ${{ monto: 100, categoria: 'Mascotas' }}
    ${'RN-03'} | ${{ monto: 100, categoria: 'Otros', fecha: '2026-10-31' }}
    ${'RN-04'} | ${{ monto: 100, categoria: 'Otros', fecha: '2026-11-15' }}
  `('$regla: rechaza el gasto inválido y no guarda nada', async ({ regla, dto }) => {
    const { registrar, periodos } = await preparar();
    await expect(registrar.ejecutar(dto)).rejects.toMatchObject({ codigo: regla });
    expect((await periodos.abierto())?.gastos).toEqual([]);
  });

  it('RN-43: sin un período abierto no se pueden cargar gastos', async () => {
    const { registrar } = await preparar('2026-11-14', false);
    await expect(registrar.ejecutar({ monto: 100, categoria: 'Otros' })).rejects.toMatchObject({
      codigo: 'RN-43',
    });
  });

  describe('alta implícita en el catálogo de gastos (H3.3, RN-37)', () => {
    it('RN-37: al guardar, un concepto nuevo se agrega al catálogo de gastos', async () => {
      const { registrar, conceptos } = await preparar();
      await registrar.ejecutar({ monto: 100, concepto: 'Pizza', categoria: 'Salidas' });
      expect(await conceptos('gasto')).toEqual(['Pizza']);
    });

    it('RN-35: el concepto de un gasto no se agrega al catálogo de ingresos', async () => {
      const { registrar, conceptos } = await preparar();
      await registrar.ejecutar({ monto: 100, concepto: 'Pizza', categoria: 'Salidas' });
      expect(await conceptos('ingreso')).toEqual([]);
    });

    it('RN-37: el concepto nuevo queda tal como se escribió, sin los espacios sobrantes', async () => {
      const { registrar, conceptos } = await preparar();
      await registrar.ejecutar({
        monto: 100,
        concepto: '  Pizza   napolitana ',
        categoria: 'Otros',
      });
      expect(await conceptos()).toEqual(['Pizza napolitana']);
    });

    it('RN-34, RN-37: si coincide con un concepto existente, se usa su escritura original y no se duplica', async () => {
      const { registrar, conceptos, catalogos, periodos } = await preparar();
      await catalogos.guardar(unCatalogo('gasto', 'Uber'));
      const gasto = await registrar.ejecutar({
        monto: 100,
        concepto: '  ÚBER ',
        categoria: 'Transporte',
      });
      expect(gasto.concepto?.texto).toBe('Uber');
      expect((await periodos.abierto())?.gastos[0]?.concepto?.texto).toBe('Uber');
      expect(await conceptos()).toEqual(['Uber']);
    });

    it('RN-38: una variante con otra escritura ("Ubr") se agrega como concepto nuevo', async () => {
      const { registrar, conceptos, catalogos } = await preparar();
      await catalogos.guardar(unCatalogo('gasto', 'Uber'));
      await registrar.ejecutar({ monto: 100, concepto: 'Ubr', categoria: 'Transporte' });
      expect(await conceptos()).toEqual(['Uber', 'Ubr']);
    });

    it('RN-29: un gasto sin concepto no toca el catálogo', async () => {
      const { registrar, conceptos } = await preparar();
      await registrar.ejecutar({ monto: 100, categoria: 'Otros' });
      await registrar.ejecutar({ monto: 100, concepto: '   ', categoria: 'Otros' });
      expect(await conceptos()).toEqual([]);
    });

    it.each`
      regla      | dto
      ${'RN-15'} | ${{ monto: 0, concepto: 'Pizza', categoria: 'Otros' }}
      ${'RN-32'} | ${{ monto: 100, concepto: 'Pizza', categoria: 'Mascotas' }}
      ${'RN-04'} | ${{ monto: 100, concepto: 'Pizza', categoria: 'Otros', fecha: '2026-11-15' }}
    `(
      'RN-37: si el gasto no se guarda ($regla), el concepto no se agrega',
      async ({ regla, dto }) => {
        const { registrar, conceptos } = await preparar();
        await expect(registrar.ejecutar(dto)).rejects.toMatchObject({ codigo: regla });
        expect(await conceptos()).toEqual([]);
      },
    );

    it('RN-37: sin un período abierto, el concepto no se agrega', async () => {
      const { registrar, conceptos } = await preparar('2026-11-14', false);
      await expect(
        registrar.ejecutar({ monto: 100, concepto: 'Pizza', categoria: 'Otros' }),
      ).rejects.toMatchObject({ codigo: 'RN-43' });
      expect(await conceptos()).toEqual([]);
    });

    it('RN-37: el concepto agregado se sugiere desde el siguiente gasto', async () => {
      const { registrar, catalogos } = await preparar();
      await registrar.ejecutar({ monto: 100, concepto: 'Pizza', categoria: 'Salidas' });
      const catalogo = await catalogos.obtener('gasto');
      expect(catalogo.sugerir('piz', new Map()).map((s) => s.concepto.texto)).toEqual(['Pizza']);
    });
  });
});
