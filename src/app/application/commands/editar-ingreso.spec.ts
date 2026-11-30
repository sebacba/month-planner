import { textosDe, unCatalogo } from '../../../testing/builders/catalogo.builder';
import { unPeriodo } from '../../../testing/builders/periodo.builder';
import { puertosEnMemoria } from '../../../testing/puertos-en-memoria';
import { EditarIngreso } from './editar-ingreso';

const preparar = async () => {
  const puertos = puertosEnMemoria('2026-11-14');
  await puertos.periodos.guardar(unPeriodo().id('p').conIngreso('2026-11-01', 300_000).build());
  await puertos.catalogos.guardar(unCatalogo('ingreso', 'Sueldo'));
  const { periodos, catalogos, reloj, uow } = puertos;
  const conceptos = async (tipo: 'gasto' | 'ingreso' = 'ingreso') =>
    textosDe(await catalogos.obtener(tipo));
  return { ...puertos, conceptos, editar: new EditarIngreso(periodos, catalogos, reloj, uow) };
};

describe('EditarIngreso', () => {
  it('RN-17: guarda la corrección del ingreso', async () => {
    const { editar, periodos } = await preparar();
    const ingreso = await editar.ejecutar('ingreso-1', {
      monto: 31_000_000,
      concepto: 'Sueldo',
      fecha: '2026-11-05',
    });
    expect(ingreso.monto.centavos).toBe(31_000_000);
    const [guardado] = (await periodos.abierto())?.ingresos ?? [];
    expect(guardado?.fecha.iso).toBe('2026-11-05');
    expect(guardado?.monto.centavos).toBe(31_000_000);
  });

  it('RN-29: una edición inválida no guarda nada', async () => {
    const { editar, periodos } = await preparar();
    await expect(
      editar.ejecutar('ingreso-1', { monto: 1, concepto: ' ', fecha: '2026-11-05' }),
    ).rejects.toMatchObject({ codigo: 'RN-29' });
    expect((await periodos.abierto())?.ingresos[0]?.monto.centavos).toBe(30_000_000);
  });

  it('RN-43: sin un período abierto no se puede editar', async () => {
    const { periodos, catalogos, reloj, uow } = puertosEnMemoria();
    await expect(
      new EditarIngreso(periodos, catalogos, reloj, uow).ejecutar('x', {
        monto: 1,
        concepto: 'X',
        fecha: '2026-11-14',
      }),
    ).rejects.toMatchObject({ codigo: 'RN-43' });
  });

  describe('alta implícita al editar (H3.3, RN-37, decisión 4)', () => {
    it('RN-37 (decisión 4): cambiar a un concepto nuevo lo agrega al catálogo de ingresos', async () => {
      const { editar, conceptos } = await preparar();
      await editar.ejecutar('ingreso-1', {
        monto: 30_000_000,
        concepto: ' Aguinaldo ',
        fecha: '2026-11-01',
      });
      expect(await conceptos()).toEqual(['Sueldo', 'Aguinaldo']);
      expect(await conceptos('gasto')).toEqual([]);
    });

    it('RN-34, RN-37: si coincide con un concepto existente, se usa su escritura original', async () => {
      const { editar, conceptos } = await preparar();
      const ingreso = await editar.ejecutar('ingreso-1', {
        monto: 30_000_000,
        concepto: 'SUELDO',
        fecha: '2026-11-01',
      });
      expect(ingreso.concepto.texto).toBe('Sueldo');
      expect(await conceptos()).toEqual(['Sueldo']);
    });

    it('RN-37: si la corrección no se guarda, el concepto no se agrega', async () => {
      const { editar, conceptos } = await preparar();
      await expect(
        editar.ejecutar('ingreso-1', { monto: 0, concepto: 'Aguinaldo', fecha: '2026-11-01' }),
      ).rejects.toMatchObject({ codigo: 'RN-14' });
      expect(await conceptos()).toEqual(['Sueldo']);
    });
  });
});
