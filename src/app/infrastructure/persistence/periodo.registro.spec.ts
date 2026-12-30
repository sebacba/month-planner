import { unPeriodo } from '../../../testing/builders/periodo.builder';
import { instantanea } from '../../../testing/contracts/periodo-repository.contract';
import { aRegistro, desdeRegistro, RegistroGastoFijo } from './periodo.registro';

const conLuzPagada = () =>
  unPeriodo()
    .id('p')
    .conFijo((f) => f.id('luz').categoria('Salud').estimado(10_000).pagado(8_000, '2026-11-03'))
    .build();

describe('Registro de período (mapper de persistencia)', () => {
  it('ida y vuelta sin perder datos', () => {
    const p = unPeriodo()
      .id('p')
      .conArrastre(-50)
      .conIngreso('2026-11-01', 100)
      .conFijo((f) => f.omitido())
      .conGasto('2026-11-02', 20, 'Uber')
      .conGasto('2026-11-02', 30)
      .cerradoEl('2026-11-05')
      .build();
    expect(instantanea(desdeRegistro(aRegistro(p)))).toEqual(instantanea(p));
  });

  it('guarda montos en centavos y fechas en ISO, sin datos calculados (RN-17)', () => {
    const r = aRegistro(conLuzPagada());
    expect(r.periodo).toEqual({
      id: 'p',
      inicio: '2026-11-01',
      finEstimado: '2026-11-30',
      estado: 'abierto',
      fechaCierre: null,
      arrastreCent: 0,
      // Iteración 6: los datos del cierre, vacíos mientras está abierto (RN-28, N9).
      resultadoCent: null,
      decision: null,
      ordenCierre: null,
    });
    expect(r.fijos[0]).toEqual({
      id: 'luz',
      periodoId: 'p',
      orden: 0,
      concepto: 'Fijo',
      categoria: 'Salud',
      estimadoCent: 1_000_000,
      estado: 'pagado',
      realCent: 800_000,
      fechaPago: '2026-11-03',
      fechaAlta: '2026-11-01',
    });
  });

  it('RN-33: guarda la categoría del gasto variable', () => {
    const r = aRegistro(
      unPeriodo().id('p').conGasto('2026-11-02', 20, 'Uber', 'Transporte').build(),
    );
    expect(r.gastos[0]).toEqual({
      id: 'gasto-1',
      periodoId: 'p',
      orden: 0,
      fecha: '2026-11-02',
      concepto: 'Uber',
      categoria: 'Transporte',
      montoCent: 2_000,
      creadoEn: 1,
    });
  });

  it('RN-33 (H4.3): guarda y recupera la categoría del gasto fijo', () => {
    const p = conLuzPagada();
    expect(aRegistro(p).fijos[0]?.categoria).toBe('Salud');
    expect(desdeRegistro(aRegistro(p)).fijos[0]?.categoria).toBe('Salud');
  });

  it('RN-32 (H4.3): rechaza un fijo guardado con una categoría que no existe', () => {
    const r = aRegistro(conLuzPagada());
    const roto = { ...r, fijos: r.fijos.map((f) => ({ ...f, categoria: 'Mascotas' })) };
    expect(() => desdeRegistro(roto)).toThrowRegla('RN-32');
  });

  it('RN-32: rechaza un gasto guardado con una categoría que no existe', () => {
    const r = aRegistro(unPeriodo().id('p').conGasto('2026-11-02', 20).build());
    const roto = { ...r, gastos: r.gastos.map((g) => ({ ...g, categoria: 'Mascotas' })) };
    expect(() => desdeRegistro(roto)).toThrowRegla('RN-32');
  });

  it('ADR-12: rechaza un fijo pagado sin fecha de pago o sin monto real', () => {
    const r = aRegistro(conLuzPagada());
    const roto = (cambio: Partial<RegistroGastoFijo>) => ({
      ...r,
      fijos: r.fijos.map((f) => ({ ...f, ...cambio })),
    });
    expect(() => desdeRegistro(roto({ fechaPago: null }))).toThrow(/pagado/);
    expect(() => desdeRegistro(roto({ realCent: null }))).toThrow(/pagado/);
  });

  it('rechaza un período cerrado sin fecha de cierre', () => {
    const r = aRegistro(unPeriodo().build());
    expect(() => desdeRegistro({ ...r, periodo: { ...r.periodo, estado: 'cerrado' } })).toThrow(
      /cerrado/,
    );
  });

  describe('datos del cierre (H6.1)', () => {
    const cerrado = () =>
      unPeriodo()
        .id('p')
        .conIngreso('2026-11-01', 100)
        .cerradoEl('2026-11-05', { resultado: -55_000.5, decision: 'arrastrar', orden: 3 })
        .build();

    it('RN-28, N9: guarda el resultado en centavos, la decisión y el orden', () => {
      expect(aRegistro(cerrado()).periodo).toMatchObject({
        estado: 'cerrado',
        fechaCierre: '2026-11-05',
        resultadoCent: -5_500_050,
        decision: 'arrastrar',
        ordenCierre: 3,
      });
    });

    it('RN-28: ida y vuelta de un período cerrado con resultado negativo', () => {
      expect(instantanea(desdeRegistro(aRegistro(cerrado())))).toEqual(instantanea(cerrado()));
    });

    it.each(['fechaCierre', 'resultadoCent', 'decision', 'ordenCierre'] as const)(
      'ADR-12: rechaza un período cerrado sin %s',
      (campo) => {
        const r = aRegistro(cerrado());
        expect(() => desdeRegistro({ ...r, periodo: { ...r.periodo, [campo]: null } })).toThrow(
          /el período p está cerrado sin/,
        );
      },
    );
  });

  it('recupera los movimientos en el orden en que se cargaron', () => {
    const r = aRegistro(
      unPeriodo().id('p').conIngreso('2026-11-03', 1).conIngreso('2026-11-01', 2).build(),
    );
    const desordenado = { ...r, ingresos: [...r.ingresos].reverse() };
    expect(desdeRegistro(desordenado).ingresos.map((i) => i.id)).toEqual([
      'ingreso-1',
      'ingreso-2',
    ]);
  });
});
