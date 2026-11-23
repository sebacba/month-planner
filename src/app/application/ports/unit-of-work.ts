/** Puerto: ejecuta una operación dentro de una transacción. */
export interface UnitOfWork {
  ejecutar<T>(fn: () => Promise<T>): Promise<T>;
}
