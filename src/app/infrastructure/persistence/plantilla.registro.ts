import { aCategoria } from '../../domain/catalogo/categoria';
import { Concepto } from '../../domain/catalogo/concepto';
import { ItemPlantilla } from '../../domain/plantilla/item-plantilla';
import { PlantillaFijos } from '../../domain/plantilla/plantilla-fijos';
import { Monto } from '../../domain/shared/monto';
import { porOrden } from './orden';

/**
 * Registro plano de un elemento de la plantilla de fijos (tabla `PLANTILLA_ITEM`, arquitectura §7.1):
 * monto en centavos y el orden en que se agregó.
 */
export interface RegistroItemPlantilla {
  id: string;
  concepto: string;
  categoria: string;
  estimadoCent: number;
  orden: number;
}

export const aRegistrosPlantilla = (plantilla: PlantillaFijos): RegistroItemPlantilla[] =>
  plantilla.items.map((i, orden) => ({
    id: i.id,
    concepto: i.concepto.texto,
    categoria: i.categoria,
    estimadoCent: i.estimado.centavos,
    orden,
  }));

export const desdeRegistrosPlantilla = (
  registros: readonly RegistroItemPlantilla[],
): PlantillaFijos =>
  PlantillaFijos.reconstituir(
    porOrden(registros).map((r) =>
      ItemPlantilla.crear({
        id: r.id,
        concepto: Concepto.crear(r.concepto),
        categoria: aCategoria(r.categoria),
        estimado: Monto.deCentavos(r.estimadoCent),
      }),
    ),
  );
