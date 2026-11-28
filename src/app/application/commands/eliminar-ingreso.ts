import { Ingreso } from '../../domain/periodo/ingreso';
import { Eliminado } from '../../domain/periodo/periodo';
import { PeriodoRepository } from '../ports/periodo.repository';
import { UnitOfWork } from '../ports/unit-of-work';
import { periodoAbierto } from './periodo-abierto';

/**
 * RN-31: elimina un ingreso del período abierto. La confirmación la pide la UI.
 * Devuelve lo necesario para deshacerlo con `RestaurarIngreso`.
 */
export class EliminarIngreso {
  constructor(
    private readonly periodos: PeriodoRepository,
    private readonly uow: UnitOfWork,
  ) {}

  ejecutar(id: string): Promise<Eliminado<Ingreso>> {
    return this.uow.ejecutar(async () => {
      const periodo = await periodoAbierto(this.periodos);
      const eliminado = periodo.eliminarIngreso(id);
      await this.periodos.guardar(periodo);
      return eliminado;
    });
  }
}
