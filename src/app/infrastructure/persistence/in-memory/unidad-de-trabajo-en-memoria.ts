import { UnitOfWork } from '../../../application/ports/unit-of-work';

/** Unidad de trabajo para el repositorio en memoria: ejecuta la operación sin transacción. */
export class UnidadDeTrabajoEnMemoria implements UnitOfWork {
  ejecutar<T>(fn: () => Promise<T>): Promise<T> {
    return fn();
  }
}
