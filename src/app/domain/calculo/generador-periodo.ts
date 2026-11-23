import { Periodo } from '../periodo/periodo';
import { FechaLocal } from '../shared/fecha-local';
import { Monto } from '../shared/monto';
import { Formulas } from './formulas';

/**
 * Servicio de dominio que inicia un período (RN-01, RN-42). El fin estimado por defecto sale de `Formulas`.
 * En la iteración 1 la plantilla de fijos está vacía y no hay arrastre: llegan en las iteraciones 4 y 6.
 */
export const GeneradorPeriodo = {
  finEstimadoPorDefecto: (inicio: FechaLocal): FechaLocal => Formulas.finEstimadoPorDefecto(inicio),

  iniciar(id: string, hoy: FechaLocal): Periodo {
    return Periodo.iniciar({
      id,
      inicio: hoy,
      finEstimado: GeneradorPeriodo.finEstimadoPorDefecto(hoy),
      arrastre: Monto.cero(),
    });
  },
};
