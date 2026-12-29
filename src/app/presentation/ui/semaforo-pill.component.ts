import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { Semaforo } from '../../domain/calculo/formulas';

/** Etiquetas del semáforo (RN-21, diseño funcional §6.3). */
export const ETIQUETAS_SEMAFORO: Readonly<Record<Semaforo, string>> = {
  ok: 'En ritmo',
  warn: 'Al límite',
  bad: 'Te pasaste',
};

/** Píldora del semáforo: texto y fondo del color del estado (diseño funcional §2.4). Con más fondo, el texto no llega al contraste mínimo. */
@Component({
  selector: 'app-semaforo-pill',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `<span class="pildora" [class]="estado()">{{ etiqueta() }}</span>`,
  styles: `
    .pildora {
      display: inline-block;
      padding: 4px 12px;
      border-radius: 999px;
      font-weight: 700;
      font-size: 0.9rem;
      color: var(--color-semaforo);
      background: color-mix(in srgb, var(--color-semaforo) 10%, transparent);
    }
  `,
})
export class SemaforoPillComponent {
  readonly estado = input.required<Semaforo>();
  /** Texto propio, en lugar de la etiqueta del estado (P10). */
  readonly texto = input<string>();
  protected readonly etiqueta = computed(() => this.texto() ?? ETIQUETAS_SEMAFORO[this.estado()]);
}
