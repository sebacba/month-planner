import { GastoFijo } from '../../domain/periodo/gasto-fijo';
import { ItemPlantilla } from '../../domain/plantilla/item-plantilla';
import { Monto } from '../../domain/shared/monto';
import { NuevoFijoDto } from '../dto/nuevo-fijo.dto';
import { CatalogoRepository } from '../ports/catalogo.repository';
import { IdGenerator } from '../ports/id-generator';
import { PeriodoRepository } from '../ports/periodo.repository';
import { PlantillaRepository } from '../ports/plantilla.repository';
import { Reloj } from '../ports/reloj';
import { UnitOfWork } from '../ports/unit-of-work';
import { agregarAlCatalogo, escrituraDelCatalogo } from './concepto-del-catalogo';
import { periodoAbierto } from './periodo-abierto';

/**
 * P09 (F02, F03): agrega un gasto fijo al período abierto con fecha de alta hoy (RN-08) y, si se pidió,
 * a la plantilla (RN-07, D-N3). Su concepto se agrega al catálogo de gastos si es nuevo (RN-37).
 * Todo en la misma unidad de trabajo: si algo falla, no se guarda nada.
 */
export class AgregarFijo {
  constructor(
    private readonly periodos: PeriodoRepository,
    private readonly plantillas: PlantillaRepository,
    private readonly catalogos: CatalogoRepository,
    private readonly reloj: Reloj,
    private readonly ids: IdGenerator,
    private readonly uow: UnitOfWork,
  ) {}

  ejecutar(dto: NuevoFijoDto): Promise<GastoFijo> {
    return this.uow.ejecutar(async () => {
      const periodo = await periodoAbierto(this.periodos);
      const catalogo = await this.catalogos.obtener('gasto');
      const fijo = periodo.agregarFijo(
        {
          id: this.ids.nuevo(),
          concepto: escrituraDelCatalogo(catalogo, dto.concepto),
          categoria: dto.categoria,
          estimado: dto.estimado === null ? null : Monto.deCentavos(dto.estimado),
        },
        this.reloj.hoy(),
      );
      await this.periodos.guardar(periodo);
      await agregarAlCatalogo(this.catalogos, catalogo, fijo.concepto);
      if (dto.enPlantilla) await this.agregarALaPlantilla(fijo);
      return fijo;
    });
  }

  private async agregarALaPlantilla({ concepto, categoria, estimado }: GastoFijo): Promise<void> {
    const plantilla = await this.plantillas.obtener();
    plantilla.agregar(ItemPlantilla.crear({ id: this.ids.nuevo(), concepto, categoria, estimado }));
    await this.plantillas.guardar(plantilla);
  }
}
