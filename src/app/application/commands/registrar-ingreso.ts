import { Ingreso } from '../../domain/periodo/ingreso';
import { FechaLocal } from '../../domain/shared/fecha-local';
import { Monto } from '../../domain/shared/monto';
import { NuevoIngresoDto } from '../dto/nuevo-ingreso.dto';
import { CatalogoRepository } from '../ports/catalogo.repository';
import { IdGenerator } from '../ports/id-generator';
import { PeriodoRepository } from '../ports/periodo.repository';
import { Reloj } from '../ports/reloj';
import { UnitOfWork } from '../ports/unit-of-work';
import { agregarAlCatalogo, escrituraDelCatalogo } from './concepto-del-catalogo';
import { periodoAbierto } from './periodo-abierto';

/**
 * F04: registra un ingreso en el período abierto (RN-03, RN-04, RN-14, RN-29, RN-39)
 * y agrega su concepto al catálogo de ingresos si es nuevo (RN-37).
 */
export class RegistrarIngreso {
  constructor(
    private readonly periodos: PeriodoRepository,
    private readonly catalogos: CatalogoRepository,
    private readonly reloj: Reloj,
    private readonly ids: IdGenerator,
    private readonly uow: UnitOfWork,
  ) {}

  ejecutar(dto: NuevoIngresoDto): Promise<Ingreso> {
    return this.uow.ejecutar(async () => {
      const periodo = await periodoAbierto(this.periodos);
      const hoy = this.reloj.hoy();
      const catalogo = await this.catalogos.obtener('ingreso');
      const ingreso = periodo.registrarIngreso(
        {
          id: this.ids.nuevo(),
          fecha: dto.fecha === undefined ? hoy : FechaLocal.de(dto.fecha),
          monto: Monto.deCentavos(dto.monto),
          concepto: escrituraDelCatalogo(catalogo, dto.concepto),
        },
        hoy,
      );
      await this.periodos.guardar(periodo);
      await agregarAlCatalogo(this.catalogos, catalogo, ingreso.concepto);
      return ingreso;
    });
  }
}
