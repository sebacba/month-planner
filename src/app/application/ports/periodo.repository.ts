import { Periodo } from '../../domain/periodo/periodo';

/** Puerto: persistencia del agregado `Periodo` completo (arquitectura §6.4, ADR-07). */
export interface PeriodoRepository {
  /** El período abierto, si hay uno (RN-02: a lo sumo uno). */
  abierto(): Promise<Periodo | null>;
  porId(id: string): Promise<Periodo | null>;
  /** Todos los períodos, abiertos y cerrados, con sus movimientos (usos de los conceptos, RN-16 y RN-36). */
  todos(): Promise<Periodo[]>;
  /** Los períodos cerrados, con sus movimientos, del último cerrado al primero (N9). */
  cerrados(): Promise<Periodo[]>;
  /** Guarda el período con todos sus movimientos. Rechaza un segundo período abierto (RN-02). */
  guardar(periodo: Periodo): Promise<void>;
}
