import { FechaLocal } from '../../domain/shared/fecha-local';

/** Puerto: única fuente de "hoy" (arquitectura §10). */
export interface Reloj {
  hoy(): FechaLocal;
  /** Instante actual en milisegundos, para ordenar las cargas. */
  ahora(): number;
}
