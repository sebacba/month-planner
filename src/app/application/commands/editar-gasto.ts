import { GastoVariable } from '../../domain/periodo/gasto-variable';
import { FechaLocal } from '../../domain/shared/fecha-local';
import { Monto } from '../../domain/shared/monto';
import { EdicionGastoDto } from '../dto/nuevo-gasto.dto';
import { CatalogoRepository } from '../ports/catalogo.repository';
import { PeriodoRepository } from '../ports/periodo.repository';
import { Reloj } from '../ports/reloj';
import { UnitOfWork } from '../ports/unit-of-work';
import { agregarAlCatalogo, escrituraDelCatalogo } from './concepto-del-catalogo';
import { periodoAbierto } from './periodo-abierto';

/**
 * P05 en edición: corrige un gasto del período abierto; el histórico se recalcula solo (RN-17).
 * Un concepto nuevo se agrega al catálogo de gastos, igual que en el alta (RN-37, decisión 4).
 */
export class EditarGasto {
  constructor(
    private readonly periodos: PeriodoRepository,
    private readonly catalogos: CatalogoRepository,
    private readonly reloj: Reloj,
    private readonly uow: UnitOfWork,
  ) {}

  ejecutar(id: string, dto: EdicionGastoDto): Promise<GastoVariable> {
    return this.uow.ejecutar(async () => {
      const periodo = await periodoAbierto(this.periodos);
      const catalogo = await this.catalogos.obtener('gasto');
      const texto = dto.concepto ?? null;
      const gasto = periodo.editarGasto(
        id,
        {
          fecha: FechaLocal.de(dto.fecha),
          monto: Monto.deCentavos(dto.monto),
          concepto: texto === null ? null : escrituraDelCatalogo(catalogo, texto),
          categoria: dto.categoria,
        },
        this.reloj.hoy(),
      );
      await this.periodos.guardar(periodo);
      await agregarAlCatalogo(this.catalogos, catalogo, gasto.concepto);
      return gasto;
    });
  }
}
