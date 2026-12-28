import { unPeriodo } from '../../../testing/builders/periodo.builder';
import { puertosEnMemoria } from '../../../testing/puertos-en-memoria';
import { FijosQuery } from './fijos.query';

const consultar = async (hoy: string, configurar = unPeriodo()) => {
  const { periodos, reloj } = puertosEnMemoria(hoy);
  await periodos.guardar(configurar.build());
  return new FijosQuery(periodos, reloj).ejecutar();
};

/** Alquiler pendiente · Luz pagada por menos el 03/11 · Gimnasio omitido · Internet con alta el 10/11. */
const conFijos = () =>
  unPeriodo()
    .desde('2026-11-01')
    .hasta('2026-11-30')
    .conFijo((f) => f.concepto('Alquiler').estimado(140_000))
    .conFijo((f) =>
      f.concepto('Luz').categoria('Hogar').estimado(10_000).pagado(8_000, '2026-11-03'),
    )
    .conFijo((f) => f.concepto('Gimnasio').categoria('Salud').estimado(9_000).omitido())
    .conFijo((f) =>
      f.concepto('Internet').categoria('Educación').estimado(5_000).desde('2026-11-10'),
    );

// H4.2 — Listado de fijos (P07): RN-12, RN-13, RN-41 y la fila Total (F03).
describe('FijosQuery', () => {
  it('sin un período abierto no hay listado', async () => {
    const { periodos, reloj } = puertosEnMemoria();
    expect(await new FijosQuery(periodos, reloj).ejecutar()).toBeNull();
  });

  it('F03: lista los fijos en el orden de carga, con concepto, categoría, estimado y real', async () => {
    const listado = await consultar('2026-11-14', conFijos());
    expect(listado?.fijos).toEqual([
      {
        id: 'fijo-1',
        concepto: 'Alquiler',
        categoria: 'Hogar',
        estimado: 14_000_000,
        real: null,
        estado: 'pendiente',
        fechaPago: null,
        fechaAlta: expect.objectContaining({ iso: '2026-11-01' }),
      },
      {
        id: 'fijo-2',
        concepto: 'Luz',
        categoria: 'Hogar',
        estimado: 1_000_000,
        real: 800_000,
        estado: 'pagado',
        fechaPago: expect.objectContaining({ iso: '2026-11-03' }),
        fechaAlta: expect.objectContaining({ iso: '2026-11-01' }),
      },
      {
        id: 'fijo-3',
        concepto: 'Gimnasio',
        categoria: 'Salud',
        estimado: 900_000,
        real: null,
        estado: 'omitido',
        fechaPago: null,
        fechaAlta: expect.objectContaining({ iso: '2026-11-01' }),
      },
      {
        id: 'fijo-4',
        concepto: 'Internet',
        categoria: 'Educación',
        estimado: 500_000,
        real: null,
        estado: 'pendiente',
        fechaPago: null,
        fechaAlta: expect.objectContaining({ iso: '2026-11-10' }),
      },
    ]);
  });

  it('F03: el total suma los estimados de los no omitidos y los reales cargados', async () => {
    const listado = await consultar('2026-11-14', conFijos());
    expect(listado?.totales).toEqual({ estimado: 15_500_000, real: 800_000 });
  });

  it('RN-12, RN-13: "Hoy se descuentan $X": el real de los pagados y el estimado del resto', async () => {
    const listado = await consultar('2026-11-14', conFijos());
    expect(listado?.comprometidoHoy).toBe(14_000_000 + 800_000 + 500_000);
  });

  it('RN-12: antes de la fecha de pago y del alta, cuenta el estimado o nada', async () => {
    const listado = await consultar('2026-11-02', conFijos());
    expect(listado?.comprometidoHoy).toBe(14_000_000 + 1_000_000);
  });

  it('RN-41: sin fijos, avisa y los totales son cero', async () => {
    const listado = await consultar('2026-11-14', unPeriodo().desde('2026-11-01'));
    expect(listado?.sinFijos).toBe(true);
    expect(listado?.fijos).toEqual([]);
    expect(listado?.totales).toEqual({ estimado: 0, real: 0 });
    expect(listado?.comprometidoHoy).toBe(0);
  });

  it('RN-41: un solo fijo, aunque esté omitido, alcanza para no avisar', async () => {
    const listado = await consultar(
      '2026-11-14',
      unPeriodo().conFijo((f) => f.omitido()),
    );
    expect(listado?.sinFijos).toBe(false);
  });

  it('RN-03, RN-04: informa el rango de la fecha de pago (inicio y hoy)', async () => {
    const listado = await consultar('2026-11-14', conFijos());
    expect(listado?.inicio.iso).toBe('2026-11-01');
    expect(listado?.hoy.iso).toBe('2026-11-14');
  });
});
