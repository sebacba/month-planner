import { Periodo } from '../../domain/periodo/periodo';
import { PeriodoRepository } from '../ports/periodo.repository';

/** N9: el período que se cerró último, o `null` si no hay ninguno cerrado. */
export const ultimoCerrado = async (periodos: PeriodoRepository): Promise<Periodo | null> =>
  (await periodos.cerrados())[0] ?? null;
