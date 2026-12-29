import {
  ChangeDetectionStrategy,
  Component,
  inject,
  input,
  linkedSignal,
  signal,
} from '@angular/core';
import { IonButton, ModalController } from '@ionic/angular';
import { FechaLocal } from '../../../domain/shared/fecha-local';
import { PeriodoStore } from '../../state/periodo.store';
import {
  ErroresDelFormulario,
  esFechaCompleta,
  textoDelEvento,
} from '../../ui/formulario-movimiento';
import { MensajesService } from '../../ui/mensajes.service';

type Campo = 'fecha';

/** Campo del formulario donde se muestra el error de cada regla. */
const CAMPO_DE_LA_REGLA: Readonly<Record<string, Campo>> = { 'RN-42': 'fecha' };

/**
 * P12 — Fin estimado (hoja inferior, RN-42): la fecha hasta la que se reparte el presupuesto.
 * La validación y su mensaje son del dominio, también con la fecha vacía: así usan el día real al guardar.
 */
@Component({
  selector: 'app-fin-estimado',
  imports: [IonButton],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <form class="hoja" novalidate (submit)="$event.preventDefault()">
      <h2 class="display titulo-hoja">Fin estimado del período</h2>
      <p class="nota texto-secundario">
        Es la fecha hasta la que te tiene que alcanzar la plata, por ejemplo el día antes de cobrar.
        Solo se usa para repartir el presupuesto diario: el período termina cuando lo cerrás.
      </p>

      <label class="etiqueta" for="fin-estimado-fecha">Fecha</label>
      <input
        id="fin-estimado-fecha"
        class="campo"
        type="date"
        [class.con-error]="!!errores().fecha"
        [min]="hoy().iso"
        [value]="fecha()"
        (input)="fecha.set(texto($event)); form.limpiar('fecha')"
      />
      @if (errores().fecha; as error) {
        <p class="error" role="alert">{{ error }}</p>
      }
      @if (errores().general; as error) {
        <p class="error" role="alert">{{ error }}</p>
      }

      <div class="acciones-hoja">
        <ion-button class="boton-principal" [disabled]="guardando()" (click)="guardar()">
          Guardar
        </ion-button>
      </div>
    </form>
  `,
})
export class FinEstimadoComponent {
  private readonly store = inject(PeriodoStore);
  private readonly mensajes = inject(MensajesService);
  // "modal" es una propiedad reservada por Ionic en los componentes que abre como hoja.
  private readonly modales = inject(ModalController);

  /** Hoy al abrir la hoja: solo define el mínimo del selector. Al guardar vale el día del `Reloj`. */
  readonly hoy = input.required<FechaLocal>();
  readonly finEstimado = input.required<FechaLocal>();

  protected readonly fecha = linkedSignal(() => this.finEstimado().iso);
  protected readonly form = new ErroresDelFormulario<Campo>(CAMPO_DE_LA_REGLA);
  protected readonly errores = this.form.errores;
  protected readonly guardando = signal(false);
  protected readonly texto = textoDelEvento;

  protected async guardar(): Promise<void> {
    const fecha = this.fecha();
    this.guardando.set(true);
    try {
      const fin = await this.store.cambiarFinEstimado(esFechaCompleta(fecha) ? fecha : null);
      void this.mensajes.mostrar(`El presupuesto ahora se reparte hasta el ${fin.ddmm()}.`);
      await this.modales.dismiss(true);
    } catch (error) {
      this.form.mostrar(error);
    } finally {
      this.guardando.set(false);
    }
  }
}
