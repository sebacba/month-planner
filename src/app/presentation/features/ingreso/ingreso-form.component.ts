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
import { ReglaNegocioError } from '../../../domain/shared/regla-negocio.error';
import { PeriodoStore } from '../../state/periodo.store';
import { MensajesService } from '../../ui/mensajes.service';
import { MontoInputComponent } from '../../ui/monto-input/monto-input.component';
import { MontoPipe } from '../../ui/monto.pipe';

type Campo = 'monto' | 'concepto' | 'fecha' | 'general';

/** Campo del formulario donde se muestra el error de cada regla. */
const CAMPO_DE_LA_REGLA: Readonly<Record<string, Campo>> = {
  'RN-14': 'monto',
  'RN-29': 'concepto',
  'RN-39': 'concepto',
  'RN-03': 'fecha',
  'RN-04': 'fecha',
};

const ISO = /^\d{4}-\d{2}-\d{2}$/;

/**
 * P04 — Nuevo ingreso (hoja inferior). El concepto es texto libre hasta la iteración 3 (autocompletado).
 * Las validaciones son las del dominio; la hoja solo ubica cada mensaje debajo de su campo.
 */
@Component({
  selector: 'app-ingreso-form',
  imports: [IonButton, MontoInputComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <form class="hoja" novalidate (submit)="$event.preventDefault()">
      <h2 class="display titulo-hoja">Nuevo ingreso</h2>

      <app-monto-input
        etiqueta="Monto"
        [enfocar]="true"
        [conError]="!!errores().monto"
        [(valor)]="monto"
        (valorChange)="limpiar('monto')"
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
        [class.con-error]="!!errores().concepto"
        [value]="concepto()"
        (input)="concepto.set(texto($event)); limpiar('concepto')"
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
        (input)="fecha.set(texto($event)); limpiar('fecha')"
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

      <ion-button expand="block" [disabled]="guardando()" (click)="guardar()">
        Guardar ingreso
      </ion-button>
    </form>
  `,
})
export class IngresoFormComponent {
  private readonly store = inject(PeriodoStore);
  private readonly mensajes = inject(MensajesService);
  // "modal" es una propiedad reservada por Ionic en los componentes que abre como hoja.
  private readonly modales = inject(ModalController);
  private readonly formatoMonto = new MontoPipe();

  /** Rango permitido para la fecha (RN-03, RN-04). */
  readonly inicio = input.required<FechaLocal>();
  readonly hoy = input.required<FechaLocal>();

  protected readonly monto = signal<number | null>(null);
  protected readonly concepto = signal('');
  protected readonly fecha = linkedSignal(() => this.hoy().iso);
  protected readonly errores = signal<Partial<Record<Campo, string>>>({});
  protected readonly guardando = signal(false);

  protected texto(evento: Event): string {
    return (evento.target as HTMLInputElement).value;
  }

  protected limpiar(campo: Campo): void {
    if (this.errores()[campo] === undefined) return;
    this.errores.update((errores) => {
      const resto = { ...errores };
      delete resto[campo];
      return resto;
    });
  }

  protected async guardar(): Promise<void> {
    const fecha = this.fecha();
    if (!ISO.test(fecha)) {
      // Fecha vacía o incompleta: el selector no permite otra cosa.
      this.errores.set({ fecha: this.mensajeDeRango() });
      return;
    }
    this.guardando.set(true);
    try {
      const ingreso = await this.store.registrarIngreso({
        monto: this.monto() ?? 0,
        concepto: this.concepto(),
        fecha,
      });
      void this.mensajes.mostrar(
        `Ingreso de ${this.formatoMonto.transform(ingreso.monto.centavos)} guardado`,
      );
      await this.modales.dismiss(true);
    } catch (error) {
      if (!(error instanceof ReglaNegocioError)) throw error;
      this.errores.set({ [CAMPO_DE_LA_REGLA[error.codigo] ?? 'general']: error.message });
    } finally {
      this.guardando.set(false);
    }
  }

  private mensajeDeRango(): string {
    return `La fecha tiene que estar entre el ${this.inicio().ddmm()} y el ${this.hoy().ddmm()}.`;
  }
}
