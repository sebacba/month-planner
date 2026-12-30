import { ChangeDetectionStrategy, Component, computed, inject, OnInit } from '@angular/core';
import { Router } from '@angular/router';
import { IonButton, IonContent, IonIcon } from '@ionic/angular';
import { addIcons } from 'ionicons';
import { alertCircleOutline } from 'ionicons/icons';
import { GastoDto } from '../../../application/dto/gasto.dto';
import { CausaDisponibleNegativo } from '../../../domain/calculo/formulas';
import { PeriodoStore } from '../../state/periodo.store';
import { AvisoFijosComponent } from '../../ui/aviso-fijos.component';
import { EncabezadoPeriodoComponent } from '../../ui/encabezado-periodo.component';
import { FechaPipe } from '../../ui/fecha.pipe';
import { GastoItemComponent } from '../../ui/gasto-item.component';
import { HojasService } from '../../ui/hojas.service';
import { MontoPipe } from '../../ui/monto.pipe';
import { ETIQUETAS_SEMAFORO, SemaforoPillComponent } from '../../ui/semaforo-pill.component';
import { CierreComponent } from '../cierre/cierre.component';
import { FinEstimadoComponent } from '../fin-estimado/fin-estimado.component';
import { GastoFormComponent } from '../gasto/gasto-form.component';
import { IngresoFormComponent } from '../ingreso/ingreso-form.component';
import { DesgloseSheetComponent } from './desglose-sheet.component';

/** Texto de la alerta de RN-22 según su causa (diseño funcional §6.1). */
const CAUSAS: Readonly<Record<CausaDisponibleNegativo, string>> = {
  'fijos-superan-ingresos': 'Tus gastos fijos superan tus ingresos.',
  'ritmo-de-gasto': 'Superaste el ritmo de gasto del período.',
};

/**
 * P02 — Hoy (F07): encabezado, «+ Ingreso» y «+ Gasto», alerta de disponible negativo (RN-22)
 * o aviso de ingresos, aviso de fijos (RN-41) y de fin estimado vencido (RN-42), tarjeta principal
 * y últimos días (ocultos sin ingresos, O3), disponible del período, días restantes, gastos de hoy
 * y «Cerrar período» (F09).
 */
@Component({
  selector: 'app-hoy-page',
  imports: [
    IonContent,
    IonButton,
    IonIcon,
    MontoPipe,
    FechaPipe,
    SemaforoPillComponent,
    GastoItemComponent,
    AvisoFijosComponent,
    EncabezadoPeriodoComponent,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './hoy.page.html',
  styleUrl: './hoy.page.scss',
})
export class HoyPage implements OnInit {
  private readonly store = inject(PeriodoStore);
  private readonly hojas = inject(HojasService);
  private readonly router = inject(Router);

  protected readonly panel = this.store.panel;
  protected readonly etiquetas = ETIQUETAS_SEMAFORO;
  protected readonly causas = CAUSAS;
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

  /** RN-41: en Hoy, el aviso de fijos lleva a la pestaña Fijos. */
  protected irAFijos(): void {
    void this.router.navigateByUrl('/fijos');
  }

  /** F08: "Historial ›" de los últimos días. */
  protected irAHistorial(): void {
    void this.router.navigateByUrl('/historial');
  }

  protected async nuevoGasto(): Promise<void> {
    const panel = this.panel();
    if (panel === null) return;
    const guardado = await this.hojas.abrir(GastoFormComponent, {
      inicio: panel.inicio,
      hoy: panel.hoy,
    });
    if (guardado) await this.store.recargarPanel();
  }

  /** P05 en edición, desde la lista de gastos de hoy. */
  protected async editarGasto(gasto: GastoDto): Promise<void> {
    const panel = this.panel();
    if (panel === null) return;
    const guardado = await this.hojas.abrir(GastoFormComponent, {
      inicio: panel.inicio,
      hoy: panel.hoy,
      gasto,
    });
    if (guardado) await this.store.recargarPanel();
  }

  /** P12, desde el encabezado o desde el aviso. Al guardar, el store ya recalcula el panel. */
  protected cambiarFin(): void {
    const panel = this.panel();
    if (panel === null) return;
    void this.hojas.abrir(FinEstimadoComponent, {
      hoy: panel.hoy,
      finEstimado: panel.finEstimado,
    });
  }

  /** F09: abre P13. La hoja navega sola: a P14 al cerrar, o a Fijos. */
  protected cerrarPeriodo(): void {
    void this.hojas.abrir(CierreComponent, {});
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
