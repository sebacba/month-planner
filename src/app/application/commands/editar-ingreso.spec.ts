import { unPeriodo } from '../../../testing/builders/periodo.builder';
import { puertosEnMemoria } from '../../../testing/puertos-en-memoria';
import { EditarIngreso } from './editar-ingreso';

const preparar = async () => {
  const puertos = puertosEnMemoria('2026-11-14');
  await puertos.periodos.guardar(unPeriodo().id('p').conIngreso('2026-11-01', 300_000).build());
  const { periodos, reloj, uow } = puertos;
  return { ...puertos, editar: new EditarIngreso(periodos, reloj, uow) };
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
    const { periodos, reloj, uow } = puertosEnMemoria();
    await expect(
      new EditarIngreso(periodos, reloj, uow).ejecutar('x', {
        monto: 1,
        concepto: 'X',
        fecha: '2026-11-14',
      }),
    ).rejects.toMatchObject({ codigo: 'RN-43' });
  });
});
