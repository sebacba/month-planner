import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { DiaHistorialDto } from '../../application/dto/historial.dto';
import { FechaPipe } from './fecha.pipe';
import { MontoPipe } from './monto.pipe';
import { ETIQUETAS_SEMAFORO } from './semaforo-pill.component';

/** Tabla día por día del historial (F08), para P10 y P11. */
@Component({
  selector: 'app-tabla-historial',
  imports: [FechaPipe, MontoPipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="lista">
      <table class="tabla">
        <thead>
          <tr>
            <th scope="col">Día</th>
            <th scope="col">Presup.</th>
            <th scope="col">Gasto</th>
            <th scope="col">Saldo</th>
          </tr>
        </thead>
        <tbody>
          @for (d of dias(); track d.fecha.iso) {
            <tr data-testid="historial-dia">
              <td>{{ d.fecha | fecha: 'con-dia' }}</td>
              <td class="monto" data-testid="dia-presupuesto">{{ d.presupuesto | monto }}</td>
              <td class="monto" data-testid="dia-gasto">{{ d.gasto | monto }}</td>
              <td class="monto">
                <span class="punto" aria-hidden="true" [class]="d.semaforo"></span
                ><span class="saldo" data-testid="dia-saldo" [class]="d.semaforo">{{
                  d.saldo | monto
                }}</span>
                <span class="solo-lectores">{{ etiquetas[d.semaforo] }}</span>
              </td>
            </tr>
          }
        </tbody>
      </table>
    </div>
  `,
  styles: `
    /*
     * Las medidas son justas: a 360 px tienen que entrar montos de 8 cifras
     * con signo en las tres columnas, sin partirse ni desplazarse.
     */
    .tabla {
      width: 100%;
      border-collapse: collapse;
      font-size: 0.75rem;
    }

    @media (min-width: 400px) {
      .tabla {
        font-size: 0.85rem;
      }
    }

    .tabla th,
    .tabla td {
      position: relative;
      height: 40px;
      padding: 0 0 0 4px;
      text-align: right;
      white-space: nowrap;
    }

    .tabla th:first-child,
    .tabla td:first-child {
      padding-left: 6px;
      text-align: left;
    }

    .tabla th:last-child,
    .tabla td:last-child {
      padding-right: 6px;
    }

    .tabla th {
      background: color-mix(in srgb, var(--mp-ok) 12%, var(--mp-surface));
      color: var(--mp-muted);
      font-size: 0.72rem;
      font-weight: 600;
      letter-spacing: 0.06em;
      text-transform: uppercase;
    }

    .tabla tbody tr {
      border-top: 1px solid color-mix(in srgb, var(--mp-ok) 22%, transparent);
    }

    .punto {
      display: inline-block;
      width: 7px;
      height: 7px;
      margin-right: 3px;
      border-radius: 50%;
      background: var(--color-semaforo);
      vertical-align: 0.1em;
    }

    .saldo {
      color: var(--color-semaforo);
      font-weight: 700;
    }
  `,
})
export class TablaHistorialComponent {
  readonly dias = input.required<readonly DiaHistorialDto[]>();
  protected readonly etiquetas = ETIQUETAS_SEMAFORO;
}
