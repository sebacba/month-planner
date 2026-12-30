import { PeriodoBuilder, unPeriodo } from '../../../testing/builders/periodo.builder';
import { fecha } from '../../../testing/fechas';
import { puertosEnMemoria } from '../../../testing/puertos-en-memoria';
import { ResumenCierreQuery } from './resumen-cierre.query';

const consultar = async (periodo: PeriodoBuilder | null) => {
  const { periodos, reloj } = puertosEnMemoria('2026-11-14');
  if (periodo !== null) await periodos.guardar(periodo.build());
  return new ResumenCierreQuery(periodos, reloj).ejecutar();
};

// H6.1 — Datos de la hoja de cierre (P13).
describe('ResumenCierreQuery', () => {
  it('RN-43: sin un período abierto no hay resumen, aunque haya uno cerrado', async () => {
    expect(await consultar(null)).toBeNull();
    expect(await consultar(unPeriodo().cerradoEl('2026-11-10'))).toBeNull();
  });

  it('RN-12, RN-27, RN-28, RN-45: trae todo lo que muestra P13, ya calculado', async () => {
    const resumen = await consultar(
      unPeriodo()
        .desde('2026-11-01')
        .hasta('2026-11-30')
        .conArrastre(5_000)
        .conIngreso('2026-11-01', 300_000)
        .conFijo((f) => f.concepto('Alquiler').estimado(140_000))
        .conFijo((f) => f.concepto('Luz').estimado(10_000).pagado(8_000, '2026-11-03'))
        .conGasto('2026-11-02', 4_000, 'Uber', 'Transporte')
        .conGasto('2026-11-03', 8_000, 'Super', 'Alimentos'),
    );
    expect(resumen).toEqual({
      nombre: 'Período del 01/11 al 30/11',
      inicio: fecha('2026-11-01'),
      hoy: fecha('2026-11-14'),
      finEstimado: fecha('2026-11-30'),
      arrastre: 500_000,
      ingresos: 30_000_000,
      fijos: 14_800_000,
      fijosEstimado: 15_000_000,
      variables: 1_200_000,
      // 5.000 + 300.000 − 148.000 − 12.000 = 145.000.
      resultado: 14_500_000,
      tono: 'ok',
      efecto: { tipo: 'suma', monto: 14_500_000 },
      categorias: [
        { categoria: 'Alimentos', total: 800_000, proporcion: 1 },
        { categoria: 'Transporte', total: 400_000, proporcion: 0.5 },
      ],
      sinReal: {
        fijos: [{ id: 'fijo-1', concepto: 'Alquiler', estimado: 14_000_000 }],
        estimado: 14_000_000,
      },
    });
  });

  it('RN-28: con resultado negativo, el efecto resta el monto en valor absoluto', async () => {
    const resumen = await consultar(
      unPeriodo().conIngreso('2026-11-01', 1_000).conGasto('2026-11-02', 1_500),
    );
    expect(resumen).toMatchObject({
      resultado: -50_000,
      tono: 'bad',
      efecto: { tipo: 'resta', monto: 50_000 },
    });
  });
});
