const FORMATO_ISO = /^(\d{4})-(\d{2})-(\d{2})$/;

/** Días desde el 01/01/1970 para una fecha del calendario gregoriano (algoritmo de H. Hinnant). */
const diasDesdeEpoch = (anio: number, mes: number, dia: number): number => {
  const a = mes <= 2 ? anio - 1 : anio;
  const era = Math.floor(a / 400);
  const anioDeEra = a - era * 400;
  const diaDelAnio = Math.floor((153 * (mes > 2 ? mes - 3 : mes + 9) + 2) / 5) + dia - 1;
  const diaDeEra =
    anioDeEra * 365 + Math.floor(anioDeEra / 4) - Math.floor(anioDeEra / 100) + diaDelAnio;
  return era * 146_097 + diaDeEra - 719_468;
};

/** Inversa de `diasDesdeEpoch`. */
const partesDesdeEpoch = (dias: number): [number, number, number] => {
  const z = dias + 719_468;
  const era = Math.floor(z / 146_097);
  const diaDeEra = z - era * 146_097;
  const anioDeEra = Math.floor(
    (diaDeEra -
      Math.floor(diaDeEra / 1_460) +
      Math.floor(diaDeEra / 36_524) -
      Math.floor(diaDeEra / 146_096)) /
      365,
  );
  const diaDelAnio =
    diaDeEra - (365 * anioDeEra + Math.floor(anioDeEra / 4) - Math.floor(anioDeEra / 100));
  const mp = Math.floor((5 * diaDelAnio + 2) / 153);
  const dia = diaDelAnio - Math.floor((153 * mp + 2) / 5) + 1;
  const mes = mp < 10 ? mp + 3 : mp - 9;
  const anio = anioDeEra + era * 400 + (mes <= 2 ? 1 : 0);
  return [anio, mes, dia];
};

const dosDigitos = (n: number): string => String(n).padStart(2, '0');

/**
 * Fecha del calendario sin hora ni zona horaria (ADR-05), en formato ISO `YYYY-MM-DD`.
 * Es inmutable y la igualdad es por valor. Nunca se usa `Date` en el dominio.
 */
export class FechaLocal {
  private constructor(
    readonly iso: string,
    private readonly dias: number,
  ) {}

  static de(iso: string): FechaLocal {
    const partes = FORMATO_ISO.exec(iso);
    if (partes === null) {
      throw new RangeError(`Fecha inválida: "${iso}". El formato es AAAA-MM-DD.`);
    }
    return FechaLocal.desdePartes(Number(partes[1]), Number(partes[2]), Number(partes[3]));
  }

  static desdePartes(anio: number, mes: number, dia: number): FechaLocal {
    const enteros = [anio, mes, dia].every(Number.isInteger);
    if (!enteros || mes < 1 || mes > 12 || dia < 1 || dia > FechaLocal.ultimoDiaDelMes(anio, mes)) {
      throw new RangeError(`Fecha inválida: ${anio}-${mes}-${dia}.`);
    }
    return FechaLocal.desdeDias(diasDesdeEpoch(anio, mes, dia));
  }

  /** Cantidad de días del mes (1 a 12) en el año dado. */
  static ultimoDiaDelMes(anio: number, mes: number): number {
    const siguiente =
      mes === 12 ? diasDesdeEpoch(anio + 1, 1, 1) : diasDesdeEpoch(anio, mes + 1, 1);
    return siguiente - diasDesdeEpoch(anio, mes, 1);
  }

  private static desdeDias(dias: number): FechaLocal {
    const [anio, mes, dia] = partesDesdeEpoch(dias);
    return new FechaLocal(
      `${String(anio).padStart(4, '0')}-${dosDigitos(mes)}-${dosDigitos(dia)}`,
      dias,
    );
  }

  get anio(): number {
    return partesDesdeEpoch(this.dias)[0];
  }

  get mes(): number {
    return partesDesdeEpoch(this.dias)[1];
  }

  get dia(): number {
    return partesDesdeEpoch(this.dias)[2];
  }

  sumarDias(dias: number): FechaLocal {
    return FechaLocal.desdeDias(this.dias + dias);
  }

  /** Días desde esta fecha hasta `otra` (negativo si `otra` es anterior). */
  diasHasta(otra: FechaLocal): number {
    return otra.dias - this.dias;
  }

  esAnteriorA(otra: FechaLocal): boolean {
    return this.dias < otra.dias;
  }

  esPosteriorA(otra: FechaLocal): boolean {
    return this.dias > otra.dias;
  }

  equivaleA(otra: FechaLocal): boolean {
    return this.dias === otra.dias;
  }

  /** Fecha corta `dd/mm` (diseño funcional §2.5), usada en el nombre del período (RN-45). */
  ddmm(): string {
    return `${dosDigitos(this.dia)}/${dosDigitos(this.mes)}`;
  }

  /** Día de la semana: 0 = domingo … 6 = sábado. El 01/01/1970 fue jueves. */
  diaDeLaSemana(): number {
    return (((this.dias + 4) % 7) + 7) % 7;
  }
}
