import { ChangeDetectionStrategy, Component, inject, input, OnInit, signal } from '@angular/core';
import { IonButton, ModalController } from '@ionic/angular';
import { PeriodoCerradoDto } from '../../../application/dto/historial.dto';
import { DecisionSaldo } from '../../../domain/calculo/formulas';
import { PeriodoStore } from '../../state/periodo.store';
import { ConteoSemaforoComponent } from '../../ui/conteo-semaforo.component';
import { MontoPipe } from '../../ui/monto.pipe';
import { TablaHistorialComponent } from '../../ui/tabla-historial.component';

/** Qué se hizo con el resultado al cerrar (RN-28). */
const DECISIONES: Readonly<Record<DecisionSaldo, string>> = {
  arrastrar: 'Arrastrado al período siguiente',
  descartar: 'Descartado',
};

/**
 * P11 — Detalle de un período cerrado (hoja inferior, F08), de solo lectura (RN-05): resultado,
 * decisión y día por día hasta la fecha de cierre, ya calculados.
 */
@Component({
  selector: 'app-periodo-cerrado',
  imports: [IonButton, ConteoSemaforoComponent, TablaHistorialComponent, MontoPipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  // La hoja es larga: sin esta clase, al volver hacia arriba con el dedo Ionic la baja y se puede cerrar.
  host: { class: 'ion-content-scroll-host' },
  template: `
    @if (periodo(); as p) {
      <div class="hoja">
        <h2 class="display titulo-hoja">{{ p.nombre }}</h2>
        <dl class="datos">
          <div class="dato">
            <dt class="texto-secundario">Resultado</dt>
            <dd class="monto resultado" data-testid="cerrado-resultado" [class]="p.tono">
              {{ p.resultado | monto }}
            </dd>
          </div>
          <div class="dato">
            <dt class="texto-secundario">Decisión</dt>
            <dd data-testid="cerrado-decision">{{ decisiones[p.decision] }}</dd>
          </div>
        </dl>
        <p class="nota texto-secundario">Período cerrado, solo lectura.</p>
        <app-conteo-semaforo [conteo]="p.conteo" />
        <app-tabla-historial class="tabla-dias" [dias]="p.dias" />
        <ion-button expand="block" fill="clear" class="secundario" (click)="cerrar()">
          Cerrar
        </ion-button>
      </div>
    }
  `,
  styles: `
    /* RN-24: con los 20 px de las demás hojas, los montos de 8 cifras de la tabla no entran a 360 px. */
    .hoja {
      padding-inline: 16px;
    }

    .datos {
      margin: 0;
    }

    .dato {
      display: flex;
      justify-content: space-between;
      align-items: baseline;
      gap: 12px;
      padding: 12px 0;
    }

    .dato + .dato {
      border-top: 1px solid color-mix(in srgb, var(--mp-ok) 22%, transparent);
    }

    .dato dd {
      margin: 0;
      font-weight: 600;
      text-align: right;
    }

    .dato .resultado {
      color: var(--color-semaforo);
      white-space: nowrap;
    }

    .tabla-dias {
      display: block;
      margin: 20px 0 16px;
    }
  `,
})
export class PeriodoCerradoComponent implements OnInit {
  private readonly store = inject(PeriodoStore);
  // "modal" es una propiedad reservada por Ionic en los componentes que abre como hoja.
  private readonly modales = inject(ModalController);

  readonly id = input.required<string>();

  protected readonly decisiones = DECISIONES;
  protected readonly periodo = signal<PeriodoCerradoDto | null>(null);

  async ngOnInit(): Promise<void> {
    this.periodo.set(await this.store.periodoCerrado(this.id()));
  }

  protected cerrar(): void {
    void this.modales.dismiss();
  }
}
