import { ChangeDetectionStrategy, Component } from '@angular/core';
import { IonIcon } from '@ionic/angular';
import { addIcons } from 'ionicons';
import { alertCircleOutline } from 'ionicons/icons';

/**
 * Aviso de carga inicial de los fijos (RN-41, diseño funcional §6.1). Lo comparten Hoy, donde lleva
 * a la pestaña Fijos, y Fijos, donde abre P09: qué hacer al tocarlo lo decide cada pantalla.
 */
@Component({
  selector: 'app-aviso-fijos',
  imports: [IonIcon],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <button type="button" class="aviso informativo">
      <ion-icon name="alert-circle-outline" aria-hidden="true" />
      <span
        ><strong>Cargá tus gastos fijos del mes.</strong> Alquiler, servicios, tarjeta: se
        descuentan antes de calcular cuánto podés gastar por día.</span
      >
    </button>
  `,
  styles: `
    :host {
      display: block;
    }
  `,
})
export class AvisoFijosComponent {
  constructor() {
    addIcons({ alertCircleOutline });
  }
}
