/** Código de una regla de negocio del documento de visión, por ejemplo `RN-04`. */
export type CodigoRegla = `RN-${string}`;

/**
 * Error que se produce cuando una operación viola una regla de negocio.
 * Lleva el código de la regla (lo verifican los tests) y un mensaje para el usuario (lo muestra la UI).
 */
export class ReglaNegocioError extends Error {
  override readonly name = 'ReglaNegocioError';

  constructor(
    readonly codigo: CodigoRegla,
    mensaje: string,
  ) {
    super(mensaje);
  }
}
