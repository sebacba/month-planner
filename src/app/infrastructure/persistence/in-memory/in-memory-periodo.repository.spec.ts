import { describeContratoPeriodoRepository } from '../../../../testing/contracts/periodo-repository.contract';
import { InMemoryPeriodoRepository } from './in-memory-periodo.repository';
import { UnidadDeTrabajoEnMemoria } from './unidad-de-trabajo-en-memoria';

describeContratoPeriodoRepository('en memoria', async () => new InMemoryPeriodoRepository());

describe('UnidadDeTrabajoEnMemoria', () => {
  it('ejecuta la función y devuelve su resultado', async () => {
    await expect(new UnidadDeTrabajoEnMemoria().ejecutar(async () => 42)).resolves.toBe(42);
  });
});
