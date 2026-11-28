import { unPeriodo } from '../../../testing/builders/periodo.builder';
import { fecha } from '../../../testing/fechas';
import { CalculadoraPresupuesto } from './calculadora-presupuesto';

/** Ejemplo de la sección 7 del documento de visión, con el gasto del 02/11 parametrizable. */
const ejemploSeccion7 = (gastoDel02 = 7_000) =>
  unPeriodo()
    .desde('2026-11-01')
    .hasta('2026-11-30')
    .conIngreso('2026-11-01', 300_000)
    .conFijo((f) => f.concepto('Alquiler').estimado(140_000))
    .conFijo((f) => f.id('luz').concepto('Luz').estimado(10_000).pagado(8_000, '2026-11-03'))
    .conGasto('2026-11-01', 4_000)
    .conGasto('2026-11-02', gastoDel02)
    .build();

describe('CalculadoraPresupuesto — ejemplo del documento de visión §7 (golden)', () => {
  const periodo = ejemploSeccion7();

  it.each`
    dia             | dias  | fijos      | previos   | disponible | presupuesto | gasto    | saldo        | semaforo
    ${'2026-11-01'} | ${30} | ${150_000} | ${0}      | ${150_000} | ${5_000}    | ${4_000} | ${1_000}     | ${'ok'}
    ${'2026-11-02'} | ${29} | ${150_000} | ${4_000}  | ${146_000} | ${5_034.48} | ${7_000} | ${-1_965.52} | ${'bad'}
    ${'2026-11-03'} | ${28} | ${148_000} | ${11_000} | ${141_000} | ${5_035.71} | ${0}     | ${5_035.71}  | ${'ok'}
  `(
    'RN-19: día $dia',
    ({ dia, dias, fijos, previos, disponible, presupuesto, gasto, saldo, semaforo }) => {
      const r = CalculadoraPresupuesto.calcularDia(periodo, fecha(dia));
      expect(r.fecha.iso).toBe(dia);
      expect(r.diasRestantes).toBe(dias);
      expect(r.arrastre).toBeCloseToPesos(0);
      expect(r.ingresos).toBeCloseToPesos(300_000);
      expect(r.fijosComprometidos).toBeCloseToPesos(fijos);
      expect(r.gastosPrevios).toBeCloseToPesos(previos);
      expect(r.disponibleInicio).toBeCloseToPesos(disponible);
      expect(r.presupuesto).toBeCloseToPesos(presupuesto, 2);
      expect(r.gastoDelDia).toBeCloseToPesos(gasto);
      expect(r.saldo).toBeCloseToPesos(saldo, 2);
      expect(r.semaforo).toBe(semaforo);
      expect(r.causa).toBeNull();
    },
  );

  it('RN-20: el disponible del período descuenta también el gasto del día', () => {
    expect(
      CalculadoraPresupuesto.calcularDia(periodo, fecha('2026-11-02')).disponiblePeriodo,
    ).toBeCloseToPesos(139_000);
  });

  it('"Te pasaste": lo gastado por encima del presupuesto del día', () => {
    expect(CalculadoraPresupuesto.calcularDia(periodo, fecha('2026-11-01')).excedido).toBe(0);
    expect(
      CalculadoraPresupuesto.calcularDia(periodo, fecha('2026-11-02')).excedido,
    ).toBeCloseToPesos(1_965.52, 2);
  });

  it('"Día N": el número de día dentro del período', () => {
    expect(CalculadoraPresupuesto.calcularDia(periodo, fecha('2026-11-01')).diaDelPeriodo).toBe(1);
    expect(CalculadoraPresupuesto.calcularDia(periodo, fecha('2026-11-03')).diaDelPeriodo).toBe(3);
  });

  it('la barra muestra lo gastado sobre el presupuesto del día', () => {
    expect(CalculadoraPresupuesto.calcularDia(periodo, fecha('2026-11-01')).progreso).toBe(0.8);
    expect(CalculadoraPresupuesto.calcularDia(periodo, fecha('2026-11-02')).progreso).toBe(1);
  });

  it('RN-17: corregir el gasto del 02/11 a $ 5.000 recalcula los días siguientes', () => {
    const corregido = ejemploSeccion7(5_000);
    const r = CalculadoraPresupuesto.calcularDia(corregido, fecha('2026-11-03'));
    expect(r.disponibleInicio).toBeCloseToPesos(143_000);
    expect(r.presupuesto).toBeCloseToPesos(143_000 / 28, 2);
    const del02 = CalculadoraPresupuesto.calcularDia(corregido, fecha('2026-11-02'));
    expect(del02.saldo).toBeCloseToPesos(34.48, 2);
    expect(del02.semaforo).toBe('warn');
  });
});

describe('CalculadoraPresupuesto', () => {
  it('RN-14: un ingreso cuenta desde su fecha, no antes', () => {
    const p = unPeriodo().conIngreso('2026-11-01', 30_000).conIngreso('2026-11-05', 60_000).build();
    expect(CalculadoraPresupuesto.calcularDia(p, fecha('2026-11-04')).ingresos).toBeCloseToPesos(
      30_000,
    );
    expect(CalculadoraPresupuesto.calcularDia(p, fecha('2026-11-05')).ingresos).toBeCloseToPesos(
      90_000,
    );
  });

  it('RN-18: el último día del fin estimado reparte todo el disponible (÷ 1)', () => {
    const p = unPeriodo().hasta('2026-11-30').conIngreso('2026-11-01', 30_000).build();
    const r = CalculadoraPresupuesto.calcularDia(p, fecha('2026-11-30'));
    expect(r.diasRestantes).toBe(1);
    expect(r.presupuesto).toBeCloseToPesos(30_000);
  });

  it('RN-42: después del fin estimado, todo el disponible queda para hoy', () => {
    const p = unPeriodo().hasta('2026-11-30').conIngreso('2026-11-01', 30_000).build();
    const r = CalculadoraPresupuesto.calcularDia(p, fecha('2026-12-03'));
    expect(r.diasRestantes).toBe(1);
    expect(r.presupuesto).toBeCloseToPesos(30_000);
  });

  it('RN-19: el arrastre suma al disponible', () => {
    const p = unPeriodo().conArrastre(-6_000).conIngreso('2026-11-01', 36_000).build();
    const r = CalculadoraPresupuesto.calcularDia(p, fecha('2026-11-01'));
    expect(r.arrastre).toBeCloseToPesos(-6_000);
    expect(r.disponibleInicio).toBeCloseToPesos(30_000);
  });

  it('RN-22: informa la causa cuando el disponible es negativo', () => {
    const p = unPeriodo()
      .conIngreso('2026-11-01', 100_000)
      .conFijo((f) => f.estimado(150_000))
      .build();
    const r = CalculadoraPresupuesto.calcularDia(p, fecha('2026-11-01'));
    expect(r.presupuesto).toBeLessThan(0);
    expect(r.causa).toBe('fijos-superan-ingresos');
    expect(r.semaforo).toBe('bad');
  });

  it('sin ingresos, el presupuesto es cero y el semáforo amarillo', () => {
    const r = CalculadoraPresupuesto.calcularDia(unPeriodo().build(), fecha('2026-11-01'));
    expect(r.presupuesto).toBe(0);
    expect(r.saldo).toBe(0);
    expect(r.semaforo).toBe('warn');
  });

  it('F08: calcula un rango día por día desde el inicio, incluidos los días sin gastos', () => {
    const periodo = ejemploSeccion7();
    const rango = CalculadoraPresupuesto.calcularRango(periodo, fecha('2026-11-03'));
    expect(rango.map((d) => d.fecha.iso)).toEqual(['2026-11-01', '2026-11-02', '2026-11-03']);
    expect(rango[2]).toEqual(CalculadoraPresupuesto.calcularDia(periodo, fecha('2026-11-03')));
  });

  it('un rango que termina antes del inicio está vacío', () => {
    expect(CalculadoraPresupuesto.calcularRango(ejemploSeccion7(), fecha('2026-10-31'))).toEqual(
      [],
    );
  });
});
