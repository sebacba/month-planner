import { unCatalogo } from '../../../testing/builders/catalogo.builder';
import { PeriodoBuilder, unPeriodo } from '../../../testing/builders/periodo.builder';
import { puertosEnMemoria } from '../../../testing/puertos-en-memoria';
import { SugerirConceptosQuery } from './sugerir-conceptos.query';

interface Preparacion {
  gastos?: string[];
  ingresos?: string[];
  cerrado?: (p: PeriodoBuilder) => PeriodoBuilder;
  abierto?: (p: PeriodoBuilder) => PeriodoBuilder;
}

/** Catálogos y períodos en memoria: uno cerrado (octubre) y otro abierto (noviembre), si se piden. */
const preparar = async ({ gastos = [], ingresos = [], cerrado, abierto }: Preparacion = {}) => {
  const puertos = puertosEnMemoria('2026-11-14');
  await puertos.catalogos.guardar(unCatalogo('gasto', ...gastos));
  await puertos.catalogos.guardar(unCatalogo('ingreso', ...ingresos));
  if (cerrado !== undefined) {
    const base = unPeriodo().id('octubre').desde('2026-10-01').cerradoEl('2026-10-31');
    await puertos.periodos.guardar(cerrado(base).build());
  }
  if (abierto !== undefined) {
    await puertos.periodos.guardar(
      abierto(unPeriodo().id('noviembre').desde('2026-11-01')).build(),
    );
  }
  return new SugerirConceptosQuery(puertos.periodos, puertos.catalogos);
};

// H3.2 y H3.4 — Decisiones técnicas T2 y T4: una sola query devuelve las sugerencias con sus usos
// (contados sobre los movimientos, sin guardarlos) y, en los gastos, la categoría sugerida.
describe('SugerirConceptosQuery', () => {
  it('RN-35, RN-36, RN-16: en los gastos, sugiere con los usos y la última categoría de cada concepto', async () => {
    const query = await preparar({
      gastos: ['Uber', 'Subte', 'Super'],
      abierto: (p) =>
        p
          .conGasto('2026-11-02', 100, 'Subte', 'Transporte')
          .conGasto('2026-11-03', 100, 'Uber', 'Transporte')
          .conGasto('2026-11-04', 100, 'uber', 'Ocio')
          .conGasto('2026-11-05', 100, 'Super', 'Alimentos'),
    });
    expect(await query.ejecutar('gasto', 'ub')).toEqual({
      sugerencias: [
        { texto: 'Uber', usos: 2, categoria: 'Ocio' },
        { texto: 'Subte', usos: 1, categoria: 'Transporte' },
      ],
      conceptoNuevo: true,
    });
  });

  it('RN-35: en los ingresos, sugiere solo del catálogo de ingresos y sin categoría', async () => {
    const query = await preparar({
      gastos: ['Super'],
      ingresos: ['Sueldo'],
      abierto: (p) =>
        p.conIngreso('2026-11-01', 1_000, 'Sueldo').conGasto('2026-11-02', 1, 'Super'),
    });
    const { sugerencias } = await query.ejecutar('ingreso', 'su');
    expect(sugerencias).toEqual([{ texto: 'Sueldo', usos: 1 }]);
    expect(sugerencias[0]).not.toHaveProperty('categoria');
  });

  it('RN-35: en los gastos no aparecen los conceptos de ingresos', async () => {
    const query = await preparar({ gastos: ['Super'], ingresos: ['Sueldo'] });
    const { sugerencias } = await query.ejecutar('gasto', 'su');
    expect(sugerencias.map((s) => s.texto)).toEqual(['Super']);
  });

  it('RN-36 (decisión 2): los usos se cuentan en todos los períodos, abiertos y cerrados', async () => {
    const query = await preparar({
      ingresos: ['Sueldo'],
      cerrado: (p) => p.conIngreso('2026-10-01', 1_000, 'Sueldo'),
      abierto: (p) => p.conIngreso('2026-11-01', 1_000, 'SUELDO'),
    });
    const { sugerencias } = await query.ejecutar('ingreso', 'sue');
    expect(sugerencias).toEqual([{ texto: 'Sueldo', usos: 2 }]);
  });

  it('RN-16 (decisión 2): la categoría también sale de los períodos cerrados', async () => {
    const query = await preparar({
      gastos: ['Uber'],
      cerrado: (p) => p.conGasto('2026-10-05', 100, 'Uber', 'Transporte'),
      abierto: (p) => p.conGasto('2026-11-05', 100, 'Super', 'Alimentos'),
    });
    const { sugerencias } = await query.ejecutar('gasto', 'uber');
    expect(sugerencias).toEqual([{ texto: 'Uber', usos: 1, categoria: 'Transporte' }]);
  });

  it('RN-16 (decisión 3): gana el gasto más reciente de todos los períodos', async () => {
    const query = await preparar({
      gastos: ['Uber'],
      cerrado: (p) => p.conGasto('2026-10-20', 100, 'Uber', 'Ocio'),
      abierto: (p) => p.conGasto('2026-11-02', 100, 'Uber', 'Transporte'),
    });
    const { sugerencias } = await query.ejecutar('gasto', 'u');
    expect(sugerencias[0]?.categoria).toBe('Transporte');
  });

  it('RN-35, RN-36 (decisión 7): los gastos fijos cuentan como usos en el catálogo de gastos', async () => {
    const query = await preparar({
      gastos: ['Alquiler'],
      cerrado: (p) => p.conFijo((f) => f.concepto('Alquiler').desde('2026-10-01')),
      abierto: (p) => p.conFijo((f) => f.concepto('alquiler')),
    });
    const { sugerencias } = await query.ejecutar('gasto', 'alq');
    // RN-16 para los fijos se decide en la iteración 4: por ahora no aportan categoría.
    expect(sugerencias).toEqual([{ texto: 'Alquiler', usos: 2, categoria: 'Otros' }]);
  });

  it('RN-38, RN-16: un concepto sin usos se sigue sugiriendo, con 0 usos y "Otros"', async () => {
    const query = await preparar({ gastos: ['Ubr'], abierto: (p) => p });
    expect((await query.ejecutar('gasto', 'ub')).sugerencias).toEqual([
      { texto: 'Ubr', usos: 0, categoria: 'Otros' },
    ]);
  });

  it('RN-35: sin ningún período, sugiere igual el catálogo, sin usos', async () => {
    const query = await preparar({ ingresos: ['Sueldo'] });
    expect((await query.ejecutar('ingreso', 's')).sugerencias).toEqual([
      { texto: 'Sueldo', usos: 0 },
    ]);
  });

  it('RN-36: ordena (empiezan primero, usos, alfabético) y devuelve como máximo 5', async () => {
    const query = await preparar({
      gastos: ['Escaba', 'Cama', 'Café', 'Carnicería', 'Cable', 'Cargador'],
      abierto: (p) =>
        p
          .conGasto('2026-11-02', 1, 'Escaba')
          .conGasto('2026-11-02', 1, 'Escaba')
          .conGasto('2026-11-02', 1, 'Cargador'),
    });
    const { sugerencias } = await query.ejecutar('gasto', 'ca');
    expect(sugerencias.map((s) => s.texto)).toEqual([
      'Cargador',
      'Cable',
      'Café',
      'Cama',
      'Carnicería',
    ]);
  });

  it('RN-34, RN-37: si el texto coincide con un concepto, no es nuevo y se sugiere con su escritura', async () => {
    const query = await preparar({ gastos: ['Uber'] });
    expect(await query.ejecutar('gasto', '  ÚBER ')).toEqual({
      sugerencias: [{ texto: 'Uber', usos: 0, categoria: 'Otros' }],
      conceptoNuevo: false,
    });
  });

  it('RN-37: si el texto no coincide con ningún concepto, es nuevo', async () => {
    const query = await preparar({ gastos: ['Uber'] });
    expect(await query.ejecutar('gasto', 'Pizza')).toEqual({
      sugerencias: [],
      conceptoNuevo: true,
    });
  });

  it.each(['', '   '])(
    'RN-35: sin texto ("%s") no hay sugerencias ni concepto nuevo',
    async (texto) => {
      const query = await preparar({ gastos: ['Uber'] });
      expect(await query.ejecutar('gasto', texto)).toEqual({
        sugerencias: [],
        conceptoNuevo: false,
      });
    },
  );

  // H4.3 — D-N2 y D-T2: en P09 (contexto `fijo`), la categoría sugerida es la del fijo más reciente
  // con ese concepto; si no hay, la de RN-16; si tampoco, sin `categoria` (la hoja deja la elegida).
  // La misma query, sin otra consulta.
  describe('contexto fijo (P09, D-N2)', () => {
    it('D-N2: propone la categoría del fijo más reciente con ese concepto, de cualquier período', async () => {
      const query = await preparar({
        gastos: ['Colegio'],
        cerrado: (p) =>
          p.conFijo((f) => f.concepto('Colegio').categoria('Otros').desde('2026-10-01')),
        abierto: (p) => p.conFijo((f) => f.concepto('colegio').categoria('Educación')),
      });
      expect(await query.ejecutar('gasto', 'cole', 'fijo')).toEqual({
        sugerencias: [{ texto: 'Colegio', usos: 2, categoria: 'Educación' }],
        conceptoNuevo: true,
      });
    });

    it('D-N2: el fijo gana aunque haya un gasto variable más reciente con ese concepto', async () => {
      const query = await preparar({
        gastos: ['Gimnasio'],
        cerrado: (p) =>
          p.conFijo((f) => f.concepto('Gimnasio').categoria('Salud').desde('2026-10-01')),
        abierto: (p) => p.conGasto('2026-11-10', 100, 'Gimnasio', 'Ocio'),
      });
      const { sugerencias } = await query.ejecutar('gasto', 'gim', 'fijo');
      expect(sugerencias[0]?.categoria).toBe('Salud');
    });

    it('D-N2, RN-16: sin fijos con ese concepto, propone la del último gasto variable', async () => {
      const query = await preparar({
        gastos: ['Netflix'],
        abierto: (p) => p.conGasto('2026-11-03', 100, 'Netflix', 'Ocio'),
      });
      const { sugerencias } = await query.ejecutar('gasto', 'net', 'fijo');
      expect(sugerencias[0]?.categoria).toBe('Ocio');
    });

    it('D-N2: sin fijos ni gastos con ese concepto, la sugerencia no trae categoría', async () => {
      const query = await preparar({ gastos: ['Internet'], abierto: (p) => p });
      const { sugerencias } = await query.ejecutar('gasto', 'inter', 'fijo');
      expect(sugerencias).toEqual([{ texto: 'Internet', usos: 0 }]);
      expect(sugerencias[0]).not.toHaveProperty('categoria');
    });

    it('D-N2: un historial que dice "Hogar" sí trae la categoría', async () => {
      const query = await preparar({
        gastos: ['Alquiler'],
        abierto: (p) => p.conFijo((f) => f.concepto('Alquiler').categoria('Hogar')),
      });
      const { sugerencias } = await query.ejecutar('gasto', 'alq', 'fijo');
      expect(sugerencias).toEqual([{ texto: 'Alquiler', usos: 1, categoria: 'Hogar' }]);
    });

    it('RN-16: en P05 (contexto variable, el de siempre) los fijos no aportan categoría', async () => {
      const query = await preparar({
        gastos: ['Gimnasio'],
        abierto: (p) => p.conFijo((f) => f.concepto('Gimnasio').categoria('Salud')),
      });
      expect((await query.ejecutar('gasto', 'gim')).sugerencias[0]?.categoria).toBe('Otros');
      expect((await query.ejecutar('gasto', 'gim', 'variable')).sugerencias[0]?.categoria).toBe(
        'Otros',
      );
    });
  });
});
