import { ChangeDetectionStrategy, Component, inject, input } from '@angular/core';
import { IonButton, ModalController } from '@ionic/angular';
import { DiaPresupuesto } from '../../../domain/calculo/calculadora-presupuesto';
import { FechaLocal } from '../../../domain/shared/fecha-local';
import { FechaPipe } from '../../ui/fecha.pipe';
import { MontoPipe } from '../../ui/monto.pipe';

/** P03 — Cómo se calcula hoy (principio P3, RN-19, RN-20). Solo muestra valores ya calculados. */
@Component({
  selector: 'app-desglose-sheet',
  imports: [IonButton, MontoPipe, FechaPipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="hoja">
      <h2 class="display titulo-hoja">Cómo se calcula hoy</h2>
      <table class="desglose monto">
        <tbody>
          <tr>
            <td class="operador"></td>
            <td>Arrastre del período anterior</td>
            <td class="valor">{{ dia().arrastre | monto }}</td>
          </tr>
          <tr>
            <td class="operador">+</td>
            <td>Ingresos hasta hoy</td>
            <td class="valor">{{ dia().ingresos | monto }}</td>
          </tr>
          <tr>
            <td class="operador">−</td>
            <td>Gastos fijos comprometidos</td>
            <td class="valor">{{ dia().fijosComprometidos | monto }}</td>
          </tr>
          <tr>
            <td class="operador">−</td>
            <td>Gastos de días anteriores</td>
            <td class="valor">{{ dia().gastosPrevios | monto }}</td>
          </tr>
          <tr class="subtotal">
            <td class="operador">=</td>
            <td>Disponible al empezar el día</td>
            <td class="valor">{{ dia().disponibleInicio | monto }}</td>
          </tr>
          <tr>
            <td class="operador">÷</td>
            <td>Días hasta el fin estimado ({{ finEstimado() | fecha }}, incluye hoy)</td>
            <td class="valor">{{ dia().diasRestantes }}</td>
          </tr>
          <tr class="subtotal">
            <td class="operador">=</td>
            <td>Presupuesto de hoy</td>
            <td class="valor">{{ dia().presupuesto | monto }}</td>
          </tr>
          <tr>
            <td class="operador">−</td>
            <td>Gastado hoy</td>
            <td class="valor">{{ dia().gastoDelDia | monto }}</td>
          </tr>
          <tr class="subtotal total">
            <td class="operador">=</td>
            <td>Hoy podés gastar</td>
            <td class="valor">
              <span [class]="dia().semaforo">{{ dia().saldo | monto }}</span>
            </td>
          </tr>
        </tbody>
      </table>
      <p class="nota texto-secundario">
        Los fijos pendientes cuentan por su monto estimado y los pagados por su monto real desde la
        fecha de pago. Lo que sobra o falta hoy se reparte entre los días que quedan.
      </p>
      <ion-button expand="block" fill="clear" class="secundario" (click)="cerrar()">
        Entendido
      </ion-button>
    </div>
  `,
  styles: `
    .desglose {
      width: 100%;
      border-collapse: collapse;
      font-size: 1rem;
    }
    td {
      padding: 6px 4px;
      vertical-align: top;
    }
    .operador {
      width: 1.5rem;
      color: var(--mp-muted);
      text-align: center;
    }
    .valor {
      text-align: right;
      white-space: nowrap;
    }
    .subtotal td {
      border-top: 1px solid color-mix(in srgb, var(--mp-ok) 25%, transparent);
      font-weight: 700;
      padding-top: 10px;
    }
    .total .valor span {
      color: var(--color-semaforo);
    }
  `,
})
export class DesgloseSheetComponent {
  // "modal" es una propiedad reservada por Ionic en los componentes que abre como hoja.
  private readonly modales = inject(ModalController);

  readonly dia = input.required<DiaPresupuesto>();
  readonly finEstimado = input.required<FechaLocal>();

  protected cerrar(): void {
    void this.modales.dismiss();
  }
}
