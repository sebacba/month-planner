import {
  ChangeDetectionStrategy,
  Component,
  computed,
  inject,
  input,
  linkedSignal,
  signal,
} from '@angular/core';
import { IonButton, ModalController } from '@ionic/angular';
import { IngresoDto } from '../../../application/dto/ingreso.dto';
import { FechaLocal } from '../../../domain/shared/fecha-local';
import { PeriodoStore } from '../../state/periodo.store';
import { ConfirmarEliminacionService } from '../../ui/confirmar-eliminacion.service';
import {
  eliminarConDeshacer,
  ErroresDelFormulario,
  esFechaCompleta,
  mensajeDeRango,
  textoDelEvento,
} from '../../ui/formulario-movimiento';
import { MensajesService } from '../../ui/mensajes.service';
import { MontoInputComponent } from '../../ui/monto-input/monto-input.component';
import { MontoPipe } from '../../ui/monto.pipe';

type Campo = 'monto' | 'concepto' | 'fecha';

/** Campo del formulario donde se muestra el error de cada regla. */
const CAMPO_DE_LA_REGLA: Readonly<Record<string, Campo>> = {
  'RN-14': 'monto',
  'RN-29': 'concepto',
  'RN-39': 'concepto',
  'RN-03': 'fecha',
  'RN-04': 'fecha',
};

/**
 * P04 — Nuevo ingreso / Editar ingreso (hoja inferior).
 * El concepto es texto libre hasta la iteración 3 (autocompletado).
 * Las validaciones son las del dominio; la hoja solo ubica cada mensaje debajo de su campo.
 */
@Component({
  selector: 'app-ingreso-form',
  imports: [IonButton, MontoInputComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <form class="hoja" novalidate (submit)="$event.preventDefault()">
      <h2 class="display titulo-hoja">{{ editando() ? 'Editar ingreso' : 'Nuevo ingreso' }}</h2>

      <app-monto-input
        etiqueta="Monto"
        [enfocar]="!editando()"
        [conError]="!!errores().monto"
        [(valor)]="monto"
        (valorChange)="form.limpiar('monto')"
      />
      @if (errores().monto; as error) {
        <p class="error" role="alert">{{ error }}</p>
      }

      <label class="etiqueta" for="ingreso-concepto">Concepto</label>
      <input
        id="ingreso-concepto"
        class="campo"
        type="text"
        maxlength="40"
        autocomplete="off"
        autocapitalize="sentences"
        enterkeyhint="next"
        placeholder="Por ejemplo Sueldo"
        [class.con-error]="!!errores().concepto"
        [value]="concepto()"
        (input)="concepto.set(texto($event)); form.limpiar('concepto')"
      />
      @if (errores().concepto; as error) {
        <p class="error" role="alert">{{ error }}</p>
      }

      <label class="etiqueta" for="ingreso-fecha">Fecha</label>
      <input
        id="ingreso-fecha"
        class="campo"
        type="date"
        [class.con-error]="!!errores().fecha"
        [min]="inicio().iso"
        [max]="hoy().iso"
        [value]="fecha()"
        (input)="fecha.set(texto($event)); form.limpiar('fecha')"
      />
      @if (errores().fecha; as error) {
        <p class="error" role="alert">{{ error }}</p>
      }

      <p class="nota texto-secundario">
        Suma al disponible desde esta fecha. No cambia el presupuesto de los días anteriores.
      </p>
      @if (errores().general; as error) {
        <p class="error" role="alert">{{ error }}</p>
      }

      <div class="acciones-hoja">
        @if (editando()) {
          <ion-button class="destructivo" [disabled]="guardando()" (click)="eliminar()">
            Eliminar
          </ion-button>
        }
        <ion-button class="boton-principal" [disabled]="guardando()" (click)="guardar()">
          {{ editando() ? 'Guardar cambios' : 'Guardar ingreso' }}
        </ion-button>
      </div>
    </form>
  `,
})
export class IngresoFormComponent {
  private readonly store = inject(PeriodoStore);
  private readonly mensajes = inject(MensajesService);
  private readonly confirmacion = inject(ConfirmarEliminacionService);
  // "modal" es una propiedad reservada por Ionic en los componentes que abre como hoja.
  private readonly modales = inject(ModalController);
  private readonly formatoMonto = new MontoPipe();

  /** Rango permitido para la fecha (RN-03, RN-04). */
  readonly inicio = input.required<FechaLocal>();
  readonly hoy = input.required<FechaLocal>();
  /** Ingreso a editar (P04 en edición), o `null` para uno nuevo. */
  readonly ingreso = input<IngresoDto | null>(null);

  protected readonly editando = computed(() => this.ingreso() !== null);
  protected readonly monto = linkedSignal<number | null>(() => this.ingreso()?.monto ?? null);
  protected readonly concepto = linkedSignal(() => this.ingreso()?.concepto ?? '');
  protected readonly fecha = linkedSignal(() => (this.ingreso()?.fecha ?? this.hoy()).iso);
  protected readonly form = new ErroresDelFormulario<Campo>(CAMPO_DE_LA_REGLA);
  protected readonly errores = this.form.errores;
  protected readonly guardando = signal(false);
  protected readonly texto = textoDelEvento;

  protected async guardar(): Promise<void> {
    const fecha = this.fecha();
    if (!esFechaCompleta(fecha)) {
      // Fecha vacía o incompleta: el selector no permite otra cosa.
      this.form.marcar('fecha', mensajeDeRango(this.inicio(), this.hoy()));
      return;
    }
    const datos = { monto: this.monto() ?? 0, concepto: this.concepto(), fecha };
    const ingreso = this.ingreso();
    this.guardando.set(true);
    try {
      if (ingreso === null) {
        const nuevo = await this.store.registrarIngreso(datos);
        void this.mensajes.mostrar(
          `Ingreso de ${this.formatoMonto.transform(nuevo.monto.centavos)} guardado`,
        );
      } else {
        await this.store.editarIngreso(ingreso.id, datos);
        void this.mensajes.mostrar('Ingreso actualizado');
      }
      await this.modales.dismiss(true);
    } catch (error) {
      this.form.mostrar(error);
    } finally {
      this.guardando.set(false);
    }
  }

  /** RN-31: confirmación, eliminación y «Deshacer». */
  protected async eliminar(): Promise<void> {
    const ingreso = this.ingreso();
    if (ingreso === null) return;
    await eliminarConDeshacer({
      confirmar: () => this.confirmacion.confirmar(),
      eliminar: () => this.store.eliminarIngreso(ingreso.id),
      cerrarHoja: () => this.modales.dismiss(true),
      ofrecerDeshacer: () => this.mensajes.mostrarConDeshacer('Ingreso eliminado'),
    });
  }
}
