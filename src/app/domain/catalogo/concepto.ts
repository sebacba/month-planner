import { ReglaNegocioError } from '../shared/regla-negocio.error';

export const LARGO_MAXIMO_CONCEPTO = 40;

/**
 * Descripción libre de un movimiento (F11), sin espacios de más.
 * En la iteración 1 solo valida el largo (RN-39); la forma normalizada para comparar (RN-34) llega en la iteración 3.
 */
export class Concepto {
  private constructor(readonly texto: string) {}

  static crear(texto: string): Concepto {
    const limpio = texto.trim().replace(/\s+/g, ' ');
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
}
