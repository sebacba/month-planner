import { ChangeDetectionStrategy, Component, inject, OnInit, signal } from '@angular/core';
import { Router } from '@angular/router';
import { IonButton, IonIcon, ModalController } from '@ionic/angular';
import { addIcons } from 'ionicons';
import { alertCircleOutline } from 'ionicons/icons';
import { DecisionSaldo } from '../../../domain/calculo/formulas';
import { PeriodoStore } from '../../state/periodo.store';
import { FechaPipe } from '../../ui/fecha.pipe';
import { ErroresDelFormulario } from '../../ui/formulario-movimiento';
import { MensajesService } from '../../ui/mensajes.service';
import { MontoPipe } from '../../ui/monto.pipe';

type Campo = 'fijos' | 'confirmacion';

/** Casilla debajo de la que se muestra el error de cada regla. */
const CAMPO_DE_LA_REGLA: Readonly<Record<string, Campo>> = {
  'RN-27': 'fijos',
  'RN-26': 'confirmacion',
};

/**
 * P13 — Cerrar período (hoja inferior, F09, RN-26 a RN-28): advertencia, resumen, gastos por
 * categoría, fijos sin monto real, qué hacer con el resultado y confirmación.
 * Los montos llegan calculados y las validaciones son del dominio; la hoja solo ubica los mensajes.
 */
@Component({
  selector: 'app-cierre',
  imports: [IonButton, IonIcon, FechaPipe, MontoPipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  // La hoja es larga: sin esta clase, al volver hacia arriba con el dedo Ionic la baja y se puede cerrar.
  host: { class: 'ion-content-scroll-host' },
  templateUrl: './cierre.component.html',
  styleUrls: ['../../ui/cuenta.scss', '../../ui/casilla.scss', './cierre.component.scss'],
})
export class CierreComponent implements OnInit {
  private readonly store = inject(PeriodoStore);
  private readonly mensajes = inject(MensajesService);
  private readonly router = inject(Router);
  // "modal" es una propiedad reservada por Ionic en los componentes que abre como hoja.
  private readonly modales = inject(ModalController);

  protected readonly resumen = this.store.resumenCierre;
  protected readonly decision = signal<DecisionSaldo>('arrastrar');
  protected readonly fijosAlEstimado = signal(false);
  protected readonly confirmado = signal(false);
  protected readonly form = new ErroresDelFormulario<Campo>(CAMPO_DE_LA_REGLA);
  protected readonly errores = this.form.errores;
  protected readonly guardando = signal(false);

  constructor() {
    addIcons({ alertCircleOutline });
  }

  ngOnInit(): void {
    void this.store.recargarResumenCierre();
  }

  protected nombres(fijos: readonly { readonly concepto: string }[]): string {
    return fijos.map((f) => f.concepto).join(', ');
  }

  /** N5: lo elegido no se guarda; al volver a abrir la hoja, empieza de cero. */
  protected async resolverEnFijos(): Promise<void> {
    await this.modales.dismiss(false);
    await this.router.navigateByUrl('/fijos');
  }

  /** N7: el «Deshacer» que esté a la vista se va con el cierre. `replaceUrl`: Atrás no vuelve (RN-44). */
  protected async cerrar(): Promise<void> {
    this.guardando.set(true);
    try {
      await this.store.cerrarPeriodo({
        decision: this.decision(),
        fijosAlEstimado: this.fijosAlEstimado(),
        confirmado: this.confirmado(),
      });
      await this.mensajes.descartar();
      await this.modales.dismiss(true);
      await this.router.navigateByUrl('/cierre', { replaceUrl: true });
    } catch (error) {
      this.form.mostrar(error);
    } finally {
      this.guardando.set(false);
    }
  }
}
