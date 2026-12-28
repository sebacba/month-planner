import { InjectionToken, Provider } from '@angular/core';
import { CatalogoRepository } from '../../application/ports/catalogo.repository';
import { IdGenerator } from '../../application/ports/id-generator';
import { PeriodoRepository } from '../../application/ports/periodo.repository';
import { PlantillaRepository } from '../../application/ports/plantilla.repository';
import { Reloj } from '../../application/ports/reloj';
import { UnitOfWork } from '../../application/ports/unit-of-work';

/** Tokens de los puertos de la capa de aplicación (arquitectura §6.4). Los adaptadores se eligen en `app.config.ts`. */
export const PERIODO_REPOSITORY = new InjectionToken<PeriodoRepository>('PeriodoRepository');
export const CATALOGO_REPOSITORY = new InjectionToken<CatalogoRepository>('CatalogoRepository');
export const PLANTILLA_REPOSITORY = new InjectionToken<PlantillaRepository>('PlantillaRepository');
export const RELOJ = new InjectionToken<Reloj>('Reloj');
export const ID_GENERATOR = new InjectionToken<IdGenerator>('IdGenerator');
export const UNIT_OF_WORK = new InjectionToken<UnitOfWork>('UnitOfWork');

export interface Puertos {
  periodos: PeriodoRepository;
  catalogos: CatalogoRepository;
  plantilla: PlantillaRepository;
  reloj: Reloj;
  ids: IdGenerator;
  uow: UnitOfWork;
}

/** Providers que conectan los tokens con las implementaciones elegidas. */
export const proveerPuertos = (puertos: Puertos): Provider[] => [
  { provide: PERIODO_REPOSITORY, useValue: puertos.periodos },
  { provide: CATALOGO_REPOSITORY, useValue: puertos.catalogos },
  { provide: PLANTILLA_REPOSITORY, useValue: puertos.plantilla },
  { provide: RELOJ, useValue: puertos.reloj },
  { provide: ID_GENERATOR, useValue: puertos.ids },
  { provide: UNIT_OF_WORK, useValue: puertos.uow },
];
