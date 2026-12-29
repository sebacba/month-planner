import { Formulas } from '../../domain/calculo/formulas';
import { FechaLocal } from '../../domain/shared/fecha-local';
import { Monto } from '../../domain/shared/monto';
import { EdicionFijoDto } from '../dto/nuevo-fijo.dto';
import { FijoEditadoDto } from '../dto/fijos.dto';
import { PeriodoRepository } from '../ports/periodo.repository';
import { Reloj } from '../ports/reloj';
import { UnitOfWork } from '../ports/unit-of-work';
import { periodoAbierto } from './periodo-abierto';

/**
 * «Guardar» de P08 (D-T1): en una sola unidad de trabajo cambia el estimado y paga, corrige el pago
 * o vuelve el fijo a pendiente (RN-09 a RN-11, RN-03, RN-04). Devuelve la diferencia del pago para el mensaje.
 */
export class EditarFijo {
  constructor(
    private readonly periodos: PeriodoRepository,
    private readonly reloj: Reloj,
    private readonly uow: UnitOfWork,
  ) {}

  ejecutar(id: string, dto: EdicionFijoDto): Promise<FijoEditadoDto> {
    return this.uow.ejecutar(async () => {
      const periodo = await periodoAbierto(this.periodos);
      const hoy = this.reloj.hoy();
      const { estimado, real, fechaPago } = dto;
      const fijo = periodo.editarFijo(
        id,
        {
          estimado: estimado === null ? null : Monto.deCentavos(estimado),
          pago:
            real === null
              ? null
              : {
                  real: Monto.deCentavos(real),
                  fecha: fechaPago === undefined ? hoy : FechaLocal.de(fechaPago),
                },
        },
        hoy,
      );
      await this.periodos.guardar(periodo);
      return {
        concepto: fijo.concepto.texto,
        diferencia: real === null ? null : Formulas.diferenciaPago(fijo.estimado.centavos, real),
      };
    });
  }
}
