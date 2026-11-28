import { Ingreso } from '../../domain/periodo/ingreso';
import { FechaLocal } from '../../domain/shared/fecha-local';
import { Monto } from '../../domain/shared/monto';
import { EdicionIngresoDto } from '../dto/nuevo-ingreso.dto';
import { PeriodoRepository } from '../ports/periodo.repository';
import { Reloj } from '../ports/reloj';
import { UnitOfWork } from '../ports/unit-of-work';
import { periodoAbierto } from './periodo-abierto';

/** P04 en edición: corrige un ingreso del período abierto; el histórico se recalcula solo (RN-17). */
export class EditarIngreso {
  constructor(
    private readonly periodos: PeriodoRepository,
    private readonly reloj: Reloj,
    private readonly uow: UnitOfWork,
  ) {}

  ejecutar(id: string, dto: EdicionIngresoDto): Promise<Ingreso> {
    return this.uow.ejecutar(async () => {
      const periodo = await periodoAbierto(this.periodos);
      const ingreso = periodo.editarIngreso(
        id,
        {
          fecha: FechaLocal.de(dto.fecha),
          monto: Monto.deCentavos(dto.monto),
          concepto: dto.concepto,
        },
        this.reloj.hoy(),
      );
      await this.periodos.guardar(periodo);
      return ingreso;
    });
  }
}
