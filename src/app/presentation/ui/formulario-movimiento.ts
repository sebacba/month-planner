import { signal } from '@angular/core';
import { ReglaNegocioError } from '../../domain/shared/regla-negocio.error';
import { Deshacer } from '../state/periodo.store';

/**
 * Errores de una hoja de movimiento (P04, P05): cada mensaje del dominio va debajo de su campo.
 * Las validaciones son las del dominio; la hoja solo las ubica.
 */
export class ErroresDelFormulario<C extends string> {
  private readonly _errores = signal<Partial<Record<C | 'general', string>>>({});
  readonly errores = this._errores.asReadonly();

  constructor(private readonly campoDeLaRegla: Readonly<Record<string, C>>) {}

  /** Muestra el error en su campo. Los errores que no son de negocio se propagan. */
  mostrar(error: unknown): void {
    if (!(error instanceof ReglaNegocioError)) throw error;
    const campo = this.campoDeLaRegla[error.codigo] ?? 'general';
    this._errores.set({ [campo]: error.message } as Partial<Record<C | 'general', string>>);
  }

  /** Error que detecta la hoja antes de llamar al dominio (por ejemplo, una fecha incompleta). */
  marcar(campo: C, mensaje: string): void {
    this._errores.set({ [campo]: mensaje } as Partial<Record<C | 'general', string>>);
  }

  limpiar(campo: C): void {
    if (this._errores()[campo] === undefined) return;
    this._errores.update((errores) => {
      const resto = { ...errores };
      delete resto[campo];
      return resto;
    });
  }
}

/** Fecha completa del selector (`AAAA-MM-DD`). */
export const esFechaCompleta = (valor: string): boolean => /^\d{4}-\d{2}-\d{2}$/.test(valor);

/** Texto de un `<input>` a partir de su evento. */
export const textoDelEvento = (evento: Event): string => (evento.target as HTMLInputElement).value;

/** Mensaje de fecha fuera de rango (diseño funcional §6.2). */
export const mensajeDeRango = (
  inicio: { ddmm(): string },
  hoy: { ddmm(): string },
  campo = 'La fecha',
): string => `${campo} tiene que estar entre el ${inicio.ddmm()} y el ${hoy.ddmm()}.`;

export interface PasosEliminacion {
  confirmar: () => Promise<boolean>;
  eliminar: () => Promise<Deshacer>;
  cerrarHoja: () => Promise<unknown>;
  ofrecerDeshacer: () => Promise<boolean>;
}

/**
 * RN-31: pide confirmación, elimina, cierra la hoja y ofrece «Deshacer» en el mensaje.
 * Si el usuario cancela, no pasa nada.
 */
export const eliminarConDeshacer = async (pasos: PasosEliminacion): Promise<void> => {
  if (!(await pasos.confirmar())) return;
  const deshacer = await pasos.eliminar();
  await pasos.cerrarHoja();
  if (await pasos.ofrecerDeshacer()) await deshacer();
};
