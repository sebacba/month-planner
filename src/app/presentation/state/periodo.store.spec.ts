import { TestBed } from '@angular/core/testing';
import { unCatalogo } from '../../../testing/builders/catalogo.builder';
import { unPeriodo } from '../../../testing/builders/periodo.builder';
import { puertosEnMemoria } from '../../../testing/puertos-en-memoria';
import { CierreDto } from '../../application/dto/cierre.dto';
import { Deshacer, PeriodoStore } from './periodo.store';
import { proveerPuertos } from './puertos';

const preparar = async (conPeriodo = true) => {
  const puertos = puertosEnMemoria('2026-11-14');
  if (conPeriodo) {
    await puertos.periodos.guardar(unPeriodo().desde('2026-11-01').hasta('2026-11-30').build());
  }
  TestBed.configureTestingModule({ providers: proveerPuertos(puertos) });
  return { puertos, store: TestBed.inject(PeriodoStore) };
};

describe('PeriodoStore', () => {
  it('carga el panel de Hoy del período abierto', async () => {
    const { store } = await preparar();
    expect(store.panel()).toBeNull();
    await store.recargarPanel();
    expect(store.panel()?.nombre).toBe('Período del 01/11 al 30/11');
  });

  it('RN-41: al registrar un ingreso, el panel se recalcula al instante', async () => {
    const { store } = await preparar();
    await store.recargarPanel();
    expect(store.panel()?.avisos).toEqual(['cargar-ingresos', 'cargar-fijos']);
    await store.registrarIngreso({ monto: 17_000_000, concepto: 'Sueldo' });
    expect(store.panel()?.avisos).toEqual(['cargar-fijos']);
    expect(store.panel()?.dia.saldo).toBeCloseToPesos(10_000);
  });

  it('RN-15: al registrar un gasto, el panel se recalcula al instante', async () => {
    const { store } = await preparar();
    await store.registrarIngreso({ monto: 17_000_000, concepto: 'Sueldo' });
    const gasto = await store.registrarGasto({ monto: 400_000, categoria: 'Transporte' });
    expect(gasto.categoria).toBe('Transporte');
    expect(store.panel()?.dia.gastoDelDia).toBe(400_000);
    expect(store.panel()?.dia.saldo).toBeCloseToPesos(6_000);
  });

  describe('Movimientos (P06)', () => {
    const conMovimientos = async () => {
      const r = await preparar();
      await r.store.registrarIngreso({
        monto: 30_000_000,
        concepto: 'Sueldo',
        fecha: '2026-11-01',
      });
      await r.store.registrarGasto({ monto: 100_000, categoria: 'Otros', fecha: '2026-11-13' });
      await r.store.registrarGasto({ monto: 200_000, categoria: 'Salud' });
      return r;
    };

    it('carga los movimientos del período abierto', async () => {
      const { store } = await conMovimientos();
      await store.recargarMovimientos();
      expect(store.movimientos()?.totalGastos).toBe(300_000);
      expect(store.movimientos()?.ingresos).toHaveLength(1);
    });

    it('RN-17: editar un gasto de ayer recalcula el panel de hoy y los movimientos', async () => {
      const { store } = await conMovimientos();
      const antes = store.panel()?.dia.presupuesto ?? 0;
      await store.editarGasto('id-2', { monto: 50_000, categoria: 'Otros', fecha: '2026-11-13' });
      expect((store.panel()?.dia.presupuesto ?? 0) - antes).toBeCloseTo(50_000 / 17);
      expect(store.movimientos()?.totalGastos).toBe(250_000);
    });

    it('RN-31: eliminar un gasto y deshacer lo restaura', async () => {
      const { store } = await conMovimientos();
      const deshacer = await store.eliminarGasto('id-3');
      expect(store.panel()?.gastosHoy).toEqual([]);
      expect(store.movimientos()?.totalGastos).toBe(100_000);
      await deshacer();
      expect(store.panel()?.gastosHoy.map((g) => g.id)).toEqual(['id-3']);
      expect(store.movimientos()?.totalGastos).toBe(300_000);
    });

    it('RN-17: editar un ingreso recalcula el panel', async () => {
      const { store } = await conMovimientos();
      await store.editarIngreso('id-1', { monto: 1_000, concepto: 'Sueldo', fecha: '2026-11-01' });
      expect(store.movimientos()?.totalIngresos).toBe(1_000);
      expect(store.panel()?.alerta).toBe('ritmo-de-gasto');
    });

    it('RN-31, RN-41: eliminar el único ingreso vuelve a mostrar el aviso; deshacer lo restaura', async () => {
      const { store } = await conMovimientos();
      const deshacer = await store.eliminarIngreso('id-1');
      expect(store.panel()?.avisos).toEqual(['cargar-ingresos', 'cargar-fijos']);
      await deshacer();
      expect(store.panel()?.avisos).toEqual(['cargar-fijos']);
      expect(store.movimientos()?.ingresos.map((i) => i.id)).toEqual(['id-1']);
    });
  });

  it('RN-43: al iniciar el período, el estado pasa a abierto y se carga el panel', async () => {
    const { store } = await preparar(false);
    expect((await store.cargarEstado()).tipo).toBe('sin-periodos');
    expect(await store.iniciarPeriodo()).toBe('Período del 14/11 al 13/12');
    expect(store.estado()?.tipo).toBe('abierto');
    expect(store.panel()?.nombre).toBe('Período del 14/11 al 13/12');
  });

  it('un ingreso inválido no cambia el panel y propaga el error de la regla', async () => {
    const { store } = await preparar();
    await store.recargarPanel();
    await expect(store.registrarIngreso({ monto: 0, concepto: 'Sueldo' })).rejects.toMatchObject({
      codigo: 'RN-14',
    });
    expect(store.panel()?.avisos).toEqual(['cargar-ingresos', 'cargar-fijos']);
  });

  describe('Fin estimado (H5.1)', () => {
    it('RN-17, RN-45: cambiarlo actualiza Hoy y el historial al instante', async () => {
      const { store } = await preparar();
      await store.registrarIngreso({ monto: 30_000_000, concepto: 'Sueldo', fecha: '2026-11-01' });
      expect((await store.cambiarFinEstimado('2026-12-10')).iso).toBe('2026-12-10');
      expect(store.panel()?.nombre).toBe('Período del 01/11 al 10/12');
      expect(store.panel()?.dia.diasRestantes).toBe(27);
      expect(store.historial()?.nombre).toBe('Período del 01/11 al 10/12');
      // El 01/11 pasa de 300.000 ÷ 30 a 300.000 ÷ 40.
      expect(store.historial()?.dias.at(-1)?.presupuesto).toBeCloseToPesos(7_500);
    });

    it('RN-42: una fecha inválida propaga el error y no cambia nada', async () => {
      const { store } = await preparar();
      await store.recargarPanel();
      await store.recargarHistorial();
      const antes = { panel: store.panel(), historial: store.historial() };
      expect(antes.historial?.nombre).toBe('Período del 01/11 al 30/11');
      await expect(store.cambiarFinEstimado('2026-11-13')).rejects.toMatchObject({
        codigo: 'RN-42',
      });
      expect(store.panel()).toBe(antes.panel);
      expect(store.historial()).toBe(antes.historial);
    });
  });

  describe('Historial (H5.3, P10)', () => {
    /** El gasto del día `dia` según el historial, en centavos. */
    const gastoDel = (store: PeriodoStore, dia: string) =>
      store.historial()?.dias.find((d) => d.fecha.iso === dia)?.gasto;

    it('carga el historial del período abierto', async () => {
      const { store } = await preparar();
      expect(store.historial()).toBeNull();
      await store.recargarHistorial();
      expect(store.historial()?.nombre).toBe('Período del 01/11 al 30/11');
      expect(store.historial()?.dias).toHaveLength(14);
    });

    it('RN-17: registrar, editar, eliminar y deshacer un gasto lo recalculan', async () => {
      const { store } = await preparar();
      await store.registrarIngreso({ monto: 30_000_000, concepto: 'Sueldo', fecha: '2026-11-01' });
      const presupuestoDeHoy = () => store.historial()?.dias[0]?.presupuesto;

      const gasto = await store.registrarGasto({
        monto: 400_000,
        categoria: 'Otros',
        fecha: '2026-11-13',
      });
      expect(gastoDel(store, '2026-11-13')).toBe(400_000);
      expect(presupuestoDeHoy()).toBeCloseToPesos(296_000 / 17);

      await store.editarGasto(gasto.id, {
        monto: 1_100_000,
        categoria: 'Otros',
        fecha: '2026-11-13',
      });
      expect(gastoDel(store, '2026-11-13')).toBe(1_100_000);
      expect(presupuestoDeHoy()).toBeCloseToPesos(17_000);

      const deshacer = await store.eliminarGasto(gasto.id);
      expect(gastoDel(store, '2026-11-13')).toBe(0);
      expect(presupuestoDeHoy()).toBeCloseToPesos(300_000 / 17);

      await deshacer();
      expect(gastoDel(store, '2026-11-13')).toBe(1_100_000);
      expect(presupuestoDeHoy()).toBeCloseToPesos(17_000);
    });

    it('RN-12, RN-17: pagar un fijo lo recalcula desde la fecha de pago', async () => {
      const { store } = await preparar();
      await store.registrarIngreso({ monto: 30_000_000, concepto: 'Sueldo', fecha: '2026-11-01' });
      const fijo = await store.agregarFijo({
        concepto: 'Luz',
        estimado: 4_500_000,
        categoria: 'Hogar',
        enPlantilla: false,
      });
      // (300.000 − 45.000) ÷ 17 días.
      expect(store.historial()?.dias[0]?.presupuesto).toBeCloseToPesos(15_000);
      await store.editarFijo(fijo.id, { estimado: 4_500_000, real: 2_800_000 });
      // (300.000 − 28.000) ÷ 17 días.
      expect(store.historial()?.dias[0]?.presupuesto).toBeCloseToPesos(16_000);
    });
  });

  describe('Conceptos (H3.3)', () => {
    it('RN-35, RN-36, RN-16: sugiere los conceptos de gastos con sus usos y la categoría sugerida', async () => {
      const { store } = await preparar();
      await store.registrarGasto({ monto: 100, concepto: 'Uber', categoria: 'Transporte' });
      expect(await store.sugerirConceptos('gasto', 'ub')).toEqual({
        sugerencias: [{ texto: 'Uber', usos: 1, categoria: 'Transporte' }],
        conceptoNuevo: true,
      });
    });

    it('RN-35, RN-37: el concepto de un ingreso se sugiere solo en los ingresos', async () => {
      const { store } = await preparar();
      await store.registrarIngreso({ monto: 100, concepto: 'Sueldo' });
      expect((await store.sugerirConceptos('ingreso', 'su')).sugerencias).toEqual([
        { texto: 'Sueldo', usos: 1 },
      ]);
      expect((await store.sugerirConceptos('gasto', 'su')).sugerencias).toEqual([]);
    });

    it('RN-34, RN-37: un texto equivalente a un concepto existente no es nuevo', async () => {
      const { store, puertos } = await preparar();
      await puertos.catalogos.guardar(unCatalogo('gasto', 'Uber'));
      expect(await store.sugerirConceptos('gasto', ' UBER ')).toEqual({
        sugerencias: [{ texto: 'Uber', usos: 0, categoria: 'Otros' }],
        conceptoNuevo: false,
      });
    });

    it('RN-37 (decisión 4): editar un gasto con un concepto nuevo lo agrega al catálogo', async () => {
      const { store } = await preparar();
      const gasto = await store.registrarGasto({ monto: 100, categoria: 'Otros' });
      await store.editarGasto(gasto.id, {
        monto: 100,
        concepto: 'Pizza',
        categoria: 'Salidas',
        fecha: '2026-11-14',
      });
      expect((await store.sugerirConceptos('gasto', 'piz')).sugerencias).toEqual([
        { texto: 'Pizza', usos: 1, categoria: 'Salidas' },
      ]);
    });
  });

  describe('Fijos (H4.2 a H4.5)', () => {
    const conSueldo = async () => {
      const r = await preparar();
      await r.store.registrarIngreso({
        monto: 30_000_000,
        concepto: 'Sueldo',
        fecha: '2026-11-01',
      });
      return r;
    };
    const alquiler = {
      concepto: 'Alquiler',
      estimado: 14_000_000,
      categoria: 'Hogar',
      enPlantilla: true,
    };

    it('carga los fijos del período abierto', async () => {
      const { store } = await preparar();
      expect(store.fijos()).toBeNull();
      await store.recargarFijos();
      expect(store.fijos()?.sinFijos).toBe(true);
      expect(store.fijos()?.fijos).toEqual([]);
    });

    it('RN-41, RN-13: agregar un fijo recalcula Hoy y Fijos al instante', async () => {
      const { store } = await conSueldo();
      const fijo = await store.agregarFijo(alquiler);
      expect(fijo.concepto.texto).toBe('Alquiler');
      expect(store.panel()?.avisos).toEqual([]);
      expect(store.panel()?.dia.fijosComprometidos).toBe(14_000_000);
      expect(store.fijos()?.sinFijos).toBe(false);
      expect(store.fijos()?.totales).toEqual({ estimado: 14_000_000, real: 0 });
    });

    it('RN-07: con la casilla tildada, el fijo queda en la plantilla', async () => {
      const { store, puertos } = await conSueldo();
      await store.agregarFijo(alquiler);
      expect((await puertos.plantilla.obtener()).items.map((i) => i.concepto.texto)).toEqual([
        'Alquiler',
      ]);
    });

    it('RN-12: pagar por menos de lo estimado devuelve la diferencia y sube el presupuesto de hoy', async () => {
      const { store } = await conSueldo();
      const fijo = await store.agregarFijo(alquiler);
      const antes = store.panel()?.dia.presupuesto ?? 0;
      const r = await store.editarFijo(fijo.id, { estimado: 14_000_000, real: 13_000_000 });
      expect(r).toEqual({ concepto: 'Alquiler', diferencia: { tipo: 'menos', monto: 1_000_000 } });
      expect((store.panel()?.dia.presupuesto ?? 0) - antes).toBeCloseTo(1_000_000 / 17);
      expect(store.fijos()?.totales.real).toBe(13_000_000);
    });

    it('RN-31, RN-09: omitir devuelve lo liberado y «Deshacer» lo vuelve a contar', async () => {
      const { store } = await conSueldo();
      const fijo = await store.agregarFijo(alquiler);
      const omision = await store.omitirFijo(fijo.id);
      expect(omision.concepto).toBe('Alquiler');
      expect(omision.liberado).toBe(14_000_000);
      expect(store.panel()?.dia.fijosComprometidos).toBe(0);
      expect(store.fijos()?.fijos[0]?.estado).toBe('omitido');
      await omision.deshacer();
      expect(store.panel()?.dia.fijosComprometidos).toBe(14_000_000);
      expect(store.fijos()?.fijos[0]?.estado).toBe('pendiente');
    });

    it('RN-09: un «Deshacer» tardío no borra el pago cargado después de volver a incluir el fijo', async () => {
      const { store } = await conSueldo();
      const fijo = await store.agregarFijo(alquiler);
      const omision = await store.omitirFijo(fijo.id);
      await store.incluirFijo(fijo.id);
      await store.editarFijo(fijo.id, { estimado: 14_000_000, real: 13_000_000 });
      await expect(omision.deshacer()).rejects.toMatchObject({ codigo: 'RN-09' });
      await store.recargarFijos();
      expect(store.fijos()?.fijos[0]).toMatchObject({ estado: 'pagado', real: 13_000_000 });
      expect(store.fijos()?.totales.real).toBe(13_000_000);
    });

    it('RN-09: «Incluir este mes» vuelve a contar un fijo omitido', async () => {
      const { store } = await conSueldo();
      const fijo = await store.agregarFijo(alquiler);
      await store.omitirFijo(fijo.id);
      await store.incluirFijo(fijo.id);
      expect(store.fijos()?.fijos[0]?.estado).toBe('pendiente');
      expect(store.panel()?.dia.fijosComprometidos).toBe(14_000_000);
    });

    it('RN-17: un ingreso registrado desde Hoy también recalcula Fijos', async () => {
      const { store } = await preparar();
      await store.recargarFijos();
      await store.agregarFijo(alquiler);
      await store.registrarIngreso({ monto: 100, concepto: 'Venta' });
      expect(store.fijos()?.fijos).toHaveLength(1);
    });

    it('un fijo inválido no cambia Fijos y propaga el error de la regla', async () => {
      const { store } = await conSueldo();
      await store.recargarFijos();
      await expect(store.agregarFijo({ ...alquiler, concepto: '' })).rejects.toMatchObject({
        codigo: 'RN-29',
      });
      expect(store.fijos()?.sinFijos).toBe(true);
    });

    it('D-T2, D-N2: en P09 (contexto fijo) sugiere con la categoría del fijo', async () => {
      const { store } = await conSueldo();
      await store.agregarFijo({ ...alquiler, categoria: 'Educación' });
      expect(await store.sugerirConceptos('gasto', 'alq', 'fijo')).toEqual({
        sugerencias: [{ texto: 'Alquiler', usos: 1, categoria: 'Educación' }],
        conceptoNuevo: true,
      });
    });
  });

  describe('Cierre, reinicio y períodos cerrados (H6.1 a H6.3)', () => {
    const CIERRE: CierreDto = { decision: 'descartar', fijosAlEstimado: true, confirmado: true };

    /** Un ingreso, un gasto y un fijo pendiente, y cómo eliminar cada uno. */
    const conMovimientos = async () => {
      const { puertos, store } = await preparar();
      const ingreso = await store.registrarIngreso({ monto: 30_000_000, concepto: 'Sueldo' });
      const gasto = await store.registrarGasto({ monto: 1_000_000, categoria: 'Otros' });
      const fijo = await store.agregarFijo({
        concepto: 'Alquiler',
        estimado: 14_000_000,
        categoria: 'Hogar',
        enPlantilla: false,
      });
      const eliminar: Record<string, () => Promise<Deshacer>> = {
        gasto: () => store.eliminarGasto(gasto.id),
        ingreso: () => store.eliminarIngreso(ingreso.id),
        fijo: async () => (await store.omitirFijo(fijo.id)).deshacer,
      };
      /** Lo que quedó guardado de los tres. */
      const guardado = async () => {
        const p = await puertos.periodos.porId('periodo-1');
        return {
          ingreso: p?.ingresos.length,
          gasto: p?.gastos.length,
          fijo: p?.fijos[0]?.estado.tipo,
        };
      };
      const eliminarMovimiento = (tipo: string) => {
        const accion = eliminar[tipo];
        if (!accion) throw new Error(`No se sabe eliminar: ${tipo}`);
        return accion();
      };
      return { puertos, store, eliminarMovimiento, guardado };
    };
    const ELIMINADO: Record<string, unknown> = { gasto: 0, ingreso: 0, fijo: 'omitido' };

    it('RN-28: carga el resumen para cerrar', async () => {
      const { store } = await preparar();
      expect(store.resumenCierre()).toBeNull();
      await store.recargarResumenCierre();
      expect(store.resumenCierre()).toMatchObject({
        nombre: 'Período del 01/11 al 30/11',
        resultado: 0,
      });
    });

    it('RN-17, RN-31: eliminar y deshacer también recalculan el resumen', async () => {
      const { store, eliminarMovimiento } = await conMovimientos();
      await store.recargarResumenCierre();
      const deshacer = await eliminarMovimiento('gasto');
      expect(store.resumenCierre()?.resultado).toBe(16_000_000);
      await deshacer();
      expect(store.resumenCierre()?.resultado).toBe(15_000_000);
    });

    it('RN-44: al cerrar, el estado pasa a post-cierre y las pantallas de atrás no se vacían', async () => {
      const { store } = await conMovimientos();
      const { panel, historial } = { panel: store.panel(), historial: store.historial() };
      await store.cerrarPeriodo(CIERRE);
      expect(store.estado()).toMatchObject({ tipo: 'post-cierre', resultado: 15_000_000 });
      expect(panel).not.toBeNull();
      expect(store.panel()).toBe(panel);
      expect(store.historial()).toBe(historial);
    });

    it('RN-26: si falta la confirmación, propaga el error, no cierra y se puede deshacer', async () => {
      const { store, eliminarMovimiento, guardado } = await conMovimientos();
      const deshacer = await eliminarMovimiento('gasto');
      await expect(store.cerrarPeriodo({ ...CIERRE, confirmado: false })).rejects.toMatchObject({
        codigo: 'RN-26',
      });
      expect((await store.cargarEstado()).tipo).toBe('abierto');
      await deshacer();
      expect((await guardado()).gasto).toBe(1);
    });

    it('RN-44, RN-45: reiniciar reabre el período, recarga Hoy y devuelve el nombre', async () => {
      const { store, guardado } = await conMovimientos();
      const antes = await guardado();
      await store.cerrarPeriodo(CIERRE);
      expect(await store.reiniciarPeriodo()).toBe('Período del 01/11 al 30/11');
      expect(store.estado()?.tipo).toBe('abierto');
      expect(store.panel()?.nombre).toBe('Período del 01/11 al 30/11');
      expect(await guardado()).toEqual(antes);
      await store.registrarGasto({ monto: 100, categoria: 'Otros' });
      expect(store.panel()?.gastosHoy).toHaveLength(2);
    });

    it('RN-25: después de cerrar, el período nuevo empieza con el arrastre en Hoy', async () => {
      const { store } = await conMovimientos();
      await store.cerrarPeriodo({ ...CIERRE, decision: 'arrastrar' });
      expect(await store.iniciarPeriodo()).toBe('Período del 14/11 al 13/12');
      expect(store.estado()?.tipo).toBe('abierto');
      expect(store.panel()?.dia.disponiblePeriodo).toBe(15_000_000);
    });

    describe('N7: el «Deshacer» de antes de cerrar ya no hace nada', () => {
      it.each(['gasto', 'ingreso', 'fijo'])('%s, con el período cerrado', async (tipo) => {
        const { store, eliminarMovimiento, guardado } = await conMovimientos();
        const deshacer = await eliminarMovimiento(tipo);
        await store.cerrarPeriodo(CIERRE);
        await expect(deshacer()).resolves.toBeUndefined();
        expect(await guardado()).toHaveProperty(tipo, ELIMINADO[tipo]);
      });

      it.each(['gasto', 'ingreso', 'fijo'])('%s, después de reiniciar', async (tipo) => {
        const { store, eliminarMovimiento, guardado } = await conMovimientos();
        const deshacer = await eliminarMovimiento(tipo);
        await store.cerrarPeriodo(CIERRE);
        await store.reiniciarPeriodo();
        await expect(deshacer()).resolves.toBeUndefined();
        expect(await guardado()).toHaveProperty(tipo, ELIMINADO[tipo]);
      });

      it('un gasto no aparece en el período nuevo', async () => {
        const { puertos, store, eliminarMovimiento } = await conMovimientos();
        const deshacer = await eliminarMovimiento('gasto');
        await store.cerrarPeriodo(CIERRE);
        await store.iniciarPeriodo();
        await expect(deshacer()).resolves.toBeUndefined();
        expect((await puertos.periodos.abierto())?.gastos).toEqual([]);
      });
    });

    it('F08: trae el detalle de un período cerrado, o null si no existe', async () => {
      const { store } = await conMovimientos();
      await store.cerrarPeriodo(CIERRE);
      expect(await store.periodoCerrado('periodo-1')).toMatchObject({
        nombre: 'Período del 01/11 al 14/11',
        resultado: 15_000_000,
        decision: 'descartar',
      });
      expect(await store.periodoCerrado('no-existe')).toBeNull();
    });
  });
});
