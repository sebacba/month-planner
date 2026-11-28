import { unPeriodo } from '../../../testing/builders/periodo.builder';
import { fecha } from '../../../testing/fechas';
import { puertosEnMemoria } from '../../../testing/puertos-en-memoria';
import { CalculadoraPresupuesto } from '../../domain/calculo/calculadora-presupuesto';
import { EditarGasto } from './editar-gasto';

const preparar = async () => {
  const puertos = puertosEnMemoria('2026-11-14');
  await puertos.periodos.guardar(
    unPeriodo()
      .id('p')
      .desde('2026-11-01')
      .hasta('2026-11-30')
      .conIngreso('2026-11-01', 300_000)
      .conGasto('2026-11-02', 7_000, 'Super', 'Alimentos')
      .build(),
  );
  const { periodos, reloj, uow } = puertos;
  const disponibleHoy = async () => {
    const periodo = await periodos.abierto();
    if (periodo === null) throw new Error('Falta el período');
    return CalculadoraPresupuesto.calcularDia(periodo, fecha('2026-11-14')).disponibleInicio;
  };
  return { ...puertos, disponibleHoy, editar: new EditarGasto(periodos, reloj, uow) };
};

describe('EditarGasto', () => {
  it('RN-17: guarda la corrección y los días siguientes se recalculan', async () => {
    const { editar, periodos, disponibleHoy } = await preparar();
    const antes = await disponibleHoy();
    await editar.ejecutar('gasto-1', {
      monto: 500_000,
      concepto: 'Verdulería',
      categoria: 'Alimentos',
      fecha: '2026-11-02',
    });
    const [gasto] = (await periodos.abierto())?.gastos ?? [];
    expect(gasto?.monto.centavos).toBe(500_000);
    expect(gasto?.concepto?.texto).toBe('Verdulería');
    expect((await disponibleHoy()) - antes).toBe(200_000);
  });

  it('RN-29: sin concepto, el gasto queda sin concepto', async () => {
    const { editar } = await preparar();
    const gasto = await editar.ejecutar('gasto-1', {
      monto: 100,
      categoria: 'Otros',
      fecha: '2026-11-02',
    });
    expect(gasto.concepto).toBeNull();
  });

  it('RN-04: una edición inválida no guarda nada', async () => {
    const { editar, periodos } = await preparar();
    await expect(
      editar.ejecutar('gasto-1', { monto: 100, categoria: 'Otros', fecha: '2026-11-15' }),
    ).rejects.toMatchObject({ codigo: 'RN-04' });
    expect((await periodos.abierto())?.gastos[0]?.monto.centavos).toBe(700_000);
  });

  it('RN-43: sin un período abierto no se puede editar', async () => {
    const { periodos, reloj, uow } = puertosEnMemoria();
    await expect(
      new EditarGasto(periodos, reloj, uow).ejecutar('x', {
        monto: 1,
        categoria: 'Otros',
        fecha: '2026-11-14',
      }),
    ).rejects.toMatchObject({ codigo: 'RN-43' });
  });
});
