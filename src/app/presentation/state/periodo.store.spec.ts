import { TestBed } from '@angular/core/testing';
import { unCatalogo } from '../../../testing/builders/catalogo.builder';
import { unPeriodo } from '../../../testing/builders/periodo.builder';
import { puertosEnMemoria } from '../../../testing/puertos-en-memoria';
import { PeriodoStore } from './periodo.store';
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
    expect(store.panel()?.avisos).toEqual(['cargar-ingresos']);
    await store.registrarIngreso({ monto: 17_000_000, concepto: 'Sueldo' });
    expect(store.panel()?.avisos).toEqual([]);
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
      expect(store.panel()?.avisos).toEqual(['cargar-ingresos']);
      await deshacer();
      expect(store.panel()?.avisos).toEqual([]);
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
    expect(store.panel()?.avisos).toEqual(['cargar-ingresos']);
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
});
