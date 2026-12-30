import {
  PeriodoBuilder,
  unPeriodo,
  unPeriodoComoElDeLaVision,
} from '../../../testing/builders/periodo.builder';
import { puertosEnMemoria } from '../../../testing/puertos-en-memoria';
import { DiaHistorialDto } from '../dto/historial.dto';
import { HistorialQuery } from './historial.query';

const consultar = async (hoy: string, periodo: PeriodoBuilder) => {
  const { periodos, reloj } = puertosEnMemoria(hoy);
  await periodos.guardar(periodo.build());
  return new HistorialQuery(periodos, reloj).ejecutar();
};

const comprobarDia = (
  dia: DiaHistorialDto | undefined,
  esperado: { presupuesto: number; gasto: number; saldo: number; semaforo: string },
) => {
  expect(dia?.presupuesto).toBeCloseToPesos(esperado.presupuesto);
  expect(dia?.gasto).toBeCloseToPesos(esperado.gasto);
  expect(dia?.saldo).toBeCloseToPesos(esperado.saldo);
  expect(dia?.semaforo).toBe(esperado.semaforo);
};

// H5.3 — Historial del período abierto (P10, F08).
describe('HistorialQuery', () => {
  it('RN-43: sin un período abierto no hay historial', async () => {
    const { periodos, reloj } = puertosEnMemoria();
    expect(await new HistorialQuery(periodos, reloj).ejecutar()).toBeNull();
  });

  it('RN-45: trae el nombre del período, el día y el fin estimado del encabezado', async () => {
    const historial = await consultar('2026-11-03', unPeriodoComoElDeLaVision());
    expect(historial?.nombre).toBe('Período del 01/11 al 30/11');
    expect(historial?.diaDelPeriodo).toBe(3);
    expect(historial?.hoy.iso).toBe('2026-11-03');
    expect(historial?.finEstimado.iso).toBe('2026-11-30');
  });

  it('RN-19: una fila por día, de hoy al inicio, con los valores del ejemplo de la visión', async () => {
    const historial = await consultar('2026-11-03', unPeriodoComoElDeLaVision());
    const dias = historial?.dias ?? [];
    expect(dias.map((d) => d.fecha.iso)).toEqual(['2026-11-03', '2026-11-02', '2026-11-01']);
    comprobarDia(dias[0], { presupuesto: 5_035.71, gasto: 0, saldo: 5_035.71, semaforo: 'ok' });
    comprobarDia(dias[1], {
      presupuesto: 5_034.48,
      gasto: 7_000,
      saldo: -1_965.52,
      semaforo: 'bad',
    });
    comprobarDia(dias[2], { presupuesto: 5_000, gasto: 4_000, saldo: 1_000, semaforo: 'ok' });
  });

  it('F08: incluye los días sin gastos', async () => {
    const historial = await consultar(
      '2026-11-03',
      unPeriodo()
        .conIngreso('2026-11-01', 300_000)
        .conGasto('2026-11-01', 10_000)
        .conGasto('2026-11-03', 5_000),
    );
    const dias = historial?.dias ?? [];
    expect(dias.map((d) => [d.fecha.iso, d.gasto])).toEqual([
      ['2026-11-03', 500_000],
      ['2026-11-02', 0],
      ['2026-11-01', 1_000_000],
    ]);
    // (300.000 − 10.000) ÷ 29 días.
    comprobarDia(dias[1], { presupuesto: 10_000, gasto: 0, saldo: 10_000, semaforo: 'ok' });
  });

  it('RN-21: cuenta los días en ritmo, al límite y excedidos', async () => {
    const historial = await consultar('2026-11-03', unPeriodoComoElDeLaVision());
    expect(historial?.conteo).toEqual({ ok: 2, warn: 0, bad: 1 });
  });

  it('RN-17: corregir un gasto viejo cambia ese día y los siguientes, no los anteriores', async () => {
    const historial = await consultar('2026-11-03', unPeriodoComoElDeLaVision(5_000));
    const dias = historial?.dias ?? [];
    comprobarDia(dias[0], { presupuesto: 5_107.14, gasto: 0, saldo: 5_107.14, semaforo: 'ok' });
    comprobarDia(dias[1], { presupuesto: 5_034.48, gasto: 5_000, saldo: 34.48, semaforo: 'warn' });
    comprobarDia(dias[2], { presupuesto: 5_000, gasto: 4_000, saldo: 1_000, semaforo: 'ok' });
    expect(historial?.conteo).toEqual({ ok: 2, warn: 1, bad: 0 });
  });

  it('F08: el primer día del período hay una sola fila', async () => {
    const historial = await consultar('2026-11-01', unPeriodoComoElDeLaVision());
    expect(historial?.dias.map((d) => d.fecha.iso)).toEqual(['2026-11-01']);
  });

  it('RN-21 (N6, N9): sin ingresos también hay filas, con presupuesto cero y al límite', async () => {
    const historial = await consultar('2026-11-02', unPeriodo());
    const dias = historial?.dias ?? [];
    expect(dias).toHaveLength(2);
    for (const dia of dias) {
      comprobarDia(dia, { presupuesto: 0, gasto: 0, saldo: 0, semaforo: 'warn' });
    }
    expect(historial?.conteo).toEqual({ ok: 0, warn: 2, bad: 0 });
  });

  describe('períodos cerrados (H6.3)', () => {
    it('sin cerrados, la lista está vacía', async () => {
      expect((await consultar('2026-11-03', unPeriodo()))?.cerrados).toEqual([]);
    });

    it('RN-45, N9: del último que se cerró al primero, con su resultado y su decisión', async () => {
      const { periodos, reloj } = puertosEnMemoria('2026-11-14');
      const cerrado = (id: string, inicio: string) => unPeriodo().id(id).desde(inicio);
      // Dos se cerraron el mismo día, y se guardan en otro orden que el del cierre.
      for (const p of [
        cerrado('b', '2026-11-05').cerradoEl('2026-11-10', { resultado: -20, orden: 2 }),
        cerrado('c', '2026-11-10').cerradoEl('2026-11-10', { resultado: 0, orden: 3 }),
        cerrado('a', '2026-10-01').cerradoEl('2026-11-05', {
          resultado: 141_000,
          decision: 'arrastrar',
          orden: 1,
        }),
        unPeriodo().id('actual').desde('2026-11-10'),
      ]) {
        await periodos.guardar(p.build());
      }
      const historial = await new HistorialQuery(periodos, reloj).ejecutar();
      expect(historial?.cerrados).toEqual([
        {
          id: 'c',
          nombre: 'Período del 10/11 al 10/11',
          resultado: 0,
          tono: 'ok',
          decision: 'descartar',
        },
        {
          id: 'b',
          nombre: 'Período del 05/11 al 10/11',
          resultado: -2_000,
          tono: 'bad',
          decision: 'descartar',
        },
        {
          id: 'a',
          nombre: 'Período del 01/10 al 05/11',
          resultado: 14_100_000,
          tono: 'ok',
          decision: 'arrastrar',
        },
      ]);
    });
  });
});
