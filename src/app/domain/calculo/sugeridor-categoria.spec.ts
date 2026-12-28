import { unFijo } from '../../../testing/builders/fijo.builder';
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

  // H4.3 — D-N2: en P09, la categoría del fijo más reciente con ese concepto; si no hay,
  // la de RN-16 (último gasto variable); si tampoco, `null`: sin historial, P09 deja la categoría elegida.
  describe('sugerirParaFijo (P09, D-N2)', () => {
    const fijo = (concepto: string, categoria: Categoria, alta: string) =>
      unFijo().id(`f-${++siguiente}`).concepto(concepto).categoria(categoria).desde(alta).build();

    it('D-N2: propone la categoría del fijo con ese concepto', () => {
      const fijos = [fijo('Gimnasio', 'Salud', '2026-10-01')];
      expect(SugeridorCategoria.sugerirParaFijo('Gimnasio', fijos, [])).toBe('Salud');
    });

    it('D-N2: gana el fijo con la fecha de alta más reciente', () => {
      const fijos = [
        fijo('Colegio', 'Educación', '2026-11-01'),
        fijo('Colegio', 'Otros', '2026-10-01'),
      ];
      expect(SugeridorCategoria.sugerirParaFijo('Colegio', fijos, [])).toBe('Educación');
    });

    it('D-N2: con la misma fecha de alta, gana el último que se cargó (el último de la lista)', () => {
      const fijos = [
        fijo('Colegio', 'Otros', '2026-11-01'),
        fijo('Colegio', 'Educación', '2026-11-01'),
      ];
      expect(SugeridorCategoria.sugerirParaFijo('Colegio', fijos, [])).toBe('Educación');
    });

    it('D-N2: el fijo gana aunque haya un gasto variable más reciente con ese concepto', () => {
      const fijos = [fijo('Gimnasio', 'Salud', '2026-10-01')];
      const gastos = [gasto('Gimnasio', 'Ocio', '2026-11-10', 1)];
      expect(SugeridorCategoria.sugerirParaFijo('Gimnasio', fijos, gastos)).toBe('Salud');
    });

    it('D-N2, RN-16: sin fijos con ese concepto, propone la del último gasto variable', () => {
      const fijos = [fijo('Alquiler', 'Hogar', '2026-10-01')];
      const gastos = [
        gasto('Netflix', 'Salidas', '2026-11-02', 1),
        gasto('Netflix', 'Ocio', '2026-11-05', 2),
      ];
      expect(SugeridorCategoria.sugerirParaFijo('Netflix', fijos, gastos)).toBe('Ocio');
    });

    it('D-N2: sin fijos ni gastos con ese concepto no hay historial (null)', () => {
      const fijos = [fijo('Alquiler', 'Salud', '2026-10-01')];
      const gastos = [gasto('Uber', 'Transporte', '2026-11-02', 1)];
      expect(SugeridorCategoria.sugerirParaFijo('Internet', fijos, gastos)).toBeNull();
    });

    it('D-N2, RN-34: compara los conceptos por equivalencia', () => {
      const fijos = [fijo('Agua', 'Hogar', '2026-10-01'), fijo('ÁGUA', 'Salud', '2026-11-01')];
      expect(SugeridorCategoria.sugerirParaFijo('  agua ', fijos, [])).toBe('Salud');
    });

    it.each([null, '', '   '])('D-N2: sin concepto (%j) no hay historial (null)', (concepto) => {
      const fijos = [fijo('Alquiler', 'Salud', '2026-10-01')];
      expect(SugeridorCategoria.sugerirParaFijo(concepto, fijos, [])).toBeNull();
    });
  });
});
