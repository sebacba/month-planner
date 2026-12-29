import { FechaLocal } from '../../domain/shared/fecha-local';
import { PeriodoRepository } from '../ports/periodo.repository';
import { Reloj } from '../ports/reloj';
import { UnitOfWork } from '../ports/unit-of-work';
import { periodoAbierto } from './periodo-abierto';

/**
 * Cambia el fin estimado del período abierto (P12, RN-42) y devuelve la fecha guardada.
 * «Hoy» es el día del `Reloj` al guardar, aunque la hoja se haya abierto antes.
 */
export class CambiarFinEstimado {
  constructor(
    private readonly periodos: PeriodoRepository,
    private readonly reloj: Reloj,
    private readonly uow: UnitOfWork,
  ) {}

  /** `null` si el campo quedó vacío o incompleto. */
  ejecutar(fecha: string | null): Promise<FechaLocal> {
    return this.uow.ejecutar(async () => {
      const periodo = await periodoAbierto(this.periodos);
      periodo.cambiarFinEstimado(fecha === null ? null : FechaLocal.de(fecha), this.reloj.hoy());
      await this.periodos.guardar(periodo);
      return periodo.finEstimado;
    });
  }
}
