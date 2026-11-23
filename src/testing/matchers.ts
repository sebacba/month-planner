import { expect } from 'vitest';
import { ReglaNegocioError } from '../app/domain/shared/regla-negocio.error';

/**
 * Matchers propios (arquitectura §9.4).
 * - `toBeCloseToPesos`: compara un valor en centavos con un monto esperado en pesos.
 * - `toThrowRegla`: verifica que una función lance un `ReglaNegocioError` con el código indicado.
 */
declare module 'vitest' {
  // La fusión de declaraciones exige los mismos parámetros de tipo que Vitest, aunque `T` no se use.
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  interface Matchers<R extends void | Promise<void> = void | Promise<void>, T = unknown> {
    toBeCloseToPesos(pesos: number, decimales?: number): R;
    toThrowRegla(codigo: string): R;
  }
}

expect.extend({
  toBeCloseToPesos(recibidoCentavos: unknown, pesos: number, decimales = 2) {
    const recibido = typeof recibidoCentavos === 'number' ? recibidoCentavos / 100 : NaN;
    const tolerancia = 10 ** -decimales / 2;
    const pass = Math.abs(recibido - pesos) < tolerancia;
    return {
      pass,
      message: () =>
        `se esperaba ${pesos} pesos (±${tolerancia}) y se recibió ${String(recibido)} pesos`,
    };
  },

  toThrowRegla(fn: unknown, codigo: string) {
    if (typeof fn !== 'function') {
      return { pass: false, message: () => 'toThrowRegla espera una función' };
    }
    try {
      (fn as () => unknown)();
    } catch (error) {
      const pass = error instanceof ReglaNegocioError && error.codigo === codigo;
      const detalle =
        error instanceof ReglaNegocioError
          ? `ReglaNegocioError ${error.codigo}: ${error.message}`
          : String(error);
      return {
        pass,
        message: () => `se esperaba ReglaNegocioError ${codigo} y se lanzó ${detalle}`,
      };
    }
    return { pass: false, message: () => `se esperaba ReglaNegocioError ${codigo} y no se lanzó` };
  },
});
