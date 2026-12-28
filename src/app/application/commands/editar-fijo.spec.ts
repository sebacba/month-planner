import { unPeriodo } from '../../../testing/builders/periodo.builder';
import { fecha, pesos } from '../../../testing/fechas';
import { puertosEnMemoria } from '../../../testing/puertos-en-memoria';
import { EditarFijo } from './editar-fijo';

/** fijo-1 Luz $ 10.000 pendiente · fijo-2 Alquiler $ 140.000 pagado el 05/11 · fijo-3 Gimnasio omitido. */
const preparar = async (hoy = '2026-11-14', conPeriodo = true) => {
  const puertos = puertosEnMemoria(hoy);
  if (conPeriodo) {
    await puertos.periodos.guardar(
      unPeriodo()
        .id('p')
        .desde('2026-11-01')
        .conFijo((f) => f.concepto('Luz').estimado(10_000))
        .conFijo((f) => f.concepto('Alquiler').estimado(140_000).pagado(140_000, '2026-11-05'))
        .conFijo((f) => f.concepto('Gimnasio').estimado(9_000).omitido())
        .build(),
    );
  }
  const { periodos, reloj, uow } = puertos;
  const fijo = async (id: string) => (await periodos.abierto())?.fijos.find((f) => f.id === id);
  return { ...puertos, fijo, editar: new EditarFijo(periodos, reloj, uow) };
};

// H4.4 — «Guardar» de P08 (D-T1): un solo comando para el estimado y el pago (RN-09 a RN-12).
describe('EditarFijo', () => {
  it('RN-10: cargar el monto real paga el fijo, con fecha de pago hoy por defecto', async () => {
    const { editar, fijo } = await preparar('2026-11-14');
    await editar.ejecutar('fijo-1', { estimado: 1_000_000, real: 800_000 });
    expect((await fijo('fijo-1'))?.estado).toEqual({
      tipo: 'pagado',
      real: pesos(8_000),
      fechaPago: fecha('2026-11-14'),
    });
  });

  it('RN-10: con la fecha de pago indicada', async () => {
    const { editar, fijo } = await preparar();
    await editar.ejecutar('fijo-1', {
      estimado: 1_000_000,
      real: 800_000,
      fechaPago: '2026-11-03',
    });
    expect((await fijo('fijo-1'))?.estado).toMatchObject({ fechaPago: fecha('2026-11-03') });
  });

  it('RN-12: "$X menos de lo estimado": devuelve el concepto y la diferencia', async () => {
    const { editar } = await preparar();
    expect(await editar.ejecutar('fijo-1', { estimado: 1_000_000, real: 800_000 })).toEqual({
      concepto: 'Luz',
      diferencia: { tipo: 'menos', monto: 200_000 },
    });
  });

  it('RN-12: "$X más de lo estimado"', async () => {
    const { editar } = await preparar();
    const r = await editar.ejecutar('fijo-1', { estimado: 1_000_000, real: 1_150_000 });
    expect(r.diferencia).toEqual({ tipo: 'mas', monto: 150_000 });
  });

  it('la diferencia se calcula contra el estimado nuevo, si también se cambió', async () => {
    const { editar } = await preparar();
    const r = await editar.ejecutar('fijo-1', { estimado: 900_000, real: 900_000 });
    expect(r.diferencia).toEqual({ tipo: 'igual', monto: 0 });
  });

  it('RN-10: corrige el pago de un fijo ya pagado', async () => {
    const { editar, fijo } = await preparar();
    await editar.ejecutar('fijo-2', {
      estimado: 14_000_000,
      real: 13_000_000,
      fechaPago: '2026-11-10',
    });
    expect((await fijo('fijo-2'))?.estado).toEqual({
      tipo: 'pagado',
      real: pesos(130_000),
      fechaPago: fecha('2026-11-10'),
    });
  });

  it('RN-10: borrar el monto real vuelve el fijo a pendiente, sin diferencia', async () => {
    const { editar, fijo } = await preparar();
    const r = await editar.ejecutar('fijo-2', { estimado: 14_000_000, real: null });
    expect(r).toEqual({ concepto: 'Alquiler', diferencia: null });
    expect((await fijo('fijo-2'))?.estado).toEqual({ tipo: 'pendiente' });
  });

  it('RN-11: cambia el estimado de un fijo pendiente', async () => {
    const { editar, fijo } = await preparar();
    await editar.ejecutar('fijo-1', { estimado: 1_200_000, real: null });
    expect((await fijo('fijo-1'))?.estimado.centavos).toBe(1_200_000);
    expect((await fijo('fijo-1'))?.estado).toEqual({ tipo: 'pendiente' });
  });

  it('RN-09: en un fijo omitido solo cambia el estimado (la hoja no muestra el real)', async () => {
    const { editar, fijo } = await preparar();
    const r = await editar.ejecutar('fijo-3', { estimado: 100_000, real: null });
    expect(r).toEqual({ concepto: 'Gimnasio', diferencia: null });
    expect((await fijo('fijo-3'))?.estimado.centavos).toBe(100_000);
    expect((await fijo('fijo-3'))?.estado).toEqual({ tipo: 'omitido' });
  });

  it.each`
    regla      | dto
    ${'RN-11'} | ${{ estimado: null, real: null }}
    ${'RN-11'} | ${{ estimado: 1_000_000, real: 0 }}
    ${'RN-03'} | ${{ estimado: 1_000_000, real: 100, fechaPago: '2026-10-31' }}
    ${'RN-04'} | ${{ estimado: 1_000_000, real: 100, fechaPago: '2026-11-15' }}
  `('$regla: una edición inválida no guarda nada', async ({ regla, dto }) => {
    const { editar, fijo } = await preparar();
    await expect(editar.ejecutar('fijo-1', dto)).rejects.toMatchObject({ codigo: regla });
    expect((await fijo('fijo-1'))?.estado).toEqual({ tipo: 'pendiente' });
    expect((await fijo('fijo-1'))?.estimado.centavos).toBe(1_000_000);
  });

  it('RN-03: el mensaje de la fecha de pago fuera de rango', async () => {
    const { editar } = await preparar();
    await expect(
      editar.ejecutar('fijo-1', { estimado: 1_000_000, real: 100, fechaPago: '2026-10-31' }),
    ).rejects.toThrow('La fecha de pago tiene que estar entre el 01/11 y el 14/11.');
  });

  it('RN-43: sin un período abierto no se pueden editar fijos', async () => {
    const { editar } = await preparar('2026-11-14', false);
    await expect(
      editar.ejecutar('fijo-1', { estimado: 1_000_000, real: null }),
    ).rejects.toMatchObject({ codigo: 'RN-43' });
  });
});
