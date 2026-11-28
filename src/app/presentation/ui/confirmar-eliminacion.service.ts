import { inject, Injectable } from '@angular/core';
import { AlertController } from '@ionic/angular';

/**
 * Confirmación antes de eliminar un movimiento (diseño funcional §8.1, RN-31):
 * diálogo "¿Eliminar este movimiento?" con **Cancelar** y **Eliminar** (destructivo).
 * En Android, el `ion-alert` se ve como el diálogo del sistema.
 */
@Injectable({ providedIn: 'root' })
export class ConfirmarEliminacionService {
  private readonly alertas = inject(AlertController);

  async confirmar(): Promise<boolean> {
    const dialogo = await this.alertas.create({
      header: '¿Eliminar este movimiento?',
      buttons: [
        { text: 'Cancelar', role: 'cancel' },
        { text: 'Eliminar', role: 'destructive', cssClass: 'boton-destructivo' },
      ],
    });
    await dialogo.present();
    const { role } = await dialogo.onDidDismiss();
    return role === 'destructive';
  }
}
