import { Ingreso } from '../../domain/periodo/ingreso';
import { FechaLocal } from '../../domain/shared/fecha-local';
import { Monto } from '../../domain/shared/monto';
import { EdicionIngresoDto } from '../dto/nuevo-ingreso.dto';
import { CatalogoRepository } from '../ports/catalogo.repository';
import { PeriodoRepository } from '../ports/periodo.repository';
import { Reloj } from '../ports/reloj';
import { UnitOfWork } from '../ports/unit-of-work';
import { agregarAlCatalogo, escrituraDelCatalogo } from './concepto-del-catalogo';
import { periodoAbierto } from './periodo-abierto';

/**
 * P04 en edición: corrige un ingreso del período abierto; el histórico se recalcula solo (RN-17).
 * Un concepto nuevo se agrega al catálogo de ingresos, igual que en el alta (RN-37, decisión 4).
 */
export class EditarIngreso {
  constructor(
    private readonly periodos: PeriodoRepository,
    private readonly catalogos: CatalogoRepository,
    private readonly reloj: Reloj,
    private readonly uow: UnitOfWork,
  ) {}

  ejecutar(id: string, dto: EdicionIngresoDto): Promise<Ingreso> {
    return this.uow.ejecutar(async () => {
      const periodo = await periodoAbierto(this.periodos);
      const catalogo = await this.catalogos.obtener('ingreso');
      const ingreso = periodo.editarIngreso(
        id,
        {
          fecha: FechaLocal.de(dto.fecha),
          monto: Monto.deCentavos(dto.monto),
          concepto: escrituraDelCatalogo(catalogo, dto.concepto),
        },
        this.reloj.hoy(),
      );
      await this.periodos.guardar(periodo);
      await agregarAlCatalogo(this.catalogos, catalogo, ingreso.concepto);
      return ingreso;
    });
  }
}
