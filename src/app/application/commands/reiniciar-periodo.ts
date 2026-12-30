import { Periodo } from '../../domain/periodo/periodo';
import { ReglaNegocioError } from '../../domain/shared/regla-negocio.error';
import { PeriodoRepository } from '../ports/periodo.repository';
import { UnitOfWork } from '../ports/unit-of-work';
import { ultimoCerrado } from './ultimo-cerrado';

/** «Reiniciar período» (P14, RN-44): reabre el último período cerrado, tal como estaba. */
export class ReiniciarPeriodo {
  constructor(
    private readonly periodos: PeriodoRepository,
    private readonly uow: UnitOfWork,
  ) {}

  ejecutar(): Promise<Periodo> {
    return this.uow.ejecutar(async () => {
      if ((await this.periodos.abierto()) !== null) {
        throw new ReglaNegocioError('RN-02', 'Ya hay un período abierto.');
      }
      const periodo = await ultimoCerrado(this.periodos);
      if (periodo === null) {
        throw new ReglaNegocioError('RN-44', 'No hay un período cerrado para reiniciar.');
      }
      periodo.reiniciar();
      await this.periodos.guardar(periodo);
      return periodo;
    });
  }
}
