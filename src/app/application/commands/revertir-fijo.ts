import { GastoFijo } from '../../domain/periodo/gasto-fijo';
import { PeriodoRepository } from '../ports/periodo.repository';
import { UnitOfWork } from '../ports/unit-of-work';
import { periodoAbierto } from './periodo-abierto';

/** «Incluir este mes» y «Deshacer» del omitir (RN-09): el fijo vuelve a pendiente y cuenta otra vez. */
export class RevertirFijo {
  constructor(
    private readonly periodos: PeriodoRepository,
    private readonly uow: UnitOfWork,
  ) {}

  ejecutar(id: string): Promise<GastoFijo> {
    return this.uow.ejecutar(async () => {
      const periodo = await periodoAbierto(this.periodos);
      const fijo = periodo.revertirFijo(id);
      await this.periodos.guardar(periodo);
      return fijo;
    });
  }
}
