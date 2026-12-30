import { inject, Injectable } from '@angular/core';
import { ToastController } from '@ionic/angular';

/** Duración del mensaje con «Deshacer» (RN-31), como en el prototipo. */
const DURACION_CON_DESHACER = 6000;

/** Id de la barra de pestañas (shell), sobre la que se ubican los mensajes. */
export const ID_BARRA_PESTANAS = 'barra-pestanas';

/** Mensajes temporales (toasts) del catálogo del diseño funcional §2.4. */
@Injectable({ providedIn: 'root' })
export class MensajesService {
  private readonly toasts = inject(ToastController);
  /** Mensajes con «Deshacer» a la vista: puede haber más de uno. */
  private readonly conDeshacer = new Set<HTMLIonToastElement>();

  async mostrar(texto: string): Promise<void> {
    const toast = await this.toasts.create({
      message: texto,
      duration: 2500,
      position: 'bottom',
      ...sobreLaBarraDePestanas(),
      cssClass: 'mensaje-temporal',
    });
    await toast.present();
  }

  /**
   * RN-31: mensaje con «Deshacer». Devuelve `true` si el usuario lo tocó antes de que se vaya.
   * La respuesta llega en el momento del toque, sin esperar a que termine la animación de salida.
   */
  async mostrarConDeshacer(texto: string): Promise<boolean> {
    let responder!: (deshacer: boolean) => void;
    const respuesta = new Promise<boolean>((resolver) => (responder = resolver));
    const toast = await this.toasts.create({
      message: texto,
      duration: DURACION_CON_DESHACER,
      position: 'bottom',
      ...sobreLaBarraDePestanas(),
      cssClass: 'mensaje-temporal',
      buttons: [{ text: 'Deshacer', role: 'deshacer', handler: () => responder(true) }],
    });
    this.conDeshacer.add(toast);
    await toast.present();
    // Si se va solo (o lo cierra otra cosa), no se deshace. Si ya se tocó, esto no cambia nada.
    void toast.onDidDismiss().then(() => {
      this.conDeshacer.delete(toast);
      responder(false);
    });
    return respuesta;
  }

  /** N7: cierra todos los mensajes con «Deshacer» que estén a la vista, sin deshacer. */
  async descartar(): Promise<void> {
    await Promise.all([...this.conDeshacer].map((toast) => toast.dismiss()));
  }
}

/**
 * Ubica el mensaje encima de la barra de pestañas, si está en pantalla. Se pasa el elemento y no
 * el id porque Ionic avisa en la consola cuando el id no existe (P01 no tiene barra).
 */
const sobreLaBarraDePestanas = (): { positionAnchor?: HTMLElement } => {
  const barra = document.getElementById(ID_BARRA_PESTANAS);
  return barra ? { positionAnchor: barra } : {};
};
