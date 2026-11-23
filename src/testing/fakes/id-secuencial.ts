import { IdGenerator } from '../../app/application/ports/id-generator';

/** IDs predecibles para los tests: `id-1`, `id-2`… (arquitectura §9.4). */
export class IdSecuencial implements IdGenerator {
  private siguiente = 1;

  constructor(private readonly prefijo = 'id') {}

  nuevo(): string {
    return `${this.prefijo}-${this.siguiente++}`;
  }
}
