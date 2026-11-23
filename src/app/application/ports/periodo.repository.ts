import { Periodo } from '../../domain/periodo/periodo';

/** Puerto: persistencia del agregado `Periodo` completo (arquitectura §6.4, ADR-07). */
export interface PeriodoRepository {
  /** El período abierto, si hay uno (RN-02: a lo sumo uno). */
  abierto(): Promise<Periodo | null>;
  porId(id: string): Promise<Periodo | null>;
  /** Guarda el período con todos sus movimientos. Rechaza un segundo período abierto (RN-02). */
  guardar(periodo: Periodo): Promise<void>;
}
