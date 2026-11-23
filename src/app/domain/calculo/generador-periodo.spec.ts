import { fecha } from '../../../testing/fechas';
import { GeneradorPeriodo } from './generador-periodo';

describe('GeneradorPeriodo', () => {
  it('RN-42: propone como fin estimado el día anterior al mismo día del mes siguiente', () => {
    expect(GeneradorPeriodo.finEstimadoPorDefecto(fecha('2026-11-01')).iso).toBe('2026-11-30');
    expect(GeneradorPeriodo.finEstimadoPorDefecto(fecha('2027-01-31')).iso).toBe('2027-02-27');
  });

  it('RN-01: el período empieza hoy, abierto y con el fin estimado por defecto', () => {
    const p = GeneradorPeriodo.iniciar('p-1', fecha('2026-11-14'));
    expect(p.id).toBe('p-1');
    expect(p.inicio.iso).toBe('2026-11-14');
    expect(p.finEstimado.iso).toBe('2026-12-13');
    expect(p.estaAbierto()).toBe(true);
    expect(p.nombre()).toBe('Período del 14/11 al 13/12');
  });

  it('RN-25: el primer período arranca sin arrastre', () => {
    expect(GeneradorPeriodo.iniciar('p-1', fecha('2026-11-14')).arrastre.centavos).toBe(0);
  });

  it('RN-07: con la plantilla vacía, el período arranca sin movimientos ni fijos', () => {
    const p = GeneradorPeriodo.iniciar('p-1', fecha('2026-11-14'));
    expect([p.ingresos, p.fijos, p.gastos]).toEqual([[], [], []]);
  });
});
