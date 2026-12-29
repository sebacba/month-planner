import { GeneradorPeriodo } from '../../domain/calculo/generador-periodo';
import { Periodo } from '../../domain/periodo/periodo';
import { ReglaNegocioError } from '../../domain/shared/regla-negocio.error';
import { IdGenerator } from '../ports/id-generator';
import { PeriodoRepository } from '../ports/periodo.repository';
import { PlantillaRepository } from '../ports/plantilla.repository';
import { Reloj } from '../ports/reloj';
import { UnitOfWork } from '../ports/unit-of-work';

/**
 * «Iniciar período» (RN-01, RN-02, RN-43): crea el período con los fijos de la plantilla (RN-07).
 * En la iteración 6 también atiende «Nuevo período».
 */
export class IniciarPeriodo {
  constructor(
    private readonly periodos: PeriodoRepository,
    private readonly plantillas: PlantillaRepository,
    private readonly reloj: Reloj,
    private readonly ids: IdGenerator,
    private readonly uow: UnitOfWork,
  ) {}

  ejecutar(): Promise<Periodo> {
    return this.uow.ejecutar(async () => {
      if ((await this.periodos.abierto()) !== null) {
        throw new ReglaNegocioError('RN-02', 'Ya hay un período abierto.');
      }
      const periodo = GeneradorPeriodo.iniciar(
        this.ids.nuevo(),
        this.reloj.hoy(),
        await this.plantillas.obtener(),
        () => this.ids.nuevo(),
      );
      await this.periodos.guardar(periodo);
      return periodo;
    });
  }
}
