import { Periodo } from '../periodo/periodo';
import { FechaLocal } from '../shared/fecha-local';
import { CausaDisponibleNegativo, Formulas, Semaforo, TerminosDia } from './formulas';

/** Resultado del cálculo de un día, con todos los términos del desglose (P03). Montos en centavos. */
export interface DiaPresupuesto {
  readonly fecha: FechaLocal;
  /** "Día N" del encabezado (P02). */
  readonly diaDelPeriodo: number;
  readonly arrastre: number;
  readonly ingresos: number;
  readonly fijosComprometidos: number;
  readonly gastosPrevios: number;
  readonly gastoDelDia: number;
  readonly diasRestantes: number;
  readonly disponibleInicio: number;
  readonly presupuesto: number;
  readonly saldo: number;
  /** "Te pasaste $X": lo gastado por encima del presupuesto del día (0 si no se pasó). */
  readonly excedido: number;
  readonly disponiblePeriodo: number;
  readonly progreso: number;
  readonly semaforo: Semaforo;
  readonly causa: CausaDisponibleNegativo | null;
}

const centavos = (movimientos: readonly { monto: { centavos: number } }[]): number =>
  Formulas.suma(movimientos.map((m) => m.monto.centavos));

/**
 * Servicio de dominio (RN-17 a RN-22): junta los términos de cada día desde el `Periodo`
 * y arma el `DiaPresupuesto` llamando a `Formulas`. No hace cuentas propias.
 */
export const CalculadoraPresupuesto = {
  calcularDia(p: Periodo, d: FechaLocal): DiaPresupuesto {
    const t: TerminosDia = {
      arrastre: p.arrastre.centavos,
      ingresos: centavos(p.ingresosHasta(d)),
      fijos: Formulas.fijosComprometidos(
        p.fijos.map((f) => f.comoTerminos()),
        d,
      ),
      gastosPrevios: centavos(p.gastosAntesDe(d)),
      gastoDelDia: centavos(p.gastosDel(d)),
    };
    const diasRestantes = Formulas.diasRestantes(d, p.finEstimado);
    const disponibleInicio = Formulas.disponibleInicio(t);
    const presupuesto = Formulas.presupuestoDia(disponibleInicio, diasRestantes);
    const saldo = Formulas.saldoDia(presupuesto, t.gastoDelDia);
    return {
      fecha: d,
      diaDelPeriodo: Formulas.diaDelPeriodo(p.inicio, d),
      arrastre: t.arrastre,
      ingresos: t.ingresos,
      fijosComprometidos: t.fijos,
      gastosPrevios: t.gastosPrevios,
      gastoDelDia: t.gastoDelDia,
      diasRestantes,
      disponibleInicio,
      presupuesto,
      saldo,
      excedido: Formulas.excedidoDia(saldo),
      disponiblePeriodo: Formulas.disponiblePeriodo(t),
      progreso: Formulas.progresoDia(t.gastoDelDia, presupuesto),
      semaforo: Formulas.semaforo(saldo, presupuesto),
      causa: Formulas.causaDisponibleNegativo(t),
    };
  },

  /** F08: un día por fila, desde el inicio del período hasta `hasta`, incluidos los días sin gastos. */
  calcularRango(p: Periodo, hasta: FechaLocal): DiaPresupuesto[] {
    const dias: DiaPresupuesto[] = [];
    for (let d = p.inicio; !d.esPosteriorA(hasta); d = d.sumarDias(1)) {
      dias.push(CalculadoraPresupuesto.calcularDia(p, d));
    }
    return dias;
  },
};
