import { ChangeDetectionStrategy, Component, inject, OnInit } from '@angular/core';
import { IonContent } from '@ionic/angular';
import { PeriodoStore } from '../../state/periodo.store';
import { EncabezadoPeriodoComponent } from '../../ui/encabezado-periodo.component';
import { FechaPipe } from '../../ui/fecha.pipe';
import { HojasService } from '../../ui/hojas.service';
import { MontoPipe } from '../../ui/monto.pipe';
import { ETIQUETAS_SEMAFORO, SemaforoPillComponent } from '../../ui/semaforo-pill.component';
import { FinEstimadoComponent } from '../fin-estimado/fin-estimado.component';

/**
 * P10 — Historial (F08): cuántos días hubo en cada estado del semáforo (RN-21) y la tabla día por día
 * del período abierto, de hoy al inicio, ya calculada.
 */
@Component({
  selector: 'app-historial-page',
  imports: [IonContent, EncabezadoPeriodoComponent, SemaforoPillComponent, FechaPipe, MontoPipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './historial.page.html',
  styleUrl: './historial.page.scss',
})
export class HistorialPage implements OnInit {
  private readonly store = inject(PeriodoStore);
  private readonly hojas = inject(HojasService);

  protected readonly historial = this.store.historial;
  protected readonly etiquetas = ETIQUETAS_SEMAFORO;

  ngOnInit(): void {
    void this.store.recargarHistorial();
  }

  /** Al volver a la pestaña se recalcula: puede haber cambiado el día. */
  ionViewWillEnter(): void {
    void this.store.recargarHistorial();
  }

  /** P12, desde el encabezado. Al guardar, el store ya recalcula el historial. */
  protected cambiarFin(): void {
    const historial = this.historial();
    if (historial === null) return;
    void this.hojas.abrir(FinEstimadoComponent, {
      hoy: historial.hoy,
      finEstimado: historial.finEstimado,
    });
  }
}
