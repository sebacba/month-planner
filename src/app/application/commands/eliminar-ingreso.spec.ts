import { unPeriodo } from '../../../testing/builders/periodo.builder';
import { puertosEnMemoria } from '../../../testing/puertos-en-memoria';
import { EliminarIngreso } from './eliminar-ingreso';
import { RestaurarIngreso } from './restaurar-ingreso';

const preparar = async () => {
  const puertos = puertosEnMemoria('2026-11-14');
  await puertos.periodos.guardar(
    unPeriodo().id('p').conIngreso('2026-11-01', 100).conIngreso('2026-11-02', 200).build(),
  );
  const { periodos, uow } = puertos;
  return {
    ...puertos,
    eliminar: new EliminarIngreso(periodos, uow),
    restaurar: new RestaurarIngreso(periodos, uow),
  };
};

describe('EliminarIngreso y RestaurarIngreso', () => {
  it('RN-31: eliminar saca el ingreso y restaurar lo devuelve a su lugar', async () => {
    const { eliminar, restaurar, periodos } = await preparar();
    const eliminado = await eliminar.ejecutar('ingreso-1');
    expect((await periodos.abierto())?.ingresos.map((i) => i.id)).toEqual(['ingreso-2']);
    await restaurar.ejecutar(eliminado);
    expect((await periodos.abierto())?.ingresos.map((i) => i.id)).toEqual([
      'ingreso-1',
      'ingreso-2',
    ]);
  });

  it('RN-43: sin un período abierto no se puede eliminar ni restaurar', async () => {
    const { eliminar } = await preparar();
    const eliminado = await eliminar.ejecutar('ingreso-1');
    const { periodos, uow } = puertosEnMemoria();
    await expect(new EliminarIngreso(periodos, uow).ejecutar('ingreso-1')).rejects.toMatchObject({
      codigo: 'RN-43',
    });
    await expect(new RestaurarIngreso(periodos, uow).ejecutar(eliminado)).rejects.toMatchObject({
      codigo: 'RN-43',
    });
  });
});
