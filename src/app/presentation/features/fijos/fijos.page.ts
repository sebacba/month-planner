import { ChangeDetectionStrategy, Component, inject, OnInit } from '@angular/core';
import { IonButton, IonContent, IonHeader, IonTitle, IonToolbar } from '@ionic/angular';
import { FijoDto } from '../../../application/dto/fijos.dto';
import { PeriodoStore } from '../../state/periodo.store';
import { AvisoFijosComponent } from '../../ui/aviso-fijos.component';
import { HojasService } from '../../ui/hojas.service';
import { MontoPipe } from '../../ui/monto.pipe';
import { FijoFormComponent } from './fijo-form.component';
import { NuevoFijoComponent } from './nuevo-fijo.component';

/**
 * P07 — Fijos (F02, F03): los compromisos del período con la lógica de la planilla, en una tabla
 * Concepto · Estimado · Real con su total ya calculado, y lo que se descuenta hoy (RN-13).
 * Sin estados ni agrupaciones (RN-23 eliminada).
 */
@Component({
  selector: 'app-fijos-page',
  imports: [IonHeader, IonToolbar, IonTitle, IonContent, IonButton, MontoPipe, AvisoFijosComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './fijos.page.html',
  styleUrl: './fijos.page.scss',
})
export class FijosPage implements OnInit {
  private readonly store = inject(PeriodoStore);
  private readonly hojas = inject(HojasService);

  protected readonly listado = this.store.fijos;

  ngOnInit(): void {
    void this.store.recargarFijos();
  }

  /** Al volver a la pestaña se recalcula: puede haber cambiado el día. */
  ionViewWillEnter(): void {
    void this.store.recargarFijos();
  }

  protected async nuevoFijo(): Promise<void> {
    if (await this.hojas.abrir(NuevoFijoComponent, {})) await this.store.recargarFijos();
  }

  protected async editarFijo(fijo: FijoDto): Promise<void> {
    const listado = this.listado();
    if (listado === null) return;
    const { inicio, hoy } = listado;
    const guardado = await this.hojas.abrir(FijoFormComponent, { inicio, hoy, fijo });
    if (guardado) await this.store.recargarFijos();
  }
}
