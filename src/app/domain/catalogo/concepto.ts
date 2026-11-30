import { ReglaNegocioError } from '../shared/regla-negocio.error';
import { limpiarTexto, normalizarTexto } from '../shared/texto-normalizado';

export const LARGO_MAXIMO_CONCEPTO = 40;

/**
 * Descripción libre de un movimiento (F11): el texto sin espacios de más (RN-39)
 * y su forma normalizada para comparar (RN-34).
 */
export class Concepto {
  /** RN-34: forma para comparar (sin tildes, en minúsculas, con la ñ). */
  readonly normalizado: string;

  private constructor(readonly texto: string) {
    this.normalizado = normalizarTexto(texto);
  }

  static crear(texto: string): Concepto {
    const limpio = limpiarTexto(texto);
    if (limpio.length === 0) {
      throw new ReglaNegocioError('RN-39', 'Escribí un concepto.');
    }
    if (limpio.length > LARGO_MAXIMO_CONCEPTO) {
      throw new ReglaNegocioError(
        'RN-39',
        `El concepto puede tener hasta ${LARGO_MAXIMO_CONCEPTO} caracteres.`,
      );
    }
    return new Concepto(limpio);
  }

  /** RN-34: dos conceptos son el mismo si coinciden sus formas normalizadas. */
  equivaleA(otro: Concepto): boolean {
    return this.normalizado === otro.normalizado;
  }
}
