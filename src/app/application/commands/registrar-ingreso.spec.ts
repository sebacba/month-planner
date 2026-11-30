import { textosDe, unCatalogo } from '../../../testing/builders/catalogo.builder';
import { unPeriodo } from '../../../testing/builders/periodo.builder';
import { puertosEnMemoria } from '../../../testing/puertos-en-memoria';
import { RegistrarIngreso } from './registrar-ingreso';

const preparar = async (hoy = '2026-11-14', conPeriodo = true) => {
  const puertos = puertosEnMemoria(hoy);
  if (conPeriodo) await puertos.periodos.guardar(unPeriodo().id('p').desde('2026-11-01').build());
  const { periodos, catalogos, reloj, ids, uow } = puertos;
  const conceptos = async (tipo: 'gasto' | 'ingreso' = 'ingreso') =>
    textosDe(await catalogos.obtener(tipo));
  return {
    ...puertos,
    conceptos,
    registrar: new RegistrarIngreso(periodos, catalogos, reloj, ids, uow),
  };
};

describe('RegistrarIngreso', () => {
  it('RN-14: agrega el ingreso al período abierto y lo guarda', async () => {
    const { registrar, periodos } = await preparar();
    await registrar.ejecutar({ monto: 280_000_000, concepto: ' Sueldo ', fecha: '2026-11-10' });
    const [ingreso] = (await periodos.abierto())?.ingresos ?? [];
    expect(ingreso?.id).toBe('id-1');
    expect(ingreso?.monto.centavos).toBe(280_000_000);
    expect(ingreso?.concepto.texto).toBe('Sueldo');
    expect(ingreso?.fecha.iso).toBe('2026-11-10');
  });

  it('la fecha por defecto es hoy', async () => {
    const { registrar, periodos } = await preparar('2026-11-14');
    await registrar.ejecutar({ monto: 100, concepto: 'Venta' });
    expect((await periodos.abierto())?.ingresos[0]?.fecha.iso).toBe('2026-11-14');
  });

  it('devuelve el ingreso registrado', async () => {
    const { registrar } = await preparar();
    const ingreso = await registrar.ejecutar({ monto: 100, concepto: 'Venta' });
    expect(ingreso.monto.centavos).toBe(100);
  });

  it.each`
    regla      | dto
    ${'RN-14'} | ${{ monto: 0, concepto: 'Sueldo' }}
    ${'RN-29'} | ${{ monto: 100, concepto: '  ' }}
    ${'RN-39'} | ${{ monto: 100, concepto: 'x'.repeat(41) }}
    ${'RN-03'} | ${{ monto: 100, concepto: 'Sueldo', fecha: '2026-10-31' }}
    ${'RN-04'} | ${{ monto: 100, concepto: 'Sueldo', fecha: '2026-11-15' }}
  `('$regla: rechaza el ingreso inválido y no guarda nada', async ({ regla, dto }) => {
    const { registrar, periodos } = await preparar();
    await expect(registrar.ejecutar(dto)).rejects.toMatchObject({ codigo: regla });
    expect((await periodos.abierto())?.ingresos).toEqual([]);
  });

  it('RN-43: sin un período abierto no se pueden cargar ingresos', async () => {
    const { registrar } = await preparar('2026-11-14', false);
    await expect(registrar.ejecutar({ monto: 100, concepto: 'Sueldo' })).rejects.toMatchObject({
      codigo: 'RN-43',
    });
  });

  describe('alta implícita en el catálogo de ingresos (H3.3, RN-37)', () => {
    it('RN-37: al guardar, un concepto nuevo se agrega al catálogo de ingresos', async () => {
      const { registrar, conceptos } = await preparar();
      await registrar.ejecutar({ monto: 100, concepto: '  Venta   de   ropa ' });
      expect(await conceptos('ingreso')).toEqual(['Venta de ropa']);
    });

    it('RN-35: el concepto de un ingreso no se agrega al catálogo de gastos', async () => {
      const { registrar, conceptos } = await preparar();
      await registrar.ejecutar({ monto: 100, concepto: 'Venta' });
      expect(await conceptos('gasto')).toEqual([]);
    });

    it('RN-34, RN-37: si coincide con un concepto existente, se usa su escritura original y no se duplica', async () => {
      const { registrar, conceptos, catalogos, periodos } = await preparar();
      await catalogos.guardar(unCatalogo('ingreso', 'Sueldo'));
      const ingreso = await registrar.ejecutar({ monto: 100, concepto: ' SUELDO ' });
      expect(ingreso.concepto.texto).toBe('Sueldo');
      expect((await periodos.abierto())?.ingresos[0]?.concepto.texto).toBe('Sueldo');
      expect(await conceptos()).toEqual(['Sueldo']);
    });

    it('RN-35: un concepto que solo existe en el catálogo de gastos es nuevo para los ingresos', async () => {
      const { registrar, conceptos, catalogos } = await preparar();
      await catalogos.guardar(unCatalogo('gasto', 'Efectivo'));
      await registrar.ejecutar({ monto: 100, concepto: 'EFECTIVO' });
      expect(await conceptos('ingreso')).toEqual(['EFECTIVO']);
      expect(await conceptos('gasto')).toEqual(['Efectivo']);
    });

    it.each`
      regla      | dto
      ${'RN-14'} | ${{ monto: 0, concepto: 'Venta' }}
      ${'RN-03'} | ${{ monto: 100, concepto: 'Venta', fecha: '2026-10-31' }}
    `(
      'RN-37: si el ingreso no se guarda ($regla), el concepto no se agrega',
      async ({ regla, dto }) => {
        const { registrar, conceptos } = await preparar();
        await expect(registrar.ejecutar(dto)).rejects.toMatchObject({ codigo: regla });
        expect(await conceptos()).toEqual([]);
      },
    );
  });
});
