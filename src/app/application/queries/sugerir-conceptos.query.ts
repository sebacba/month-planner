import { Formulas } from '../../domain/calculo/formulas';
import { SugeridorCategoria } from '../../domain/calculo/sugeridor-categoria';
import { TipoConcepto } from '../../domain/catalogo/catalogo-conceptos';
import { Categoria } from '../../domain/catalogo/categoria';
import { Concepto } from '../../domain/catalogo/concepto';
import { Periodo } from '../../domain/periodo/periodo';
import { normalizarTexto } from '../../domain/shared/texto-normalizado';
import { ContextoConcepto, SugerenciaDto, SugerenciasDto } from '../dto/sugerencia.dto';
import { CatalogoRepository } from '../ports/catalogo.repository';
import { PeriodoRepository } from '../ports/periodo.repository';

const SIN_SUGERENCIAS: SugerenciasDto = { sugerencias: [], conceptoNuevo: false };

/** RN-35 (decisión 7): los conceptos usados por los movimientos de cada catálogo. */
const conceptosUsados = (tipo: TipoConcepto, periodos: readonly Periodo[]): Concepto[] =>
  periodos.flatMap((p) =>
    tipo === 'ingreso'
      ? p.ingresos.map((i) => i.concepto)
      : [...p.fijos.map((f) => f.concepto), ...p.gastos.flatMap((g) => g.concepto ?? [])],
  );

/**
 * Autocompletado del concepto (P04, P05, F11): sugerencias del catálogo del tipo pedido, con los usos
 * contados sobre los movimientos de todos los períodos (RN-35, RN-36, RN-38; decisión 2, T2) y,
 * en los gastos, la categoría sugerida (RN-16 en P05, D-N2 en P09). No calcula: los usos y el orden
 * salen de `Formulas`.
 */
export class SugerirConceptosQuery {
  constructor(
    private readonly periodos: PeriodoRepository,
    private readonly catalogos: CatalogoRepository,
  ) {}

  /**
   * `contexto` (D-T2): en los gastos, `fijo` sugiere la categoría según D-N2 en lugar de RN-16, y
   * omite `categoria` en la sugerencia cuando el concepto no tiene historial (sin fijos ni gastos).
   */
  async ejecutar(
    tipo: TipoConcepto,
    texto: string,
    contexto: ContextoConcepto = 'variable',
  ): Promise<SugerenciasDto> {
    if (normalizarTexto(texto) === '') return SIN_SUGERENCIAS;
    const [catalogo, periodos] = await Promise.all([
      this.catalogos.obtener(tipo),
      this.periodos.todos(),
    ]);
    const usos = Formulas.contarUsos(conceptosUsados(tipo, periodos).map((c) => c.normalizado));
    const gastos = periodos.flatMap((p) => p.gastos);
    const fijos = periodos.flatMap((p) => p.fijos);
    const categoriaDe = (concepto: string): Categoria | null => {
      if (tipo === 'ingreso') return null;
      return contexto === 'fijo'
        ? SugeridorCategoria.sugerirParaFijo(concepto, fijos, gastos)
        : SugeridorCategoria.sugerir(concepto, gastos);
    };
    const sugerencias = catalogo
      .sugerir(texto, usos)
      .map(({ concepto, usos: cantidad }): SugerenciaDto => {
        const categoria = categoriaDe(concepto.texto);
        const sugerencia = { texto: concepto.texto, usos: cantidad };
        return categoria === null ? sugerencia : { ...sugerencia, categoria };
      });
    return { sugerencias, conceptoNuevo: catalogo.buscar(texto) === null };
  }
}
