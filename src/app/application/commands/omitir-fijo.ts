import { Formulas } from '../../domain/calculo/formulas';
import { FijoOmitidoDto } from '../dto/fijos.dto';
import { PeriodoRepository } from '../ports/periodo.repository';
import { Reloj } from '../ports/reloj';
import { UnitOfWork } from '../ports/unit-of-work';
import { periodoAbierto } from './periodo-abierto';

/**
 * «Omitir este mes» (RN-09, D-N1): el fijo pendiente deja de contar. Devuelve lo que descontaba hoy
 * (D-T7, `Formulas.comprometidoFijo` antes de omitirlo). Se deshace con `RevertirFijo`.
 */
export class OmitirFijo {
  constructor(
    private readonly periodos: PeriodoRepository,
    private readonly reloj: Reloj,
    private readonly uow: UnitOfWork,
  ) {}

  ejecutar(id: string): Promise<FijoOmitidoDto> {
    return this.uow.ejecutar(async () => {
      const periodo = await periodoAbierto(this.periodos);
      const liberado = Formulas.comprometidoFijo(
        periodo.fijoPorId(id).comoTerminos(),
        this.reloj.hoy(),
      );
      const fijo = periodo.omitirFijo(id);
      await this.periodos.guardar(periodo);
      return { id: fijo.id, concepto: fijo.concepto.texto, liberado };
    });
  }
}
