import { GastoVariable } from '../../domain/periodo/gasto-variable';
import { Eliminado } from '../../domain/periodo/periodo';
import { PeriodoRepository } from '../ports/periodo.repository';
import { UnitOfWork } from '../ports/unit-of-work';
import { periodoAbierto } from './periodo-abierto';

/**
 * RN-31: elimina un gasto del período abierto. La confirmación la pide la UI.
 * Devuelve lo necesario para deshacerlo con `RestaurarGasto`.
 */
export class EliminarGasto {
  constructor(
    private readonly periodos: PeriodoRepository,
    private readonly uow: UnitOfWork,
  ) {}

  ejecutar(id: string): Promise<Eliminado<GastoVariable>> {
    return this.uow.ejecutar(async () => {
      const periodo = await periodoAbierto(this.periodos);
      const eliminado = periodo.eliminarGasto(id);
      await this.periodos.guardar(periodo);
      return eliminado;
    });
  }
}
