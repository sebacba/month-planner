import { ChangeDetectionStrategy, Component, model } from '@angular/core';
import { Categoria, CATEGORIAS } from '../../domain/catalogo/categoria';

/**
 * Chips de categoría (diseño funcional §2.4): la lista cerrada de F06 (RN-32), con la elegida en naranja.
 * No hay forma de crear, renombrar ni borrar categorías.
 */
@Component({
  selector: 'app-categoria-chips',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <span class="etiqueta" id="categoria-etiqueta">Categoría</span>
    <div class="chips" role="group" aria-labelledby="categoria-etiqueta">
      @for (categoria of categorias; track categoria) {
        <button
          type="button"
          class="chip"
          [attr.aria-pressed]="categoria === seleccionada()"
          (click)="seleccionada.set(categoria)"
        >
          {{ categoria }}
        </button>
      }
    </div>
  `,
  styles: `
    .chips {
      display: flex;
      flex-wrap: wrap;
      gap: 8px;
    }

    .chip {
      min-height: 40px;
      padding: 8px 14px;
      border-radius: 999px;
      border: 1.5px solid color-mix(in srgb, var(--mp-ok) 22%, transparent);
      background: var(--mp-surface);
      color: var(--mp-ink);
      font: inherit;
      font-size: 0.95rem;
      cursor: pointer;
    }

    .chip[aria-pressed='true'] {
      background: var(--mp-brand);
      border-color: var(--mp-brand);
      color: var(--ion-color-primary-contrast);
      font-weight: 600;
    }
  `,
})
export class CategoriaChipsComponent {
  readonly seleccionada = model.required<Categoria>();
  protected readonly categorias = CATEGORIAS;
}
