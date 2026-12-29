import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';
import { IonIcon } from '@ionic/angular';
import { addIcons } from 'ionicons';
import { pencil } from 'ionicons/icons';
import { FechaLocal } from '../../domain/shared/fecha-local';
import { FechaPipe } from './fecha.pipe';

/**
 * Encabezado de Hoy y de Historial (diseño funcional §2.1): nombre del período (RN-45), "Día N" y el
 * enlace al fin estimado. Abrir P12 lo decide cada página.
 */
@Component({
  selector: 'app-encabezado-periodo',
  imports: [IonIcon, FechaPipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <header class="encabezado">
      <h1 class="display nombre">{{ nombre() }}</h1>
      <div class="subtitulo">
        <span class="texto-secundario">Día {{ dia() }}</span>
        <button
          type="button"
          class="boton-enlace fin-estimado"
          data-testid="cambiar-fin"
          (click)="cambiarFin.emit()"
        >
          Fin estimado {{ finEstimado() | fecha }}
          <ion-icon name="pencil" aria-hidden="true" />
        </button>
      </div>
    </header>
  `,
  styles: `
    .encabezado {
      margin-bottom: 16px;
    }

    .nombre {
      font-size: 1.9rem;
      line-height: 1.1;
      margin: 8px 0 6px;
    }

    .subtitulo {
      display: flex;
      flex-wrap: wrap;
      gap: 4px 12px;
    }

    .fin-estimado {
      display: inline-flex;
      align-items: center;
      gap: 5px;
    }

    .fin-estimado ion-icon {
      font-size: 0.9em;
    }
  `,
})
export class EncabezadoPeriodoComponent {
  readonly nombre = input.required<string>();
  readonly dia = input.required<number>();
  readonly finEstimado = input.required<FechaLocal>();
  /** Se tocó "Fin estimado dd/mm": la página abre P12. */
  readonly cambiarFin = output<void>();

  constructor() {
    addIcons({ pencil });
  }
}
