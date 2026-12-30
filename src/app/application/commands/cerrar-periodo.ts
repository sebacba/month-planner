import { CalculadoraCierre } from '../../domain/calculo/calculadora-cierre';
import { Formulas } from '../../domain/calculo/formulas';
import { Periodo } from '../../domain/periodo/periodo';
import { Monto } from '../../domain/shared/monto';
import { CierreDto } from '../dto/cierre.dto';
import { PeriodoRepository } from '../ports/periodo.repository';
import { Reloj } from '../ports/reloj';
import { UnitOfWork } from '../ports/unit-of-work';
import { periodoAbierto } from './periodo-abierto';
import { ultimoCerrado } from './ultimo-cerrado';

/** «Cerrar período» (P13, RN-26 a RN-28). La fecha de cierre es el día del `Reloj` al confirmar. */
export class CerrarPeriodo {
  constructor(
    private readonly periodos: PeriodoRepository,
    private readonly reloj: Reloj,
    private readonly uow: UnitOfWork,
  ) {}

  ejecutar(dto: CierreDto): Promise<Periodo> {
    return this.uow.ejecutar(async () => {
      const periodo = await periodoAbierto(this.periodos);
      const anterior = (await ultimoCerrado(this.periodos))?.estado;
      const hoy = this.reloj.hoy();
      periodo.cerrar({
        ...dto,
        fecha: hoy,
        resultado: Monto.deCentavos(CalculadoraCierre.resumir(periodo, hoy).resultado),
        orden: Formulas.siguienteOrdenCierre(anterior?.tipo === 'cerrado' ? anterior.orden : null),
      });
      await this.periodos.guardar(periodo);
      return periodo;
    });
  }
}
