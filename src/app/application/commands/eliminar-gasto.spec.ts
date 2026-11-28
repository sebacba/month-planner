import { unPeriodo } from '../../../testing/builders/periodo.builder';
import { puertosEnMemoria } from '../../../testing/puertos-en-memoria';
import { EliminarGasto } from './eliminar-gasto';
import { RestaurarGasto } from './restaurar-gasto';

const preparar = async () => {
  const puertos = puertosEnMemoria('2026-11-14');
  await puertos.periodos.guardar(
    unPeriodo().id('p').conGasto('2026-11-02', 1_000).conGasto('2026-11-03', 2_000).build(),
  );
  const { periodos, uow } = puertos;
  return {
    ...puertos,
    eliminar: new EliminarGasto(periodos, uow),
    restaurar: new RestaurarGasto(periodos, uow),
  };
};

describe('EliminarGasto y RestaurarGasto', () => {
  it('RN-31: eliminar saca el gasto del período guardado', async () => {
    const { eliminar, periodos } = await preparar();
    const eliminado = await eliminar.ejecutar('gasto-1');
    expect(eliminado.movimiento.id).toBe('gasto-1');
    expect((await periodos.abierto())?.gastos.map((g) => g.id)).toEqual(['gasto-2']);
  });

  it('RN-31: restaurar lo devuelve a su lugar y lo guarda', async () => {
    const { eliminar, restaurar, periodos } = await preparar();
    await restaurar.ejecutar(await eliminar.ejecutar('gasto-1'));
    expect((await periodos.abierto())?.gastos.map((g) => g.id)).toEqual(['gasto-1', 'gasto-2']);
  });

  it('RN-43: sin un período abierto no se puede eliminar ni restaurar', async () => {
    const { eliminar } = await preparar();
    const eliminado = await eliminar.ejecutar('gasto-1');
    const { periodos, uow } = puertosEnMemoria();
    await expect(new EliminarGasto(periodos, uow).ejecutar('gasto-1')).rejects.toMatchObject({
      codigo: 'RN-43',
    });
    await expect(new RestaurarGasto(periodos, uow).ejecutar(eliminado)).rejects.toMatchObject({
      codigo: 'RN-43',
    });
  });
});
