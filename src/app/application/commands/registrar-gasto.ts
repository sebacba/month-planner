import { GastoVariable } from '../../domain/periodo/gasto-variable';
import { FechaLocal } from '../../domain/shared/fecha-local';
import { Monto } from '../../domain/shared/monto';
import { NuevoGastoDto } from '../dto/nuevo-gasto.dto';
import { IdGenerator } from '../ports/id-generator';
import { PeriodoRepository } from '../ports/periodo.repository';
import { Reloj } from '../ports/reloj';
import { UnitOfWork } from '../ports/unit-of-work';
import { periodoAbierto } from './periodo-abierto';

/** F05: registra un gasto variable en el período abierto (RN-03, RN-04, RN-15, RN-29, RN-32, RN-33). */
export class RegistrarGasto {
  constructor(
    private readonly periodos: PeriodoRepository,
    private readonly reloj: Reloj,
    private readonly ids: IdGenerator,
    private readonly uow: UnitOfWork,
  ) {}

  ejecutar(dto: NuevoGastoDto): Promise<GastoVariable> {
    return this.uow.ejecutar(async () => {
      const periodo = await periodoAbierto(this.periodos);
      const hoy = this.reloj.hoy();
      const gasto = periodo.registrarGasto(
        {
          id: this.ids.nuevo(),
          fecha: dto.fecha === undefined ? hoy : FechaLocal.de(dto.fecha),
          monto: Monto.deCentavos(dto.monto),
          concepto: dto.concepto ?? null,
          categoria: dto.categoria,
          creadoEn: this.reloj.ahora(),
        },
        hoy,
      );
      await this.periodos.guardar(periodo);
      return gasto;
    });
  }
}
