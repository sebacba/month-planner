import { GeneradorPeriodo } from '../../domain/calculo/generador-periodo';
import { FechaLocal } from '../../domain/shared/fecha-local';
import { PeriodoRepository } from '../ports/periodo.repository';
import { Reloj } from '../ports/reloj';

/**
 * Qué pantalla corresponde mostrar (RN-43): el primer uso, con la propuesta de período para P01,
 * o la app normal. El estado `post-cierre` (RN-44) llega en la iteración 6.
 */
export type EstadoApp =
  | {
      readonly tipo: 'sin-periodos';
      readonly inicioPropuesto: FechaLocal;
      readonly finEstimadoPropuesto: FechaLocal;
    }
  | { readonly tipo: 'abierto' };

export class EstadoAppQuery {
  constructor(
    private readonly periodos: PeriodoRepository,
    private readonly reloj: Reloj,
  ) {}

  async ejecutar(): Promise<EstadoApp> {
    if ((await this.periodos.abierto()) !== null) return { tipo: 'abierto' };
    const hoy = this.reloj.hoy();
    return {
      tipo: 'sin-periodos',
      inicioPropuesto: hoy,
      finEstimadoPropuesto: GeneradorPeriodo.finEstimadoPorDefecto(hoy),
    };
  }
}
