import { InMemoryCatalogoRepository } from '../app/infrastructure/persistence/in-memory/in-memory-catalogo.repository';
import { InMemoryPeriodoRepository } from '../app/infrastructure/persistence/in-memory/in-memory-periodo.repository';
import { InMemoryPlantillaRepository } from '../app/infrastructure/persistence/in-memory/in-memory-plantilla.repository';
import { UnidadDeTrabajoEnMemoria } from '../app/infrastructure/persistence/in-memory/unidad-de-trabajo-en-memoria';
import { RelojFijo } from '../app/infrastructure/system/reloj-fijo';
import { IdSecuencial } from './fakes/id-secuencial';

/** Puertos de la capa de aplicación con implementaciones en memoria, para tests de casos de uso y de UI. */
export const puertosEnMemoria = (hoy = '2026-11-14') => ({
  periodos: new InMemoryPeriodoRepository(),
  catalogos: new InMemoryCatalogoRepository(),
  plantilla: new InMemoryPlantillaRepository(),
  reloj: new RelojFijo(hoy),
  ids: new IdSecuencial(),
  uow: new UnidadDeTrabajoEnMemoria(),
});

export type PuertosEnMemoria = ReturnType<typeof puertosEnMemoria>;
