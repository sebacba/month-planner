import { ConceptoConUsos, FormulasConceptos, MAXIMO_SUGERENCIAS } from './conceptos';

/** Concepto del catálogo con su forma normalizada ya calculada (RN-34). */
const c = (texto: string, normalizado: string, usos = 0): ConceptoConUsos => ({
  texto,
  normalizado,
  usos,
});

const textos = (lista: readonly ConceptoConUsos[]) => lista.map((s) => s.texto);

// H3.2 — Decisión técnica T1: el conteo de usos y el orden y el límite de RN-36 son fórmulas.
// Reciben valores primitivos: el texto buscado llega ya normalizado.
describe('FormulasConceptos', () => {
  describe('sugerencias (RN-35, RN-36)', () => {
    it('RN-36: muestra como máximo 5 sugerencias', () => {
      expect(MAXIMO_SUGERENCIAS).toBe(5);
    });

    it('RN-35: sugiere los conceptos que contienen el texto, en cualquier posición', () => {
      const catalogo = [
        c('Uber', 'uber'),
        c('Subte', 'subte'),
        c('Club', 'club'),
        c('Taxi', 'taxi'),
      ];
      expect(textos(FormulasConceptos.sugerencias(catalogo, 'ub'))).toEqual([
        'Uber',
        'Club',
        'Subte',
      ]);
    });

    it('RN-35: sugiere desde el primer carácter escrito', () => {
      const catalogo = [c('Uber', 'uber'), c('Taxi', 'taxi')];
      expect(textos(FormulasConceptos.sugerencias(catalogo, 'u'))).toEqual(['Uber']);
    });

    it('RN-35: sin texto no hay sugerencias', () => {
      expect(FormulasConceptos.sugerencias([c('Uber', 'uber', 3)], '')).toEqual([]);
    });

    it('RN-35: sin coincidencias no hay sugerencias', () => {
      expect(FormulasConceptos.sugerencias([c('Uber', 'uber', 3)], 'pizza')).toEqual([]);
    });

    it('RN-35: compara con la forma normalizada, no con la escritura', () => {
      const catalogo = [c('ÚBER', 'uber'), c('Café', 'cafe')];
      expect(textos(FormulasConceptos.sugerencias(catalogo, 'ube'))).toEqual(['ÚBER']);
      expect(textos(FormulasConceptos.sugerencias(catalogo, 'cafe'))).toEqual(['Café']);
    });

    it('RN-36: primero los que empiezan con el texto, aunque tengan menos usos', () => {
      const catalogo = [c('Subte', 'subte', 10), c('Uber', 'uber', 1)];
      expect(textos(FormulasConceptos.sugerencias(catalogo, 'ub'))).toEqual(['Uber', 'Subte']);
    });

    it('RN-36: dentro de cada grupo, de mayor a menor cantidad de usos', () => {
      const catalogo = [
        c('Ubicación', 'ubicacion', 1),
        c('Uber', 'uber', 5),
        c('Club', 'club', 2),
        c('Subte', 'subte', 7),
      ];
      expect(textos(FormulasConceptos.sugerencias(catalogo, 'ub'))).toEqual([
        'Uber',
        'Ubicación',
        'Subte',
        'Club',
      ]);
    });

    it('RN-36: si empatan en usos, por orden alfabético (de la forma normalizada)', () => {
      const catalogo = [
        c('Ubicación', 'ubicacion', 3),
        c('uber', 'uber', 3),
        c('Subte', 'subte', 2),
        c('Club', 'club', 2),
      ];
      expect(textos(FormulasConceptos.sugerencias(catalogo, 'ub'))).toEqual([
        'uber',
        'Ubicación',
        'Club',
        'Subte',
      ]);
    });

    it('RN-36: se queda con las 5 primeras, después de ordenar', () => {
      const catalogo = [
        c('Café', 'cafe', 1),
        c('Carnicería', 'carniceria', 2),
        c('Cama', 'cama', 3),
        c('Cargador', 'cargador', 4),
        c('Cafetería', 'cafeteria', 5),
        c('Cable', 'cable', 6),
        c('Barca', 'barca', 50),
      ];
      expect(textos(FormulasConceptos.sugerencias(catalogo, 'ca'))).toEqual([
        'Cable',
        'Cafetería',
        'Cargador',
        'Cama',
        'Carnicería',
      ]);
    });

    it('RN-38: un concepto sin usos se sigue sugiriendo, con 0 usos', () => {
      const [sugerencia] = FormulasConceptos.sugerencias([c('Ubr', 'ubr', 0)], 'ub');
      expect(sugerencia).toEqual(c('Ubr', 'ubr', 0));
    });

    it('no modifica la lista recibida', () => {
      const catalogo = Object.freeze([c('Subte', 'subte', 1), c('Uber', 'uber', 1)]);
      FormulasConceptos.sugerencias(catalogo, 'ub');
      expect(textos(catalogo)).toEqual(['Subte', 'Uber']);
    });
  });

  describe('contarUsos (RN-36)', () => {
    it('cuenta cuántas veces aparece cada concepto normalizado', () => {
      const usos = FormulasConceptos.contarUsos(['uber', 'super', 'uber', 'uber']);
      expect(usos.get('uber')).toBe(3);
      expect(usos.get('super')).toBe(1);
      expect(usos.size).toBe(2);
    });

    it('un concepto que no aparece no tiene usos', () => {
      expect(FormulasConceptos.contarUsos(['uber']).get('pizza')).toBeUndefined();
    });

    it('sin movimientos, no hay usos', () => {
      expect(FormulasConceptos.contarUsos([]).size).toBe(0);
    });
  });
});
