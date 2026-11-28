import { GastoVariable } from '../../domain/periodo/gasto-variable';
import { Eliminado } from '../../domain/periodo/periodo';
import { PeriodoRepository } from '../ports/periodo.repository';
import { UnitOfWork } from '../ports/unit-of-work';
import { periodoAbierto } from './periodo-abierto';

/** RN-31: «Deshacer» la eliminación de un gasto, que vuelve a su lugar. */
export class RestaurarGasto {
  constructor(
    private readonly periodos: PeriodoRepository,
    private readonly uow: UnitOfWork,
  ) {}

  ejecutar(eliminado: Eliminado<GastoVariable>): Promise<void> {
    return this.uow.ejecutar(async () => {
      const periodo = await periodoAbierto(this.periodos);
      periodo.restaurarGasto(eliminado);
      await this.periodos.guardar(periodo);
    });
  }
}
