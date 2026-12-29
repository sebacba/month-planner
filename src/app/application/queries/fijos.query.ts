import { Formulas } from '../../domain/calculo/formulas';
import { aFijoDto, FijosDto } from '../dto/fijos.dto';
import { PeriodoRepository } from '../ports/periodo.repository';
import { Reloj } from '../ports/reloj';

/**
 * Fijos (P07, F03): los fijos del período abierto en orden de carga, la fila Total (`Formulas.totalesFijos`),
 * lo que se descuenta hoy (RN-13) y si corresponde el aviso de carga inicial (RN-41). No calcula.
 */
export class FijosQuery {
  constructor(
    private readonly periodos: PeriodoRepository,
    private readonly reloj: Reloj,
  ) {}

  async ejecutar(): Promise<FijosDto | null> {
    const periodo = await this.periodos.abierto();
    if (periodo === null) return null;
    const hoy = this.reloj.hoy();
    const terminos = periodo.fijos.map((f) => f.comoTerminos());
    return {
      inicio: periodo.inicio,
      hoy,
      fijos: periodo.fijos.map(aFijoDto),
      totales: Formulas.totalesFijos(terminos),
      comprometidoHoy: Formulas.fijosComprometidos(terminos, hoy),
      sinFijos: !periodo.tieneFijos(),
    };
  }
}
