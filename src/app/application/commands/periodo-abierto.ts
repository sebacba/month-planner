import { Periodo } from '../../domain/periodo/periodo';
import { ReglaNegocioError } from '../../domain/shared/regla-negocio.error';
import { PeriodoRepository } from '../ports/periodo.repository';

/** RN-43: los comandos sobre movimientos necesitan un período abierto. */
export const periodoAbierto = async (periodos: PeriodoRepository): Promise<Periodo> => {
  const periodo = await periodos.abierto();
  if (periodo === null) {
    throw new ReglaNegocioError('RN-43', 'No hay un período abierto.');
  }
  return periodo;
};
