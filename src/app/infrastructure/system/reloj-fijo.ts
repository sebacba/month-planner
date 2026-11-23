import { Reloj } from '../../application/ports/reloj';
import { FechaLocal } from '../../domain/shared/fecha-local';

/**
 * Reloj con una fecha fija (arquitectura §9.4). Lo usan los tests y, solo en los builds de
 * desarrollo, la fecha simulada `?hoy=AAAA-MM-DD` (ADR-13).
 */
export class RelojFijo implements Reloj {
  private fecha: FechaLocal;
  private instante = 0;

  /**
   * @param ahora De dónde sale `ahora()`. Por defecto, un contador que crece en cada llamada
   * (tests deterministas); la fecha simulada de desarrollo usa la hora real.
   */
  constructor(
    iso: string,
    private readonly ahoraExterno: (() => number) | null = null,
  ) {
    this.fecha = FechaLocal.de(iso);
  }

  hoy(): FechaLocal {
    return this.fecha;
  }

  ahora(): number {
    if (this.ahoraExterno !== null) return this.ahoraExterno();
    this.instante += 1;
    return this.instante;
  }

  avanzar(dias: number): void {
    this.fecha = this.fecha.sumarDias(dias);
  }
}
