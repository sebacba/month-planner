import { CalculadoraCierre } from '../../domain/calculo/calculadora-cierre';
import { Formulas } from '../../domain/calculo/formulas';
import { ResumenCierreDto } from '../dto/cierre.dto';
import { PeriodoRepository } from '../ports/periodo.repository';
import { Reloj } from '../ports/reloj';

/** Datos de la hoja de cierre (P13, F09). No calcula. `null` si no hay un período abierto. */
export class ResumenCierreQuery {
  constructor(
    private readonly periodos: PeriodoRepository,
    private readonly reloj: Reloj,
  ) {}

  async ejecutar(): Promise<ResumenCierreDto | null> {
    const periodo = await this.periodos.abierto();
    if (periodo === null) return null;
    const hoy = this.reloj.hoy();
    const { categorias, sinReal, ...terminos } = CalculadoraCierre.resumir(periodo, hoy);
    return {
      nombre: periodo.nombre(),
      inicio: periodo.inicio,
      hoy,
      finEstimado: periodo.finEstimado,
      ...terminos,
      tono: Formulas.tonoResultado(terminos.resultado),
      efecto: Formulas.efectoArrastre(terminos.resultado),
      categorias: categorias.map(({ categoria, total, proporcion }) => ({
        categoria,
        total,
        proporcion,
      })),
      sinReal: {
        fijos: sinReal.fijos.map((f) => ({
          id: f.id,
          concepto: f.concepto.texto,
          estimado: f.estimado.centavos,
        })),
        estimado: sinReal.estimado,
      },
    };
  }
}
