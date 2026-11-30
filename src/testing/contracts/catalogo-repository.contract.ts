import { CatalogoRepository } from '../../app/application/ports/catalogo.repository';
import { CatalogoConceptos } from '../../app/domain/catalogo/catalogo-conceptos';
import { textosDe, unCatalogo } from '../builders/catalogo.builder';

/** Textos ordenados, para comparar sin depender del orden en que la base devuelve las filas. */
const ordenados = (catalogo: CatalogoConceptos) =>
  textosDe(catalogo).sort((a, b) => a.localeCompare(b, 'es'));

/**
 * Suite de contrato del puerto `CatalogoRepository` (arquitectura §9.3 y §9.4, H3.2).
 * La clave de cada concepto es `(tipo, normalizado)` (arquitectura §7.1): no hay duplicados equivalentes
 * en un catálogo, y un mismo concepto puede estar en los dos. Corre contra memoria y Dexie (y SQLite en la iteración 7).
 */
export const describeContratoCatalogoRepository = (
  nombre: string,
  crear: () => Promise<CatalogoRepository>,
): void => {
  describe(`Contrato de CatalogoRepository — ${nombre}`, () => {
    let repo: CatalogoRepository;

    beforeEach(async () => {
      repo = await crear();
    });

    it.each(['ingreso', 'gasto'] as const)(
      'sin conceptos, obtener("%s") devuelve un catálogo vacío de ese tipo',
      async (tipo) => {
        const catalogo = await repo.obtener(tipo);
        expect(catalogo.tipo).toBe(tipo);
        expect(catalogo.conceptos).toEqual([]);
      },
    );

    it('guarda y recupera los conceptos con su escritura original', async () => {
      await repo.guardar(unCatalogo('gasto', 'Uber', 'Verdulería', 'ÑOQUIS del 29'));
      const recuperado = await repo.obtener('gasto');
      expect(recuperado.tipo).toBe('gasto');
      expect(ordenados(recuperado)).toEqual(['ÑOQUIS del 29', 'Uber', 'Verdulería']);
    });

    it('lo recuperado conserva la forma normalizada para comparar (RN-34)', async () => {
      await repo.guardar(unCatalogo('gasto', 'Uber'));
      const recuperado = await repo.obtener('gasto');
      expect(recuperado.buscar(' ÚBER ')?.texto).toBe('Uber');
    });

    it('RN-35: los catálogos de ingresos y de gastos están separados', async () => {
      await repo.guardar(unCatalogo('gasto', 'Uber'));
      await repo.guardar(unCatalogo('ingreso', 'Sueldo'));
      expect(ordenados(await repo.obtener('gasto'))).toEqual(['Uber']);
      expect(ordenados(await repo.obtener('ingreso'))).toEqual(['Sueldo']);
    });

    it('clave (tipo, normalizado): un mismo concepto puede estar en los dos catálogos', async () => {
      await repo.guardar(unCatalogo('gasto', 'Efectivo'));
      await repo.guardar(unCatalogo('ingreso', 'EFECTIVO'));
      expect(ordenados(await repo.obtener('gasto'))).toEqual(['Efectivo']);
      expect(ordenados(await repo.obtener('ingreso'))).toEqual(['EFECTIVO']);
    });

    it('RN-37: guardar de nuevo agrega los conceptos nuevos', async () => {
      await repo.guardar(unCatalogo('gasto', 'Uber'));
      const catalogo = await repo.obtener('gasto');
      catalogo.registrar('Pizza');
      await repo.guardar(catalogo);
      expect(ordenados(await repo.obtener('gasto'))).toEqual(['Pizza', 'Uber']);
    });

    it('RN-37: clave (tipo, normalizado): no guarda duplicados equivalentes y conserva la primera escritura', async () => {
      await repo.guardar(unCatalogo('gasto', 'Uber'));
      await repo.guardar(unCatalogo('gasto', ' ÚBER ', 'Super'));
      expect(ordenados(await repo.obtener('gasto'))).toEqual(['Super', 'Uber']);
    });

    it('RN-38: guardar nunca borra conceptos ya guardados', async () => {
      await repo.guardar(unCatalogo('gasto', 'Uber', 'Ubr'));
      await repo.guardar(unCatalogo('gasto', 'Super'));
      expect(ordenados(await repo.obtener('gasto'))).toEqual(['Super', 'Uber', 'Ubr']);
    });

    it('lo recuperado es una copia: registrar sin guardar no modifica lo guardado', async () => {
      await repo.guardar(unCatalogo('gasto', 'Uber'));
      const copia = await repo.obtener('gasto');
      copia.registrar('Sin guardar');
      expect(ordenados(await repo.obtener('gasto'))).toEqual(['Uber']);
    });
  });
};
