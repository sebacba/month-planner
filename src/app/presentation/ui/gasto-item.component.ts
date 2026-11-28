import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';
import { GastoDto } from '../../application/dto/gasto.dto';
import { MontoPipe } from './monto.pipe';

/**
 * Fila de un gasto en las listas de Hoy y Movimientos (P02, P06): inicial de la categoría,
 * concepto (o la categoría si no tiene, RN-29) y monto. Tocarla abre la edición.
 */
@Component({
  selector: 'app-gasto-item',
  imports: [MontoPipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @let g = gasto();
    <button type="button" class="fila-gasto" data-testid="gasto-item" (click)="elegir.emit(g)">
      <span class="inicial" aria-hidden="true">{{ g.categoria.charAt(0) }}</span>
      <span class="textos">
        <span class="titulo">{{ g.concepto ?? g.categoria }}</span>
        <small class="texto-secundario">{{
          g.concepto === null ? 'Sin concepto' : g.categoria
        }}</small>
      </span>
      <strong class="monto">{{ g.monto | monto }}</strong>
    </button>
  `,
  styles: `
    :host {
      display: block;
    }

    :host + :host .fila-gasto {
      border-top: 1px solid color-mix(in srgb, var(--mp-ok) 22%, transparent);
    }

    .fila-gasto {
      display: flex;
      align-items: center;
      gap: 12px;
      width: 100%;
      min-height: 60px;
      padding: 10px 14px;
      border: 0;
      background: none;
      color: var(--mp-ink);
      font: inherit;
      text-align: left;
      cursor: pointer;
    }

    .inicial {
      flex: none;
      display: grid;
      place-items: center;
      width: 36px;
      height: 36px;
      border-radius: 12px;
      background: color-mix(in srgb, var(--mp-brand) 14%, var(--mp-surface));
      color: var(--mp-brand);
      font-weight: 700;
    }

    .textos {
      flex: 1;
      min-width: 0;
      display: flex;
      flex-direction: column;
    }

    .titulo {
      font-weight: 600;
      overflow-wrap: anywhere;
    }

    .monto {
      white-space: nowrap;
    }
  `,
})
export class GastoItemComponent {
  readonly gasto = input.required<GastoDto>();
  readonly elegir = output<GastoDto>();
}
