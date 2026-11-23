import { Reloj } from '../../application/ports/reloj';
import { FechaLocal } from '../../domain/shared/fecha-local';

/**
 * Reloj del dispositivo. "Hoy" es la fecha **local**: con `toISOString()` (UTC), en Argentina
 * el día cambiaría a las 21:00.
 */
export class RelojSistema implements Reloj {
  hoy(): FechaLocal {
    const ahora = new Date();
    return FechaLocal.desdePartes(ahora.getFullYear(), ahora.getMonth() + 1, ahora.getDate());
  }

  ahora(): number {
    return Date.now();
  }
}
