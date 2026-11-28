import { unPeriodo } from '../../../testing/builders/periodo.builder';
import { puertosEnMemoria } from '../../../testing/puertos-en-memoria';
import { RegistrarGasto } from './registrar-gasto';

const preparar = async (hoy = '2026-11-14', conPeriodo = true) => {
  const puertos = puertosEnMemoria(hoy);
  if (conPeriodo) await puertos.periodos.guardar(unPeriodo().id('p').desde('2026-11-01').build());
  const { periodos, reloj, ids, uow } = puertos;
  return { ...puertos, registrar: new RegistrarGasto(periodos, reloj, ids, uow) };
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
});
