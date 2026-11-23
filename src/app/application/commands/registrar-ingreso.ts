import { Ingreso } from '../../domain/periodo/ingreso';
import { FechaLocal } from '../../domain/shared/fecha-local';
import { Monto } from '../../domain/shared/monto';
import { ReglaNegocioError } from '../../domain/shared/regla-negocio.error';
import { NuevoIngresoDto } from '../dto/nuevo-ingreso.dto';
import { IdGenerator } from '../ports/id-generator';
import { PeriodoRepository } from '../ports/periodo.repository';
import { Reloj } from '../ports/reloj';
import { UnitOfWork } from '../ports/unit-of-work';

/** F04: registra un ingreso en el período abierto (RN-03, RN-04, RN-14, RN-29, RN-39). */
export class RegistrarIngreso {
  constructor(
    private readonly periodos: PeriodoRepository,
    private readonly reloj: Reloj,
    private readonly ids: IdGenerator,
    private readonly uow: UnitOfWork,
  ) {}

  ejecutar(dto: NuevoIngresoDto): Promise<Ingreso> {
    return this.uow.ejecutar(async () => {
      const periodo = await this.periodos.abierto();
      if (periodo === null) {
        throw new ReglaNegocioError('RN-43', 'No hay un período abierto.');
      }
      const hoy = this.reloj.hoy();
      const ingreso = periodo.registrarIngreso(
        {
          id: this.ids.nuevo(),
          fecha: dto.fecha === undefined ? hoy : FechaLocal.de(dto.fecha),
          monto: Monto.deCentavos(dto.monto),
          concepto: dto.concepto,
        },
        hoy,
      );
      await this.periodos.guardar(periodo);
      return ingreso;
    });
  }
}
