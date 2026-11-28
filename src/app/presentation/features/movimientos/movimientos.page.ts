import { ChangeDetectionStrategy, Component, inject, OnInit, signal } from '@angular/core';
import { IonButton, IonContent, IonHeader, IonTitle, IonToolbar } from '@ionic/angular';
import { GastoDto } from '../../../application/dto/gasto.dto';
import { IngresoDto } from '../../../application/dto/ingreso.dto';
import { PeriodoStore } from '../../state/periodo.store';
import { FechaPipe } from '../../ui/fecha.pipe';
import { GastoItemComponent } from '../../ui/gasto-item.component';
import { HojasService } from '../../ui/hojas.service';
import { MontoPipe } from '../../ui/monto.pipe';
import { GastoFormComponent } from '../gasto/gasto-form.component';
import { IngresoFormComponent } from '../ingreso/ingreso-form.component';

type Vista = 'gastos' | 'ingresos';

/**
 * P06 — Movimientos: consultar y corregir lo cargado en el período (F04, F05).
 * Gastos agrupados por día y lista de ingresos, con sus totales ya calculados.
 */
@Component({
  selector: 'app-movimientos-page',
  imports: [
    IonHeader,
    IonToolbar,
    IonTitle,
    IonContent,
    IonButton,
    MontoPipe,
    FechaPipe,
    GastoItemComponent,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './movimientos.page.html',
  styleUrl: './movimientos.page.scss',
})
export class MovimientosPage implements OnInit {
  private readonly store = inject(PeriodoStore);
  private readonly hojas = inject(HojasService);

  protected readonly movimientos = this.store.movimientos;
  protected readonly vista = signal<Vista>('gastos');

  ngOnInit(): void {
    void this.store.recargarMovimientos();
  }

  /** Al volver a la pestaña se recalcula: puede haber cambios desde Hoy o un día nuevo. */
  ionViewWillEnter(): void {
    void this.store.recargarMovimientos();
  }

  protected editarGasto(gasto: GastoDto): Promise<void> {
    return this.abrir(GastoFormComponent, { gasto });
  }

  protected nuevoIngreso(): Promise<void> {
    return this.abrir(IngresoFormComponent, {});
  }

  protected editarIngreso(ingreso: IngresoDto): Promise<void> {
    return this.abrir(IngresoFormComponent, { ingreso });
  }

  private async abrir(
    hoja: typeof GastoFormComponent | typeof IngresoFormComponent,
    datos: Record<string, unknown>,
  ): Promise<void> {
    const movimientos = this.movimientos();
    if (movimientos === null) return;
    const guardado = await this.hojas.abrir(hoja, {
      inicio: movimientos.inicio,
      hoy: movimientos.hoy,
      ...datos,
    });
    if (guardado) await this.store.recargarMovimientos();
  }
}
