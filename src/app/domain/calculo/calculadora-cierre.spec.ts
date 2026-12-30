import { unPeriodo, unPeriodoComoElDeLaVision } from '../../../testing/builders/periodo.builder';
import { fecha } from '../../../testing/fechas';
import { CalculadoraCierre } from './calculadora-cierre';
import { CalculadoraPresupuesto } from './calculadora-presupuesto';

const saldoDel = (periodo: ReturnType<typeof unPeriodoComoElDeLaVision>, iso: string) =>
  CalculadoraPresupuesto.calcularDia(periodo.build(), fecha(iso)).saldo;

// H6.1 — Resumen del cierre (F09, P13).
describe('CalculadoraCierre', () => {
  it('RN-28: ejemplo de la visión §7, cerrado el 03/11 → $ 141.000', () => {
    const r = CalculadoraCierre.resumir(unPeriodoComoElDeLaVision().build(), fecha('2026-11-03'));
    expect(r.arrastre).toBe(0);
    expect(r.ingresos).toBeCloseToPesos(300_000);
    // Alquiler al estimado (140.000) + Luz al real (8.000).
    expect(r.fijos).toBeCloseToPesos(148_000);
    expect(r.fijosEstimado).toBeCloseToPesos(150_000);
    expect(r.variables).toBeCloseToPesos(11_000);
    expect(r.resultado).toBeCloseToPesos(141_000);
    expect(r.sinReal.fijos.map((f) => f.concepto.texto)).toEqual(['Alquiler']);
    expect(r.sinReal.estimado).toBeCloseToPesos(140_000);
  });

  it('RN-12: cuenta el pendiente al estimado, el pagado al real y el omitido en cero', () => {
    const p = unPeriodo()
      .conIngreso('2026-11-01', 1_000)
      .conFijo((f) => f.concepto('Pendiente').estimado(100))
      .conFijo((f) => f.concepto('Pagado').estimado(50).pagado(70, '2026-11-14'))
      .conFijo((f) => f.concepto('Omitido').estimado(30).omitido())
      .build();
    const r = CalculadoraCierre.resumir(p, fecha('2026-11-14'));
    expect(r.fijos).toBeCloseToPesos(170);
    // El estimado tampoco incluye el omitido.
    expect(r.fijosEstimado).toBeCloseToPesos(150);
    expect(r.resultado).toBeCloseToPesos(830);
  });

  it('RN-27: junta los fijos sin monto real, también con estimado cero, y suma sus estimados', () => {
    const p = unPeriodo()
      .conFijo((f) => f.concepto('Alquiler').estimado(140_000))
      .conFijo((f) => f.concepto('Luz').estimado(10_000).pagado(8_000, '2026-11-03'))
      .conFijo((f) => f.concepto('Expensas').estimado(20_000))
      .conFijo((f) => f.concepto('Gimnasio').estimado(5_000).omitido())
      .conFijo((f) => f.concepto('Regalo').estimado(0))
      .build();
    const { sinReal } = CalculadoraCierre.resumir(p, fecha('2026-11-14'));
    expect(sinReal.fijos.map((f) => f.id)).toEqual(['fijo-1', 'fijo-3', 'fijo-5']);
    expect(sinReal.estimado).toBeCloseToPesos(160_000);
  });

  it('RN-28: sin movimientos, todo queda en cero y sin categorías', () => {
    expect(CalculadoraCierre.resumir(unPeriodo().build(), fecha('2026-11-14'))).toEqual({
      arrastre: 0,
      ingresos: 0,
      fijos: 0,
      fijosEstimado: 0,
      variables: 0,
      resultado: 0,
      categorias: [],
      sinReal: { fijos: [], estimado: 0 },
    });
  });

  describe('RN-40: gastos variables por categoría y concepto', () => {
    const categorias = (periodo: ReturnType<typeof unPeriodo>) =>
      CalculadoraCierre.resumir(periodo.build(), fecha('2026-11-14')).categorias;

    it('agrupa por categoría, de mayor a menor, con el largo de la barra contra la mayor', () => {
      const r = categorias(
        unPeriodo()
          .conGasto('2026-11-02', 500, 'Remedios', 'Salud')
          .conGasto('2026-11-03', 2_000, 'Nafta', 'Transporte')
          .conGasto('2026-11-04', 1_500, 'Super', 'Alimentos')
          .conGasto('2026-11-05', 1_000, 'Uber', 'Transporte'),
      );
      expect(r.map((c) => [c.categoria, c.total])).toEqual([
        ['Transporte', 300_000],
        ['Alimentos', 150_000],
        ['Salud', 50_000],
      ]);
      expect(r[0]?.proporcion).toBe(1);
      expect(r[1]?.proporcion).toBe(0.5);
      expect(r[2]?.proporcion).toBeCloseTo(1 / 6, 10);
    });

    it('con el mismo total, van en el orden de la lista de categorías', () => {
      const r = categorias(
        unPeriodo()
          .conGasto('2026-11-02', 1_000, null, 'Otros')
          .conGasto('2026-11-03', 1_000, null, 'Salidas')
          .conGasto('2026-11-04', 1_000, null, 'Alimentos'),
      );
      expect(r.map((c) => c.categoria)).toEqual(['Alimentos', 'Salidas', 'Otros']);
    });

    it('un mismo concepto en dos categorías se cuenta por separado en cada una', () => {
      const r = categorias(
        unPeriodo()
          .conGasto('2026-11-02', 1_000, 'Uber', 'Transporte')
          .conGasto('2026-11-03', 300, 'Uber', 'Ocio'),
      );
      expect(r.map((c) => [c.categoria, c.conceptos])).toEqual([
        ['Transporte', [{ concepto: 'Uber', total: 100_000 }]],
        ['Ocio', [{ concepto: 'Uber', total: 30_000 }]],
      ]);
    });

    it('RN-34: junta los conceptos equivalentes con la primera escritura, de mayor a menor', () => {
      const [salidas] = categorias(
        unPeriodo()
          .conGasto('2026-11-02', 100, 'Café', 'Salidas')
          .conGasto('2026-11-03', 400, null, 'Salidas')
          .conGasto('2026-11-04', 250, 'cafe', 'Salidas'),
      );
      expect(salidas?.conceptos).toEqual([
        { concepto: null, total: 40_000 },
        { concepto: 'Café', total: 35_000 },
      ]);
    });
  });

  it('RN-28, RN-20: el resultado es el disponible del período del día del cierre', () => {
    const p = unPeriodo()
      .conArrastre(-20_000)
      .conIngreso('2026-11-01', 300_000)
      .conIngreso('2026-11-14', 12_500)
      .conFijo((f) => f.estimado(140_000))
      .conFijo((f) => f.estimado(10_000).pagado(8_000, '2026-11-14'))
      .conGasto('2026-11-01', 4_000)
      .conGasto('2026-11-02', 7_000)
      .conGasto('2026-11-14', 3_000)
      .build();
    const hoy = fecha('2026-11-14');
    const { resultado } = CalculadoraCierre.resumir(p, hoy);
    // −20.000 + 312.500 − 148.000 − 14.000.
    expect(resultado).toBeCloseToPesos(130_500);
    expect(resultado).toBe(CalculadoraPresupuesto.calcularDia(p, hoy).disponiblePeriodo);
  });

  describe('N8: último saldo del historial y resultado', () => {
    it.each(['2026-11-30', '2026-12-02'])(
      'cerrado el %s (el fin estimado o después), coinciden',
      (cierre) => {
        const p = unPeriodoComoElDeLaVision().conGasto('2026-11-30', 1_000);
        const { resultado } = CalculadoraCierre.resumir(p.build(), fecha(cierre));
        expect(resultado).toBeCloseToPesos(140_000);
        expect(saldoDel(p, cierre)).toBe(resultado);
      },
    );

    it('cerrado antes del fin estimado, el saldo es solo la parte de ese día', () => {
      const p = unPeriodoComoElDeLaVision();
      expect(CalculadoraCierre.resumir(p.build(), fecha('2026-11-03')).resultado).toBeCloseToPesos(
        141_000,
      );
      expect(saldoDel(p, '2026-11-03')).toBeCloseToPesos(5_035.71);
    });
  });
});
