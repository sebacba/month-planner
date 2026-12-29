import { Categoria } from '../catalogo/categoria';
import { Concepto } from '../catalogo/concepto';
import { GastoFijo } from '../periodo/gasto-fijo';
import { Monto } from '../shared/monto';

export interface DatosItemPlantilla {
  id: string;
  /** RN-39: entre 1 y 40 caracteres. */
  concepto: Concepto;
  /** RN-33: exactamente una categoría. */
  categoria: Categoria;
  /** RN-11: ≥ 0. */
  estimado: Monto;
}

/**
 * Elemento de la plantilla de fijos (F02): concepto, categoría y monto estimado.
 * Al iniciar un período genera un gasto fijo pendiente (RN-07).
 */
export class ItemPlantilla {
  private constructor(
    readonly id: string,
    readonly concepto: Concepto,
    readonly categoria: Categoria,
    readonly estimado: Monto,
  ) {}

  /** RN-11: rechaza un estimado negativo. */
  static crear(datos: DatosItemPlantilla): ItemPlantilla {
    GastoFijo.verificarEstimado(datos.estimado);
    return new ItemPlantilla(datos.id, datos.concepto, datos.categoria, datos.estimado);
  }
}
