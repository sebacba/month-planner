import { ChangeDetectionStrategy, Component, inject, OnInit } from '@angular/core';
import { IonButton, IonContent, IonIcon } from '@ionic/angular';
import { addIcons } from 'ionicons';
import { checkmarkCircleOutline } from 'ionicons/icons';
import { DecisionSaldo } from '../../../domain/calculo/formulas';
import { PeriodoStore } from '../../state/periodo.store';
import { ConteoSemaforoComponent } from '../../ui/conteo-semaforo.component';
import { EncabezadoPeriodoComponent } from '../../ui/encabezado-periodo.component';
import { HojasService } from '../../ui/hojas.service';
import { MontoPipe } from '../../ui/monto.pipe';
import { TablaHistorialComponent } from '../../ui/tabla-historial.component';
import { CierreComponent } from '../cierre/cierre.component';
import { FinEstimadoComponent } from '../fin-estimado/fin-estimado.component';
import { PeriodoCerradoComponent } from './periodo-cerrado.component';

/** Qué se hizo con el saldo de un período cerrado (RN-28). */
const DECISIONES: Readonly<Record<DecisionSaldo, string>> = {
  arrastrar: 'Saldo arrastrado',
  descartar: 'Saldo descartado',
};

/**
 * P10 — Historial (F08): cuántos días hubo en cada estado del semáforo (RN-21) y la tabla día por día
 * del período abierto, de hoy al inicio, ya calculada. Debajo, cerrar el período (F09) y los períodos
 * cerrados, del último al primero.
 */
@Component({
  selector: 'app-historial-page',
  imports: [
    IonContent,
    IonButton,
    IonIcon,
    EncabezadoPeriodoComponent,
    ConteoSemaforoComponent,
    TablaHistorialComponent,
    MontoPipe,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './historial.page.html',
  styleUrl: './historial.page.scss',
})
export class HistorialPage implements OnInit {
  private readonly store = inject(PeriodoStore);
  private readonly hojas = inject(HojasService);

  protected readonly historial = this.store.historial;
  protected readonly decisiones = DECISIONES;

  constructor() {
    addIcons({ checkmarkCircleOutline });
  }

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

  /** P13. La hoja navega sola al cerrar o al ir a Fijos. */
  protected cerrarPeriodo(): void {
    void this.hojas.abrir(CierreComponent, {});
  }

  /** P11, de solo lectura (RN-05). */
  protected verCerrado(id: string): void {
    void this.hojas.abrir(PeriodoCerradoComponent, { id });
  }
}
