import { IdGenerator } from '../../application/ports/id-generator';

/** Identificadores UUID v4 generados por el navegador. */
export class UuidGenerator implements IdGenerator {
  nuevo(): string {
    return crypto.randomUUID();
  }
}
