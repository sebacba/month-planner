import { ChangeDetectionStrategy, Component, computed, inject, OnInit } from '@angular/core';
import { IonButton, IonContent, IonIcon } from '@ionic/angular';
import { addIcons } from 'ionicons';
import { alertCircleOutline } from 'ionicons/icons';
import { PeriodoStore } from '../../state/periodo.store';
import { FechaPipe } from '../../ui/fecha.pipe';
import { HojasService } from '../../ui/hojas.service';
import { MontoPipe } from '../../ui/monto.pipe';
import { SemaforoPillComponent } from '../../ui/semaforo-pill.component';
import { IngresoFormComponent } from '../ingreso/ingreso-form.component';
import { DesgloseSheetComponent } from './desglose-sheet.component';

/**
 * P02 — Hoy (F07), versión de la iteración 1: encabezado, «+ Ingreso», aviso de ingresos (RN-41),
 * tarjeta principal (oculta sin ingresos, O3), disponible del período y días restantes.
 */
@Component({
  selector: 'app-hoy-page',
  imports: [IonContent, IonButton, IonIcon, MontoPipe, FechaPipe, SemaforoPillComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './hoy.page.html',
  styleUrl: './hoy.page.scss',
})
export class HoyPage implements OnInit {
  private readonly store = inject(PeriodoStore);
  private readonly hojas = inject(HojasService);

  protected readonly panel = this.store.panel;
  /** Ancho de la barra: lo gastado sobre el presupuesto de hoy, que ya viene calculado (0 a 1). */
  protected readonly porcentaje = computed(() =>
    Math.round((this.panel()?.dia.progreso ?? 0) * 100),
  );

  constructor() {
    addIcons({ alertCircleOutline });
  }

  ngOnInit(): void {
    void this.store.recargarPanel();
  }

  /** Al volver a la pestaña se recalcula: puede haber cambiado el día. */
  ionViewWillEnter(): void {
    void this.store.recargarPanel();
  }

  protected async nuevoIngreso(): Promise<void> {
    const panel = this.panel();
    if (panel === null) return;
    const guardado = await this.hojas.abrir(IngresoFormComponent, {
      inicio: panel.inicio,
      hoy: panel.hoy,
    });
    if (guardado) await this.store.recargarPanel();
  }

  protected verDesglose(): void {
    const panel = this.panel();
    if (panel === null) return;
    void this.hojas.abrir(DesgloseSheetComponent, {
      dia: panel.dia,
      finEstimado: panel.finEstimado,
    });
  }
}
