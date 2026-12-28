import { PlantillaRepository } from '../../app/application/ports/plantilla.repository';
import { PlantillaFijos } from '../../app/domain/plantilla/plantilla-fijos';
import { itemsDe, unaPlantilla, unItem } from '../builders/plantilla.builder';

/**
 * Suite de contrato del puerto `PlantillaRepository` (arquitectura §9.3 y §9.4, H4.1).
 * Hay una sola plantilla; guardar la reemplaza completa y se recupera en el mismo orden.
 * Corre contra memoria y Dexie (y SQLite en la iteración 7).
 */
export const describeContratoPlantillaRepository = (
  nombre: string,
  crear: () => Promise<PlantillaRepository>,
): void => {
  describe(`Contrato de PlantillaRepository — ${nombre}`, () => {
    let repo: PlantillaRepository;

    beforeEach(async () => {
      repo = await crear();
    });

    it('sin plantilla guardada, obtener devuelve una plantilla vacía', async () => {
      expect((await repo.obtener()).items).toEqual([]);
    });

    it('F02, RN-33: guarda y recupera concepto, categoría y estimado de cada elemento, en su orden', async () => {
      await repo.guardar(
        unaPlantilla()
          .con('Alquiler', 140_000, 'Hogar')
          .con('Colegio', 80_000.5, 'Educación')
          .con('Gimnasio', 0, 'Salud')
          .build(),
      );
      expect(itemsDe(await repo.obtener())).toEqual([
        ['item-1', 'Alquiler', 'Hogar', 14_000_000],
        ['item-2', 'Colegio', 'Educación', 8_000_050],
        ['item-3', 'Gimnasio', 'Salud', 0],
      ]);
    });

    it('el orden es el de la plantilla, no el de los ids', async () => {
      await repo.guardar(
        PlantillaFijos.reconstituir([
          unItem('Zapatería', 1, 'Hogar', 'z'),
          unItem('Agua', 1, 'Hogar', 'a'),
          unItem('Luz', 1, 'Hogar', 'm'),
        ]),
      );
      expect((await repo.obtener()).items.map((i) => i.concepto.texto)).toEqual([
        'Zapatería',
        'Agua',
        'Luz',
      ]);
    });

    it('RN-34: lo recuperado conserva la forma normalizada del concepto', async () => {
      await repo.guardar(unaPlantilla().con('Agua Ñandú', 1).build());
      const [item] = (await repo.obtener()).items;
      expect(item?.concepto.normalizado).toBe('agua ñandu');
    });

    it('D-N3: guardar reemplaza la plantilla completa, con los cambios de sus elementos', async () => {
      await repo.guardar(unaPlantilla().con('Alquiler', 140_000).con('Luz', 10_000).build());
      const plantilla = await repo.obtener();
      plantilla.agregar(unItem('LUZ', 12_000, 'Salud', 'otro-id'));
      plantilla.agregar(unItem('Internet', 9_000, 'Hogar', 'item-3'));
      await repo.guardar(plantilla);
      expect(itemsDe(await repo.obtener())).toEqual([
        ['item-1', 'Alquiler', 'Hogar', 14_000_000],
        ['item-2', 'Luz', 'Salud', 1_200_000],
        ['item-3', 'Internet', 'Hogar', 900_000],
      ]);
    });

    it('guardar una plantilla con menos elementos deja solo esos', async () => {
      await repo.guardar(unaPlantilla().con('Alquiler', 1).con('Luz', 2).build());
      await repo.guardar(unaPlantilla().con('Gas', 3).build());
      expect(itemsDe(await repo.obtener())).toEqual([['item-1', 'Gas', 'Hogar', 300]]);
    });

    it('lo recuperado es una copia: agregar sin guardar no modifica lo guardado', async () => {
      await repo.guardar(unaPlantilla().con('Alquiler', 1).build());
      const copia = await repo.obtener();
      copia.agregar(unItem('Sin guardar', 1));
      expect((await repo.obtener()).items).toHaveLength(1);
    });
  });
};
