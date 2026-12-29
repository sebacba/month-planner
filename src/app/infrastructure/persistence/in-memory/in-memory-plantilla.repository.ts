import { PlantillaRepository } from '../../../application/ports/plantilla.repository';
import { PlantillaFijos } from '../../../domain/plantilla/plantilla-fijos';
import {
  aRegistrosPlantilla,
  desdeRegistrosPlantilla,
  RegistroItemPlantilla,
} from '../plantilla.registro';

/**
 * Repositorio de la plantilla de fijos en memoria, para tests y desarrollo. Guarda copias planas:
 * lo recuperado nunca comparte objetos con lo guardado.
 */
export class InMemoryPlantillaRepository implements PlantillaRepository {
  private registros: readonly RegistroItemPlantilla[] = [];

  async obtener(): Promise<PlantillaFijos> {
    return desdeRegistrosPlantilla(this.registros);
  }

  async guardar(plantilla: PlantillaFijos): Promise<void> {
    this.registros = aRegistrosPlantilla(plantilla);
  }
}
