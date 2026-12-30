import { Formulas } from '../../domain/calculo/formulas';
import { GeneradorPeriodo } from '../../domain/calculo/generador-periodo';
import { Periodo } from '../../domain/periodo/periodo';
import { Monto } from '../../domain/shared/monto';
import { ReglaNegocioError } from '../../domain/shared/regla-negocio.error';
import { IdGenerator } from '../ports/id-generator';
import { PeriodoRepository } from '../ports/periodo.repository';
import { PlantillaRepository } from '../ports/plantilla.repository';
import { Reloj } from '../ports/reloj';
import { UnitOfWork } from '../ports/unit-of-work';
import { ultimoCerrado } from './ultimo-cerrado';

/**
 * «Iniciar período» y «Nuevo período» (RN-01, RN-02, RN-43, RN-44): crea el período con los fijos de
 * la plantilla (RN-07) y el arrastre del último cerrado, si se decidió arrastrarlo (RN-25).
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
      const anterior = (await ultimoCerrado(this.periodos))?.estado;
      const arrastre = Formulas.arrastreInicial(
        anterior?.tipo === 'cerrado'
          ? { resultado: anterior.resultado.centavos, decision: anterior.decision }
          : null,
      );
      const periodo = GeneradorPeriodo.iniciar(
        this.ids.nuevo(),
        this.reloj.hoy(),
        await this.plantillas.obtener(),
        () => this.ids.nuevo(),
        Monto.deCentavos(arrastre),
      );
      await this.periodos.guardar(periodo);
      return periodo;
    });
  }
}
