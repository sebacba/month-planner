import { ChangeDetectionStrategy, Component } from '@angular/core';
import { IonIcon, IonLabel, IonTabBar, IonTabButton, IonTabs } from '@ionic/angular';
import { addIcons } from 'ionicons';
import { ID_BARRA_PESTANAS } from '../ui/mensajes.service';
import { barChartOutline, repeatOutline, swapVerticalOutline, todayOutline } from 'ionicons/icons';

interface Pestana {
  readonly ruta: string;
  readonly nombre: string;
  readonly icono: string;
}

/** Barra inferior con las cuatro pestañas (diseño funcional §2.1). */
@Component({
  selector: 'app-tabs',
  imports: [IonTabs, IonTabBar, IonTabButton, IonIcon, IonLabel],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <ion-tabs>
      <ion-tab-bar slot="bottom" [id]="idBarra">
        @for (pestana of pestanas; track pestana.ruta) {
          <ion-tab-button [tab]="pestana.ruta">
            <ion-icon [name]="pestana.icono" aria-hidden="true" />
            <ion-label>{{ pestana.nombre }}</ion-label>
          </ion-tab-button>
        }
      </ion-tab-bar>
    </ion-tabs>
  `,
})
export class TabsPage {
  protected readonly idBarra = ID_BARRA_PESTANAS;
  protected readonly pestanas: readonly Pestana[] = [
    { ruta: 'hoy', nombre: 'Hoy', icono: 'today-outline' },
    { ruta: 'movimientos', nombre: 'Movimientos', icono: 'swap-vertical-outline' },
    { ruta: 'fijos', nombre: 'Fijos', icono: 'repeat-outline' },
    { ruta: 'historial', nombre: 'Historial', icono: 'bar-chart-outline' },
  ];

  constructor() {
    addIcons({ todayOutline, swapVerticalOutline, repeatOutline, barChartOutline });
  }
}
