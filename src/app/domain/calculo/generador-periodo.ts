import { Periodo } from '../periodo/periodo';
import { PlantillaFijos } from '../plantilla/plantilla-fijos';
import { FechaLocal } from '../shared/fecha-local';
import { Monto } from '../shared/monto';
import { Formulas } from './formulas';

/**
 * Servicio de dominio que inicia un período (RN-01, RN-42) y le copia la plantilla de fijos (RN-07).
 * El fin estimado por defecto sale de `Formulas`. El arrastre llega en la iteración 6.
 * Los ids de los fijos generados salen de `nuevoId` (D-T6: el dominio no conoce `IdGenerator`).
 */
export const GeneradorPeriodo = {
  finEstimadoPorDefecto: (inicio: FechaLocal): FechaLocal => Formulas.finEstimadoPorDefecto(inicio),

  iniciar(id: string, hoy: FechaLocal, plantilla: PlantillaFijos, nuevoId: () => string): Periodo {
    return Periodo.iniciar({
      id,
      inicio: hoy,
      finEstimado: GeneradorPeriodo.finEstimadoPorDefecto(hoy),
      arrastre: Monto.cero(),
      fijos: plantilla.generarFijos(hoy, nuevoId),
    });
  },
};
