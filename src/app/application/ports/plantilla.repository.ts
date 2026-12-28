import { PlantillaFijos } from '../../domain/plantilla/plantilla-fijos';

/**
 * Puerto: persistencia de la plantilla de fijos (arquitectura §6.4, tabla `PLANTILLA_ITEM` §7.1).
 * Hay una sola plantilla. Guardar la reemplaza completa, con el orden de sus elementos.
 */
export interface PlantillaRepository {
  /** La plantilla guardada; vacía si todavía no tiene elementos. */
  obtener(): Promise<PlantillaFijos>;
  guardar(plantilla: PlantillaFijos): Promise<void>;
}
