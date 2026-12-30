import { inject, Injectable, Type } from '@angular/core';
import { ModalController } from '@ionic/angular';

/**
 * Abre los formularios y detalles como hojas inferiores (diseño funcional §2.1): se cierran tocando afuera,
 * deslizando hacia abajo o con el botón Atrás. Devuelve `true` si la hoja se cerró después de guardar.
 * Hay una sola hoja a la vez: si ya hay una abierta o abriéndose (doble clic), la apertura se descarta
 * y devuelve `false`.
 */
@Injectable({ providedIn: 'root' })
export class HojasService {
  private readonly modales = inject(ModalController);
  private ocupado = false;

  async abrir(componente: Type<unknown>, datos: Record<string, unknown>): Promise<boolean> {
    if (this.ocupado) return false;
    this.ocupado = true;
    try {
      const hoja = await this.modales.create({
        component: componente,
        componentProps: datos,
        cssClass: 'hoja-inferior',
        breakpoints: [0, 1],
        initialBreakpoint: 1,
        handle: true,
      });
      // Antes de mostrarla: si se cierra mientras se abre, el aviso no se pierde y se libera el lugar.
      const cierre = hoja.onWillDismiss<boolean>();
      await hoja.present();
      const { data } = await cierre;
      return data === true;
    } finally {
      this.ocupado = false;
    }
  }
}
