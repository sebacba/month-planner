import { GastoFijo } from '../periodo/gasto-fijo';
import { FechaLocal } from '../shared/fecha-local';
import { ItemPlantilla } from './item-plantilla';

/**
 * Plantilla de gastos fijos (F02, arquitectura §6.2): los fijos que se copian a cada período nuevo (RN-07).
 * Sin duplicados equivalentes (RN-34, D-N3). En el MVP no se editan ni se quitan elementos (D-N4).
 */
export class PlantillaFijos {
  private constructor(private readonly _items: ItemPlantilla[]) {}

  static vacia(): PlantillaFijos {
    return new PlantillaFijos([]);
  }

  /** Arma la plantilla desde datos ya guardados (repositorios y tests), en su orden. */
  static reconstituir(items: readonly ItemPlantilla[]): PlantillaFijos {
    return new PlantillaFijos([...items]);
  }

  /** Los elementos, en el orden en que se agregaron. */
  get items(): readonly ItemPlantilla[] {
    return Object.freeze([...this._items]);
  }

  /**
   * D-N3: agrega el elemento al final o, si ya hay uno con un concepto equivalente (RN-34),
   * le cambia el estimado y la categoría y conserva su id, su lugar y su escritura.
   */
  agregar(item: ItemPlantilla): void {
    const posicion = this._items.findIndex((i) => i.concepto.equivaleA(item.concepto));
    const existente = this._items[posicion];
    if (existente === undefined) {
      this._items.push(item);
      return;
    }
    this._items[posicion] = ItemPlantilla.crear({
      id: existente.id,
      concepto: existente.concepto,
      categoria: item.categoria,
      estimado: item.estimado,
    });
  }

  /**
   * RN-07: cada elemento genera un gasto fijo pendiente con su concepto, su categoría y su estimado,
   * y con fecha de alta igual al inicio del período. Los ids salen de `nuevoId` (D-T6).
   */
  generarFijos(inicio: FechaLocal, nuevoId: () => string): GastoFijo[] {
    return this._items.map(({ concepto, categoria, estimado }) =>
      GastoFijo.crear({ id: nuevoId(), concepto, categoria, estimado, fechaAlta: inicio }),
    );
  }
}
