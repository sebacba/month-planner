import { fecha, pesos } from '../../../testing/fechas';
import { Categoria } from '../catalogo/categoria';
import { Concepto } from '../catalogo/concepto';
import { GastoVariable } from '../periodo/gasto-variable';
import { SugeridorCategoria } from './sugeridor-categoria';

let siguiente = 0;

/** Gasto con lo que importa para RN-16: concepto, categoría, fecha y momento de carga. */
const gasto = (
  concepto: string | null,
  categoria: Categoria,
  iso: string,
  creadoEn: number,
): GastoVariable =>
  GastoVariable.crear({
    id: `g-${++siguiente}`,
    fecha: fecha(iso),
    concepto: concepto === null ? null : Concepto.crear(concepto),
    categoria,
    monto: pesos(100),
    creadoEn,
  });

// H3.4 — RN-16: la categoría se precompleta con la última usada con el concepto.
// Decisión 3 del usuario: la "última" es la del gasto con la fecha más reciente; si empatan, el de `creadoEn` más reciente.
describe('SugeridorCategoria', () => {
  it('RN-16: propone la categoría del último gasto con ese concepto', () => {
    const gastos = [gasto('Uber', 'Transporte', '2026-11-03', 1)];
    expect(SugeridorCategoria.sugerir('Uber', gastos)).toBe('Transporte');
  });

  it('RN-16: gana el gasto con la fecha más reciente, aunque se haya cargado antes', () => {
    const gastos = [
      gasto('Uber', 'Ocio', '2026-11-10', 1),
      gasto('Uber', 'Transporte', '2026-11-03', 2),
    ];
    expect(SugeridorCategoria.sugerir('Uber', gastos)).toBe('Ocio');
  });

  it('RN-16: gana la fecha más reciente sin importar el orden de la lista', () => {
    const gastos = [
      gasto('Uber', 'Transporte', '2026-11-03', 5),
      gasto('Uber', 'Salidas', '2026-11-12', 1),
      gasto('Uber', 'Ocio', '2026-11-07', 3),
    ];
    expect(SugeridorCategoria.sugerir('Uber', gastos)).toBe('Salidas');
  });

  it('RN-16: con la misma fecha, desempata el cargado último (creadoEn)', () => {
    const gastos = [
      gasto('Uber', 'Ocio', '2026-11-05', 20),
      gasto('Uber', 'Transporte', '2026-11-05', 10),
    ];
    expect(SugeridorCategoria.sugerir('Uber', gastos)).toBe('Ocio');
  });

  it('RN-16, RN-34: compara los conceptos por equivalencia', () => {
    const gastos = [gasto('UBER', 'Transporte', '2026-11-05', 1)];
    expect(SugeridorCategoria.sugerir('  úber ', gastos)).toBe('Transporte');
  });

  it('RN-16: solo mira los gastos con ese concepto', () => {
    const gastos = [
      gasto('Uber', 'Transporte', '2026-11-03', 1),
      gasto('Super', 'Alimentos', '2026-11-09', 2),
      gasto(null, 'Salud', '2026-11-10', 3),
      gasto('Ubr', 'Ocio', '2026-11-11', 4),
    ];
    expect(SugeridorCategoria.sugerir('Uber', gastos)).toBe('Transporte');
  });

  it('RN-16: con un concepto nuevo propone "Otros"', () => {
    const gastos = [gasto('Uber', 'Transporte', '2026-11-03', 1)];
    expect(SugeridorCategoria.sugerir('Pizza', gastos)).toBe('Otros');
  });

  it.each([null, '', '   '])('RN-16: sin concepto (%j) propone "Otros"', (concepto) => {
    const gastos = [gasto(null, 'Transporte', '2026-11-03', 1)];
    expect(SugeridorCategoria.sugerir(concepto, gastos)).toBe('Otros');
  });

  it('RN-16: sin gastos propone "Otros"', () => {
    expect(SugeridorCategoria.sugerir('Uber', [])).toBe('Otros');
  });
});
