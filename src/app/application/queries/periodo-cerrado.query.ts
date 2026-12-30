import { aHistorial, aPeriodoCerradoResumen, PeriodoCerradoDto } from '../dto/historial.dto';
import { PeriodoRepository } from '../ports/periodo.repository';

/** Detalle de un período cerrado (P11, F08). `null` si no existe o si está abierto. */
export class PeriodoCerradoQuery {
  constructor(private readonly periodos: PeriodoRepository) {}

  async ejecutar(id: string): Promise<PeriodoCerradoDto | null> {
    const periodo = await this.periodos.porId(id);
    if (periodo?.estado.tipo !== 'cerrado') return null;
    const { fechaCierre } = periodo.estado;
    const resumen = aPeriodoCerradoResumen(periodo);
    return resumen && { ...resumen, ...aHistorial(periodo, fechaCierre) };
  }
}
