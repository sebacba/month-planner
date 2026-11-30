import { Formulas } from '../calculo/formulas';
import { normalizarTexto } from '../shared/texto-normalizado';
import { Concepto } from './concepto';

/** RN-35: hay un catálogo para los ingresos y otro para los gastos (fijos y variables). */
export type TipoConcepto = 'ingreso' | 'gasto';

/** Un concepto sugerido, con su cantidad de usos (RN-36). */
export interface Sugerencia {
  readonly concepto: Concepto;
  readonly usos: number;
}

/**
 * Catálogo de conceptos de un tipo (arquitectura §6.2): sugerencias y alta implícita sin duplicados
 * equivalentes (RN-35 a RN-38). Los conceptos no se pueden borrar ni modificar.
 * El orden y el límite de las sugerencias salen de `Formulas` (T1); acá solo se selecciona.
 */
export class CatalogoConceptos {
  private constructor(
    readonly tipo: TipoConcepto,
    private readonly _conceptos: Concepto[],
  ) {}

  static vacio(tipo: TipoConcepto): CatalogoConceptos {
    return new CatalogoConceptos(tipo, []);
  }

  /** Arma el catálogo desde datos ya guardados (repositorios y tests). */
  static reconstituir(tipo: TipoConcepto, conceptos: readonly Concepto[]): CatalogoConceptos {
    return new CatalogoConceptos(tipo, [...conceptos]);
  }

  /** Los conceptos, en el orden en que se agregaron. */
  get conceptos(): readonly Concepto[] {
    return Object.freeze([...this._conceptos]);
  }

  /** RN-34: el concepto equivalente al texto, o `null` si no hay ninguno. */
  buscar(texto: string): Concepto | null {
    const normalizado = normalizarTexto(texto);
    return this._conceptos.find((c) => c.normalizado === normalizado) ?? null;
  }

  /**
   * RN-37: devuelve el concepto equivalente, con su escritura original, o agrega uno nuevo
   * con el texto sin los espacios sobrantes.
   */
  registrar(texto: string): Concepto {
    const nuevo = Concepto.crear(texto);
    const existente = this._conceptos.find((c) => c.equivaleA(nuevo));
    if (existente !== undefined) return existente;
    this._conceptos.push(nuevo);
    return nuevo;
  }

  /** RN-35, RN-36, RN-38: sugerencias para el texto, con los usos de cada concepto (por su forma normalizada). */
  sugerir(texto: string, usos: ReadonlyMap<string, number>): readonly Sugerencia[] {
    const conUsos = this._conceptos.map((concepto) => ({
      concepto,
      texto: concepto.texto,
      normalizado: concepto.normalizado,
      usos: usos.get(concepto.normalizado) ?? 0,
    }));
    return Formulas.sugerencias(conUsos, normalizarTexto(texto)).map(({ concepto, usos }) => ({
      concepto,
      usos,
    }));
  }
}
