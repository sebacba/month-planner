import { unPeriodo } from '../../../testing/builders/periodo.builder';
import { puertosEnMemoria } from '../../../testing/puertos-en-memoria';
import { PanelHoyQuery } from './panel-hoy.query';

const consultar = async (hoy: string, configurar = unPeriodo()) => {
  const { periodos, reloj } = puertosEnMemoria(hoy);
  await periodos.guardar(configurar.build());
  return new PanelHoyQuery(periodos, reloj).ejecutar();
};

describe('PanelHoyQuery', () => {
  it('sin un período abierto no hay panel', async () => {
    const { periodos, reloj } = puertosEnMemoria();
    expect(await new PanelHoyQuery(periodos, reloj).ejecutar()).toBeNull();
  });

  it('RN-45: encabezado con el nombre del período, el día y el fin estimado', async () => {
    const panel = await consultar(
      '2026-11-14',
      unPeriodo().desde('2026-11-01').hasta('2026-11-30'),
    );
    expect(panel?.nombre).toBe('Período del 01/11 al 30/11');
    expect(panel?.hoy.iso).toBe('2026-11-14');
    expect(panel?.inicio.iso).toBe('2026-11-01');
    expect(panel?.finEstimado.iso).toBe('2026-11-30');
    expect(panel?.dia.diaDelPeriodo).toBe(14);
  });

  it('RN-41: sin ingresos, muestra el aviso "Cargá tus ingresos del mes" y oculta la tarjeta (O3)', async () => {
    const panel = await consultar('2026-11-14');
    // H4.2: sin fijos, también avisa de los fijos, debajo del de ingresos.
    expect(panel?.avisos).toEqual(['cargar-ingresos', 'cargar-fijos']);
    expect(panel?.mostrarTarjeta).toBe(false);
  });

  it('RN-41: con el primer ingreso, el aviso desaparece y se muestra la tarjeta', async () => {
    const panel = await consultar('2026-11-14', unPeriodo().conIngreso('2026-11-14', 170_000));
    // H4.2: queda el de fijos, porque el período todavía no tiene ninguno.
    expect(panel?.avisos).toEqual(['cargar-fijos']);
    expect(panel?.mostrarTarjeta).toBe(true);
  });

  it('RN-18 a RN-20: "Hoy podés gastar" vale ingresos ÷ días restantes', async () => {
    const panel = await consultar(
      '2026-11-14',
      unPeriodo().hasta('2026-11-30').conIngreso('2026-11-14', 170_000),
    );
    expect(panel?.dia.diasRestantes).toBe(17);
    expect(panel?.dia.presupuesto).toBeCloseToPesos(10_000);
    expect(panel?.dia.saldo).toBeCloseToPesos(10_000);
    expect(panel?.dia.disponiblePeriodo).toBeCloseToPesos(170_000);
    expect(panel?.dia.semaforo).toBe('ok');
  });

  it('RN-17: el panel se calcula con los movimientos vigentes de hoy', async () => {
    const panel = await consultar(
      '2026-11-03',
      unPeriodo()
        .conIngreso('2026-11-01', 300_000)
        .conFijo((f) => f.estimado(140_000))
        .conFijo((f) => f.estimado(10_000).pagado(8_000, '2026-11-03'))
        .conGasto('2026-11-01', 4_000)
        .conGasto('2026-11-02', 7_000),
    );
    expect(panel?.dia.presupuesto).toBeCloseToPesos(5_035.71, 2);
  });

  describe('RN-41: aviso "Cargá tus gastos fijos del mes" (H4.2)', () => {
    it('sin fijos, avisa debajo del aviso de ingresos', async () => {
      const panel = await consultar('2026-11-14');
      expect(panel?.avisos).toEqual(['cargar-ingresos', 'cargar-fijos']);
    });

    it('con ingresos y sin fijos, queda solo el aviso de fijos', async () => {
      const panel = await consultar('2026-11-14', unPeriodo().conIngreso('2026-11-01', 1_000));
      expect(panel?.avisos).toEqual(['cargar-fijos']);
    });

    it('con el primer fijo, el aviso desaparece', async () => {
      const panel = await consultar(
        '2026-11-14',
        unPeriodo().conIngreso('2026-11-01', 1_000).conFijo(),
      );
      expect(panel?.avisos).toEqual([]);
    });

    it('un fijo omitido alcanza para que el aviso desaparezca', async () => {
      const panel = await consultar(
        '2026-11-14',
        unPeriodo().conFijo((f) => f.omitido()),
      );
      expect(panel?.avisos).toEqual(['cargar-ingresos']);
    });
  });

  describe('RN-42: aviso "Pasó el fin estimado" (H5.2)', () => {
    const completo = () =>
      unPeriodo().hasta('2026-11-30').conIngreso('2026-11-01', 1_000).conFijo();

    it('el día del fin estimado todavía no avisa', async () => {
      expect((await consultar('2026-11-30', completo()))?.avisos).toEqual([]);
    });

    it('desde el día siguiente, avisa', async () => {
      expect((await consultar('2026-12-01', completo()))?.avisos).toEqual(['fin-estimado-vencido']);
    });

    it('RN-41: va al final, debajo de los avisos de carga inicial', async () => {
      const panel = await consultar('2026-12-01', unPeriodo().hasta('2026-11-30'));
      expect(panel?.avisos).toEqual(['cargar-ingresos', 'cargar-fijos', 'fin-estimado-vencido']);
    });

    it('al cambiar el fin estimado, el aviso desaparece', async () => {
      const { periodos, reloj } = puertosEnMemoria('2026-12-01');
      const periodo = completo().build();
      await periodos.guardar(periodo);
      const query = new PanelHoyQuery(periodos, reloj);
      expect((await query.ejecutar())?.avisos).toEqual(['fin-estimado-vencido']);
      periodo.cambiarFinEstimado(reloj.hoy(), reloj.hoy());
      await periodos.guardar(periodo);
      expect((await query.ejecutar())?.avisos).toEqual([]);
    });
  });

  describe('H4.5: los fijos en el presupuesto (RN-12, RN-13)', () => {
    const conLuz = (luz: (p: ReturnType<typeof unPeriodo>) => ReturnType<typeof unPeriodo>) =>
      luz(unPeriodo().desde('2026-11-01').hasta('2026-11-30').conIngreso('2026-11-01', 300_000));

    it('RN-13: el presupuesto descuenta los fijos comprometidos', async () => {
      const panel = await consultar(
        '2026-11-01',
        conLuz((p) => p.conFijo((f) => f.estimado(150_000))),
      );
      expect(panel?.dia.fijosComprometidos).toBe(15_000_000);
      expect(panel?.dia.presupuesto).toBeCloseToPesos(5_000);
    });

    it('RN-12: pagar un fijo por menos de lo estimado sube el presupuesto desde la fecha de pago', async () => {
      const periodo = () =>
        conLuz((p) => p.conFijo((f) => f.estimado(10_000).pagado(8_000, '2026-11-03')));
      const antes = await consultar('2026-11-02', periodo());
      const desde = await consultar('2026-11-03', periodo());
      expect(antes?.dia.fijosComprometidos).toBe(1_000_000);
      expect(desde?.dia.fijosComprometidos).toBe(800_000);
      expect(desde?.dia.presupuesto).toBeCloseToPesos(292_000 / 28);
    });

    it('RN-12: un fijo agregado hoy cuenta desde hoy', async () => {
      const panel = await consultar(
        '2026-11-14',
        conLuz((p) => p.conFijo((f) => f.estimado(17_000).desde('2026-11-14'))),
      );
      expect(panel?.dia.fijosComprometidos).toBe(1_700_000);
      expect(panel?.dia.presupuesto).toBeCloseToPesos(283_000 / 17);
    });
  });

  describe('RN-22: alerta de disponible negativo', () => {
    it('sin causa mientras el disponible del período es ≥ 0', async () => {
      const panel = await consultar('2026-11-14', unPeriodo().conIngreso('2026-11-01', 10_000));
      expect(panel?.alerta).toBeNull();
    });

    it('aparece en el mismo momento en que el gasto de hoy deja el período en negativo', async () => {
      const panel = await consultar(
        '2026-11-14',
        unPeriodo().conIngreso('2026-11-01', 10_000).conGasto('2026-11-14', 12_000),
      );
      expect(panel?.dia.disponibleInicio).toBeGreaterThan(0);
      expect(panel?.alerta).toBe('ritmo-de-gasto');
    });

    it('sigue al día siguiente, con el presupuesto negativo', async () => {
      const panel = await consultar(
        '2026-11-15',
        unPeriodo().conIngreso('2026-11-01', 10_000).conGasto('2026-11-14', 12_000),
      );
      expect(panel?.dia.presupuesto).toBeLessThan(0);
      expect(panel?.alerta).toBe('ritmo-de-gasto');
    });

    it('informa la causa "fijos superan ingresos"', async () => {
      const panel = await consultar(
        '2026-11-14',
        unPeriodo()
          .conIngreso('2026-11-01', 10_000)
          .conFijo((f) => f.estimado(15_000)),
      );
      expect(panel?.alerta).toBe('fijos-superan-ingresos');
    });

    it('RN-41: sin ingresos, el aviso de ingresos va en lugar de la alerta', async () => {
      const panel = await consultar('2026-11-14', unPeriodo().conGasto('2026-11-14', 1_000));
      expect(panel?.dia.disponiblePeriodo).toBeLessThan(0);
      expect(panel?.avisos).toEqual(['cargar-ingresos', 'cargar-fijos']);
      expect(panel?.alerta).toBeNull();
    });
  });

  describe('gastos de hoy (P02)', () => {
    it('lista solo los de hoy, del más nuevo al más viejo', async () => {
      const panel = await consultar(
        '2026-11-14',
        unPeriodo()
          .conGasto('2026-11-13', 1_000, 'Ayer')
          .conGasto('2026-11-14', 2_000, 'Uber', 'Transporte')
          .conGasto('2026-11-14', 3_000, null, 'Salud'),
      );
      expect(panel?.gastosHoy).toEqual([
        {
          id: 'gasto-3',
          fecha: expect.objectContaining({ iso: '2026-11-14' }),
          concepto: null,
          categoria: 'Salud',
          monto: 300_000,
        },
        {
          id: 'gasto-2',
          fecha: expect.objectContaining({ iso: '2026-11-14' }),
          concepto: 'Uber',
          categoria: 'Transporte',
          monto: 200_000,
        },
      ]);
      expect(panel?.dia.gastoDelDia).toBe(500_000);
    });

    it('sin gastos hoy, la lista está vacía', async () => {
      expect((await consultar('2026-11-14'))?.gastosHoy).toEqual([]);
    });
  });

  describe('últimos días (P02)', () => {
    it('RN-21: hasta 7 días con el semáforo de cada uno, terminando hoy', async () => {
      const panel = await consultar(
        '2026-11-14',
        unPeriodo()
          .desde('2026-11-01')
          .hasta('2026-11-30')
          .conIngreso('2026-11-01', 300_000)
          .conGasto('2026-11-13', 50_000),
      );
      const dias = panel?.ultimosDias ?? [];
      expect(dias.map((d) => d.fecha.iso)).toEqual([
        '2026-11-08',
        '2026-11-09',
        '2026-11-10',
        '2026-11-11',
        '2026-11-12',
        '2026-11-13',
        '2026-11-14',
      ]);
      expect(dias.map((d) => d.semaforo)).toEqual(['ok', 'ok', 'ok', 'ok', 'ok', 'bad', 'ok']);
      expect(dias.map((d) => d.esHoy)).toEqual([false, false, false, false, false, false, true]);
    });

    it('al empezar el período hay menos de 7 días', async () => {
      const panel = await consultar('2026-11-03', unPeriodo().desde('2026-11-01'));
      expect(panel?.ultimosDias.map((d) => d.fecha.iso)).toEqual([
        '2026-11-01',
        '2026-11-02',
        '2026-11-03',
      ]);
    });
  });

  it('RN-42: después del fin estimado, todo el disponible queda para hoy', async () => {
    const panel = await consultar(
      '2026-12-02',
      unPeriodo().hasta('2026-11-30').conIngreso('2026-11-01', 30_000),
    );
    expect(panel?.dia.diasRestantes).toBe(1);
    expect(panel?.dia.saldo).toBeCloseToPesos(30_000);
  });

  describe('arrastre sin ingresos (H6.4)', () => {
    it('N2: no se ve la tarjeta, pero el arrastre está en el disponible del período', async () => {
      const panel = await consultar('2026-11-14', unPeriodo().conArrastre(16_000));
      expect(panel?.mostrarTarjeta).toBe(false);
      expect(panel?.avisos).toContain('cargar-ingresos');
      expect(panel?.dia.arrastre).toBeCloseToPesos(16_000);
      expect(panel?.dia.disponiblePeriodo).toBeCloseToPesos(16_000);
    });

    it('N3, RN-41: con arrastre negativo, el aviso de ingresos reemplaza a la alerta de RN-22', async () => {
      const panel = await consultar('2026-11-14', unPeriodo().conArrastre(-50_000));
      expect(panel?.avisos).toContain('cargar-ingresos');
      expect(panel?.alerta).toBeNull();
      expect(panel?.dia.disponiblePeriodo).toBeCloseToPesos(-50_000);
    });

    it('N3, RN-22: con un ingreso que no alcanza a cubrirlo, aparece la alerta', async () => {
      const panel = await consultar(
        '2026-11-14',
        unPeriodo().conArrastre(-50_000).conIngreso('2026-11-14', 10_000),
      );
      expect(panel?.avisos).not.toContain('cargar-ingresos');
      expect(panel?.alerta).toBe('fijos-superan-ingresos');
      expect(panel?.dia.disponiblePeriodo).toBeCloseToPesos(-40_000);
    });
  });
});
