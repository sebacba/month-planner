import { Ingreso } from '../../domain/periodo/ingreso';
import { Eliminado } from '../../domain/periodo/periodo';
import { PeriodoRepository } from '../ports/periodo.repository';
import { UnitOfWork } from '../ports/unit-of-work';
import { periodoAbierto } from './periodo-abierto';

/** RN-31: «Deshacer» la eliminación de un ingreso, que vuelve a su lugar. */
export class RestaurarIngreso {
  constructor(
    private readonly periodos: PeriodoRepository,
    private readonly uow: UnitOfWork,
  ) {}

  ejecutar(eliminado: Eliminado<Ingreso>): Promise<void> {
    return this.uow.ejecutar(async () => {
      const periodo = await periodoAbierto(this.periodos);
      periodo.restaurarIngreso(eliminado);
      await this.periodos.guardar(periodo);
    });
  }
}
