import { PeriodoRepository } from '../../../application/ports/periodo.repository';
import { Periodo } from '../../../domain/periodo/periodo';
import { aRegistro, desdeRegistro, RegistroPeriodoCompleto } from '../periodo.registro';
import { porOrdenDeCierre } from '../orden';

/**
 * Repositorio en memoria para tests y desarrollo. Guarda copias planas del agregado,
 * así que lo recuperado nunca comparte objetos con lo guardado.
 */
export class InMemoryPeriodoRepository implements PeriodoRepository {
  private readonly registros = new Map<string, RegistroPeriodoCompleto>();

  async abierto(): Promise<Periodo | null> {
    const registro = [...this.registros.values()].find((r) => r.periodo.estado === 'abierto');
    return registro === undefined ? null : desdeRegistro(structuredClone(registro));
  }

  async porId(id: string): Promise<Periodo | null> {
    const registro = this.registros.get(id);
    return registro === undefined ? null : desdeRegistro(structuredClone(registro));
  }

  async todos(): Promise<Periodo[]> {
    return [...this.registros.values()].map((r) => desdeRegistro(structuredClone(r)));
  }

  async cerrados(): Promise<Periodo[]> {
    return [...this.registros.values()]
      .filter((r) => r.periodo.estado === 'cerrado')
      .sort((a, b) => porOrdenDeCierre(a.periodo, b.periodo))
      .map((r) => desdeRegistro(structuredClone(r)));
  }

  async guardar(periodo: Periodo): Promise<void> {
    const registro = aRegistro(periodo);
    const otroAbierto = [...this.registros.values()].some(
      (r) => r.periodo.estado === 'abierto' && r.periodo.id !== periodo.id,
    );
    if (registro.periodo.estado === 'abierto' && otroAbierto) {
      throw new Error('RN-02: ya hay otro período abierto.');
    }
    this.registros.set(periodo.id, structuredClone(registro));
  }
}
