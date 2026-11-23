import { TestBed } from '@angular/core/testing';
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
});
