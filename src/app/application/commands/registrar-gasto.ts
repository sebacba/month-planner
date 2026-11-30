import { GastoVariable } from '../../domain/periodo/gasto-variable';
import { FechaLocal } from '../../domain/shared/fecha-local';
import { Monto } from '../../domain/shared/monto';
import { NuevoGastoDto } from '../dto/nuevo-gasto.dto';
import { CatalogoRepository } from '../ports/catalogo.repository';
import { IdGenerator } from '../ports/id-generator';
import { PeriodoRepository } from '../ports/periodo.repository';
import { Reloj } from '../ports/reloj';
import { UnitOfWork } from '../ports/unit-of-work';
import { agregarAlCatalogo, escrituraDelCatalogo } from './concepto-del-catalogo';
import { periodoAbierto } from './periodo-abierto';

/**
 * F05: registra un gasto variable en el período abierto (RN-03, RN-04, RN-15, RN-29, RN-32, RN-33)
 * y agrega su concepto al catálogo de gastos si es nuevo (RN-37).
 */
export class RegistrarGasto {
  constructor(
    private readonly periodos: PeriodoRepository,
    private readonly catalogos: CatalogoRepository,
    private readonly reloj: Reloj,
    private readonly ids: IdGenerator,
    private readonly uow: UnitOfWork,
  ) {}

  ejecutar(dto: NuevoGastoDto): Promise<GastoVariable> {
    return this.uow.ejecutar(async () => {
      const periodo = await periodoAbierto(this.periodos);
      const hoy = this.reloj.hoy();
      const catalogo = await this.catalogos.obtener('gasto');
      const texto = dto.concepto ?? null;
      const gasto = periodo.registrarGasto(
        {
          id: this.ids.nuevo(),
          fecha: dto.fecha === undefined ? hoy : FechaLocal.de(dto.fecha),
          monto: Monto.deCentavos(dto.monto),
          concepto: texto === null ? null : escrituraDelCatalogo(catalogo, texto),
          categoria: dto.categoria,
          creadoEn: this.reloj.ahora(),
        },
        hoy,
      );
      await this.periodos.guardar(periodo);
      await agregarAlCatalogo(this.catalogos, catalogo, gasto.concepto);
      return gasto;
    });
  }
}
