import { Categoria } from '../../app/domain/catalogo/categoria';
import { Concepto } from '../../app/domain/catalogo/concepto';
import { ItemPlantilla } from '../../app/domain/plantilla/item-plantilla';
import { PlantillaFijos } from '../../app/domain/plantilla/plantilla-fijos';
import { pesos } from '../fechas';

/** Elemento de la plantilla con montos en pesos: `unItem('Luz', 10_000, 'Hogar', 'item-luz')`. */
export const unItem = (
  concepto: string,
  estimado: number,
  categoria: Categoria = 'Hogar',
  id = `item-${concepto}`,
): ItemPlantilla =>
  ItemPlantilla.crear({
    id,
    concepto: Concepto.crear(concepto),
    categoria,
    estimado: pesos(estimado),
  });

/**
 * Builder de la plantilla de fijos (arquitectura §9.4):
 * `unaPlantilla().con('Alquiler', 140_000).con('Luz', 10_000, 'Hogar').build()`.
 * Montos en pesos; los ids son predecibles (`item-1`, `item-2`…).
 */
export class PlantillaBuilder {
  private readonly items: ItemPlantilla[] = [];

  con(concepto: string, estimado: number, categoria: Categoria = 'Hogar'): this {
    this.items.push(unItem(concepto, estimado, categoria, `item-${this.items.length + 1}`));
    return this;
  }

  build(): PlantillaFijos {
    return PlantillaFijos.reconstituir(this.items);
  }
}

export const unaPlantilla = (): PlantillaBuilder => new PlantillaBuilder();

/** Foto comparable de la plantilla: `[id, concepto, categoría, estimado en centavos]` en orden. */
export const itemsDe = (plantilla: PlantillaFijos): [string, string, Categoria, number][] =>
  plantilla.items.map((i) => [i.id, i.concepto.texto, i.categoria, i.estimado.centavos]);
