import { ApplicationConfig, provideBrowserGlobalErrorListeners } from '@angular/core';
import { provideRouter } from '@angular/router';
import { provideIonicAngular } from '@ionic/angular';
import { crearReloj } from '../environments/entorno';
import { routes } from './app.routes';
import { MonthPlannerDb } from './infrastructure/persistence/indexeddb/dexie-db';
import { DexieCatalogoRepository } from './infrastructure/persistence/indexeddb/dexie-catalogo.repository';
import { DexiePeriodoRepository } from './infrastructure/persistence/indexeddb/dexie-periodo.repository';
import { DexiePlantillaRepository } from './infrastructure/persistence/indexeddb/dexie-plantilla.repository';
import { DexieUnidadDeTrabajo } from './infrastructure/persistence/indexeddb/dexie-unidad-de-trabajo';
import { UuidGenerator } from './infrastructure/system/uuid-generator';
import { proveerPuertos } from './presentation/state/puertos';

const db = new MonthPlannerDb();

/**
 * Raíz de composición: único lugar donde los puertos se conectan con sus adaptadores (arquitectura §4.2).
 * Hasta la iteración 6 los datos se guardan en IndexedDB con Dexie (DT-2); SQLite llega en la iteración 7.
 */
export const appConfig: ApplicationConfig = {
  providers: [
    provideBrowserGlobalErrorListeners(),
    provideRouter(routes),
    // useSetInputAPI: los datos de las hojas (componentProps) llegan a los signal inputs con setInput.
    provideIonicAngular({ useSetInputAPI: true }),
    ...proveerPuertos({
      periodos: new DexiePeriodoRepository(db),
      catalogos: new DexieCatalogoRepository(db),
      plantilla: new DexiePlantillaRepository(db),
      reloj: crearReloj(),
      ids: new UuidGenerator(),
      uow: new DexieUnidadDeTrabajo(db),
    }),
  ],
};
