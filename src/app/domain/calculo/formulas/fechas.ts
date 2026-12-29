import { FechaLocal } from '../../shared/fecha-local';

export const FormulasFechas = {
  /**
   * RN-42: el día anterior al mismo día del mes siguiente (01/11 → 30/11, 15/11 → 14/12).
   * Si ese día no existe en el mes siguiente, se toma el último día de ese mes y se resta uno (31/01 → 27/02).
   */
  finEstimadoPorDefecto(inicio: FechaLocal): FechaLocal {
    const anio = inicio.mes === 12 ? inicio.anio + 1 : inicio.anio;
    const mes = inicio.mes === 12 ? 1 : inicio.mes + 1;
    const dia = Math.min(inicio.dia, FechaLocal.ultimoDiaDelMes(anio, mes));
    return FechaLocal.desdePartes(anio, mes, dia).sumarDias(-1);
  },

  /** "Día N" del encabezado (P02): el día de inicio es el día 1. */
  diaDelPeriodo: (inicio: FechaLocal, d: FechaLocal): number => inicio.diasHasta(d) + 1,

  /** RN-42: hoy es posterior al fin estimado. El último día todavía no pasó. */
  pasoFinEstimado: (hoy: FechaLocal, finEstimado: FechaLocal): boolean =>
    hoy.esPosteriorA(finEstimado),
};
