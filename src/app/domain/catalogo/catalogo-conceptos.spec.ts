import { textosDe, unCatalogo } from '../../../testing/builders/catalogo.builder';
import { CatalogoConceptos } from './catalogo-conceptos';

const textosSugeridos = (catalogo: CatalogoConceptos, texto: string, usos = new Map()) =>
  catalogo.sugerir(texto, usos).map((s) => s.concepto.texto);

// H3.2 — RN-35 a RN-38: un catálogo por tipo, con sugerencias y alta implícita sin duplicados.
// El orden y el límite de las sugerencias son fórmulas (formulas/conceptos.spec.ts, T1).
describe('CatalogoConceptos', () => {
  describe('alta implícita (RN-37)', () => {
    it('RN-37: agrega un concepto nuevo con el texto sin los espacios sobrantes', () => {
      const catalogo = CatalogoConceptos.vacio('gasto');
      const concepto = catalogo.registrar('  Pizza   napolitana ');
      expect(concepto.texto).toBe('Pizza napolitana');
      expect(textosDe(catalogo)).toEqual(['Pizza napolitana']);
    });

    it('RN-37: conserva la escritura tal como se escribió', () => {
      const catalogo = CatalogoConceptos.vacio('gasto');
      expect(catalogo.registrar('ÚBER').texto).toBe('ÚBER');
    });

    it.each([' uber ', 'UBER', 'Úber'])(
      'RN-34, RN-37: "%s" coincide con "Uber": no lo duplica y devuelve el existente',
      (texto) => {
        const catalogo = unCatalogo('gasto', 'Uber');
        const concepto = catalogo.registrar(texto);
        expect(concepto.texto).toBe('Uber');
        expect(textosDe(catalogo)).toEqual(['Uber']);
      },
    );

    it('RN-38: una variante con otra escritura ("Ubr") es un concepto nuevo', () => {
      const catalogo = unCatalogo('gasto', 'Uber');
      catalogo.registrar('Ubr');
      expect(textosDe(catalogo)).toEqual(['Uber', 'Ubr']);
    });

    it('RN-39: no agrega un concepto vacío ni uno de más de 40 caracteres', () => {
      const catalogo = CatalogoConceptos.vacio('ingreso');
      expect(() => catalogo.registrar('   ')).toThrowRegla('RN-39');
      expect(() => catalogo.registrar('a'.repeat(41))).toThrowRegla('RN-39');
      expect(catalogo.conceptos).toEqual([]);
    });
  });

  describe('buscar (RN-34)', () => {
    it('RN-34: encuentra el concepto equivalente, con su escritura original', () => {
      const catalogo = unCatalogo('gasto', 'Uber', 'Super');
      expect(catalogo.buscar('  ÚBER ')?.texto).toBe('Uber');
    });

    it('RN-34: sin un equivalente devuelve null', () => {
      const catalogo = unCatalogo('gasto', 'Uber');
      expect(catalogo.buscar('Ubr')).toBeNull();
      expect(catalogo.buscar('Ub')).toBeNull();
    });

    it('sin texto devuelve null', () => {
      expect(unCatalogo('gasto', 'Uber').buscar('  ')).toBeNull();
    });
  });

  describe('sugerencias (RN-35, RN-36, RN-38)', () => {
    it('RN-35: sugiere los conceptos que contienen el texto, desde el primer carácter', () => {
      const catalogo = unCatalogo('gasto', 'Subte', 'Uber', 'Taxi');
      expect(textosSugeridos(catalogo, 'U')).toEqual(['Uber', 'Subte']);
    });

    it('RN-34, RN-35: el texto buscado se normaliza (mayúsculas, tildes y espacios)', () => {
      const catalogo = unCatalogo('gasto', 'Café', 'Uber');
      expect(textosSugeridos(catalogo, '  CAFÉ ')).toEqual(['Café']);
    });

    it('RN-35: sin texto no hay sugerencias', () => {
      expect(textosSugeridos(unCatalogo('gasto', 'Uber'), '   ')).toEqual([]);
    });

    it('RN-36: cada sugerencia lleva sus usos, contados por su forma normalizada', () => {
      const catalogo = unCatalogo('gasto', 'Uber', 'Subte');
      const usos = new Map([
        ['uber', 2],
        ['subte', 9],
      ]);
      expect(catalogo.sugerir('ub', usos).map((s) => [s.concepto.texto, s.usos])).toEqual([
        ['Uber', 2],
        ['Subte', 9],
      ]);
    });

    it('RN-36: ordena y limita con las fórmulas (empiezan primero, usos, alfabético; máximo 5)', () => {
      const catalogo = unCatalogo(
        'gasto',
        'Escaba',
        'Cama',
        'Café',
        'Carnicería',
        'Cable',
        'Cargador',
      );
      const usos = new Map([
        ['escaba', 99],
        ['cargador', 4],
      ]);
      expect(textosSugeridos(catalogo, 'ca', usos)).toEqual([
        'Cargador',
        'Cable',
        'Café',
        'Cama',
        'Carnicería',
      ]);
    });

    it('RN-38: un concepto sin usos se sigue sugiriendo, con 0 usos', () => {
      const catalogo = unCatalogo('gasto', 'Ubr');
      expect(catalogo.sugerir('ub', new Map()).map((s) => [s.concepto.texto, s.usos])).toEqual([
        ['Ubr', 0],
      ]);
    });

    it('RN-37: un concepto recién registrado ya se sugiere', () => {
      const catalogo = CatalogoConceptos.vacio('gasto');
      catalogo.registrar('Pizza');
      expect(textosSugeridos(catalogo, 'piz')).toEqual(['Pizza']);
    });
  });

  describe('un catálogo por tipo (RN-35) y sin cambios ni bajas (RN-38)', () => {
    it('RN-35: cada catálogo es de un tipo, y lo que se agrega a uno no aparece en el otro', () => {
      const ingresos = CatalogoConceptos.vacio('ingreso');
      const gastos = CatalogoConceptos.vacio('gasto');
      ingresos.registrar('Sueldo');
      expect(ingresos.tipo).toBe('ingreso');
      expect(gastos.tipo).toBe('gasto');
      expect(textosDe(ingresos)).toEqual(['Sueldo']);
      expect(textosDe(gastos)).toEqual([]);
    });

    it('RN-38: la lista de conceptos que expone no se puede modificar desde afuera', () => {
      const catalogo = unCatalogo('gasto', 'Uber');
      expect(Object.isFrozen(catalogo.conceptos)).toBe(true);
    });
  });
});
