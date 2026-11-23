import { inject, Injectable, Type } from '@angular/core';
import { ModalController } from '@ionic/angular';

/**
 * Abre los formularios y detalles como hojas inferiores (diseño funcional §2.1): se cierran tocando afuera,
 * deslizando hacia abajo o con el botón Atrás. Devuelve `true` si la hoja se cerró después de guardar.
 */
@Injectable({ providedIn: 'root' })
export class HojasService {
  private readonly modales = inject(ModalController);

  async abrir(componente: Type<unknown>, datos: Record<string, unknown>): Promise<boolean> {
    const hoja = await this.modales.create({
      component: componente,
      componentProps: datos,
      cssClass: 'hoja-inferior',
      breakpoints: [0, 1],
      initialBreakpoint: 1,
      handle: true,
    });
    await hoja.present();
    const { data } = await hoja.onWillDismiss<boolean>();
    return data === true;
  }
}
