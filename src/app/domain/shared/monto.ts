/** Tolerancia para aceptar la representación binaria de un monto con 2 decimales (por ejemplo 0,1 + 0,2). */
const TOLERANCIA_CENTAVOS = 1e-6;

/**
 * Importe en centavos enteros (ADR-04): suma y resta exactas, sin `NaN`.
 * Puede ser negativo (por ejemplo, un arrastre). Los montos tienen hasta 2 decimales (visión §3.3).
 */
export class Monto {
  private constructor(readonly centavos: number) {}

  static de(pesos: number): Monto {
    if (!Number.isFinite(pesos)) {
      throw new RangeError(`Monto inválido: ${pesos}.`);
    }
    const centavos = Math.round(pesos * 100);
    if (Math.abs(pesos * 100 - centavos) > TOLERANCIA_CENTAVOS) {
      throw new RangeError(`Monto inválido: ${pesos}. Los montos tienen hasta 2 decimales.`);
    }
    return new Monto(centavos + 0);
  }

  static deCentavos(centavos: number): Monto {
    if (!Number.isInteger(centavos)) {
      throw new RangeError(`Monto inválido: ${centavos} centavos. Tienen que ser enteros.`);
    }
    return new Monto(centavos + 0);
  }

  static cero(): Monto {
    return new Monto(0);
  }

  get pesos(): number {
    return this.centavos / 100;
  }

  sumar(otro: Monto): Monto {
    return new Monto(this.centavos + otro.centavos);
  }

  restar(otro: Monto): Monto {
    return new Monto(this.centavos - otro.centavos);
  }

  esPositivo(): boolean {
    return this.centavos > 0;
  }

  esNegativo(): boolean {
    return this.centavos < 0;
  }

  equivaleA(otro: Monto): boolean {
    return this.centavos === otro.centavos;
  }
}
