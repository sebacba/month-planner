import { GastoVariable } from '../../domain/periodo/gasto-variable';
import { FechaLocal } from '../../domain/shared/fecha-local';
import { Monto } from '../../domain/shared/monto';
import { EdicionGastoDto } from '../dto/nuevo-gasto.dto';
import { PeriodoRepository } from '../ports/periodo.repository';
import { Reloj } from '../ports/reloj';
import { UnitOfWork } from '../ports/unit-of-work';
import { periodoAbierto } from './periodo-abierto';

/** P05 en edición: corrige un gasto del período abierto; el histórico se recalcula solo (RN-17). */
export class EditarGasto {
  constructor(
    private readonly periodos: PeriodoRepository,
    private readonly reloj: Reloj,
    private readonly uow: UnitOfWork,
  ) {}

  ejecutar(id: string, dto: EdicionGastoDto): Promise<GastoVariable> {
    return this.uow.ejecutar(async () => {
      const periodo = await periodoAbierto(this.periodos);
      const gasto = periodo.editarGasto(
        id,
        {
          fecha: FechaLocal.de(dto.fecha),
          monto: Monto.deCentavos(dto.monto),
          concepto: dto.concepto ?? null,
          categoria: dto.categoria,
        },
        this.reloj.hoy(),
      );
      await this.periodos.guardar(periodo);
      return gasto;
    });
  }
}
