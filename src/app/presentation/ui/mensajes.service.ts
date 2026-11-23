import { inject, Injectable } from '@angular/core';
import { ToastController } from '@ionic/angular';

/** Mensajes temporales (toasts) del catálogo del diseño funcional §2.4. */
@Injectable({ providedIn: 'root' })
export class MensajesService {
  private readonly toasts = inject(ToastController);

  async mostrar(texto: string): Promise<void> {
    const toast = await this.toasts.create({
      message: texto,
      duration: 2500,
      position: 'bottom',
      cssClass: 'mensaje-temporal',
    });
    await toast.present();
  }
}
