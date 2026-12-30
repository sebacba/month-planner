import { GeneradorPeriodo } from '../../domain/calculo/generador-periodo';
import { DecisionSaldo, Formulas } from '../../domain/calculo/formulas';
import { FechaLocal } from '../../domain/shared/fecha-local';
import { ultimoCerrado } from '../commands/ultimo-cerrado';
import { PeriodoRepository } from '../ports/periodo.repository';
import { Reloj } from '../ports/reloj';

/**
 * Qué pantalla corresponde mostrar (RN-43): el primer uso, con la propuesta de período para P01,
 * la app normal, o la pantalla que sigue al cierre (RN-44), con los datos del último cerrado.
 */
export type EstadoApp =
  | {
      readonly tipo: 'sin-periodos';
      readonly inicioPropuesto: FechaLocal;
      readonly finEstimadoPropuesto: FechaLocal;
    }
  | { readonly tipo: 'abierto' }
  | {
      readonly tipo: 'post-cierre';
      readonly inicio: FechaLocal;
      readonly fechaCierre: FechaLocal;
      readonly hoy: FechaLocal;
      /** RN-28, en centavos. */
      readonly resultado: number;
      readonly tono: 'ok' | 'bad';
      readonly decision: DecisionSaldo;
      /** RN-25: arrastre con el que empezaría un período nuevo, en centavos. */
      readonly arrastreSiguiente: number;
    };

export class EstadoAppQuery {
  constructor(
    private readonly periodos: PeriodoRepository,
    private readonly reloj: Reloj,
  ) {}

  async ejecutar(): Promise<EstadoApp> {
    if ((await this.periodos.abierto()) !== null) return { tipo: 'abierto' };
    const hoy = this.reloj.hoy();
    const ultimo = await ultimoCerrado(this.periodos);
    if (ultimo?.estado.tipo === 'cerrado') {
      const { fechaCierre, decision } = ultimo.estado;
      const resultado = ultimo.estado.resultado.centavos;
      return {
        tipo: 'post-cierre',
        inicio: ultimo.inicio,
        fechaCierre,
        hoy,
        resultado,
        tono: Formulas.tonoResultado(resultado),
        decision,
        arrastreSiguiente: Formulas.arrastreInicial({ resultado, decision }),
      };
    }
    return {
      tipo: 'sin-periodos',
      inicioPropuesto: hoy,
      finEstimadoPropuesto: GeneradorPeriodo.finEstimadoPorDefecto(hoy),
    };
  }
}
