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
import { FijoDto, FijoEditadoDto } from '../../../application/dto/fijos.dto';
import { MENSAJE_REAL_MAYOR_A_CERO } from '../../../domain/periodo/gasto-fijo';
import { FechaLocal } from '../../../domain/shared/fecha-local';
import { ReglaNegocioError } from '../../../domain/shared/regla-negocio.error';
import { PeriodoStore } from '../../state/periodo.store';
import {
  ErroresDelFormulario,
  esFechaCompleta,
  mensajeDeRango,
  textoDelEvento,
} from '../../ui/formulario-movimiento';
import { MensajesService } from '../../ui/mensajes.service';
import { MontoInputComponent } from '../../ui/monto-input/monto-input.component';
import { MontoPipe } from '../../ui/monto.pipe';

type Campo = 'estimado' | 'real' | 'fecha';

/** Campo del formulario donde se muestra el error de cada regla. */
const CAMPO_DE_LA_REGLA: Readonly<Record<string, Campo>> = {
  'RN-11': 'estimado',
  'RN-03': 'fecha',
  'RN-04': 'fecha',
};

/**
 * P08 — Editar fijo (hoja inferior, F03): estimado, monto real (cargarlo es pagar, borrarlo vuelve a
 * pendiente, RN-10), fecha de pago, «Guardar» y «Omitir este mes» / «Incluir este mes» (RN-09, D-N1).
 * Las validaciones son las del dominio; la hoja solo ubica cada mensaje debajo de su campo.
 */
@Component({
  selector: 'app-fijo-form',
  imports: [IonButton, MontoInputComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <form class="hoja" novalidate (submit)="$event.preventDefault()">
      <h2 class="display titulo-hoja">{{ fijo().concepto }}</h2>
      <p class="categoria texto-secundario">{{ fijo().categoria }}</p>

      <app-monto-input
        etiqueta="Monto estimado"
        [conError]="!!errores().estimado"
        [(valor)]="estimado"
        (valorChange)="form.limpiar('estimado')"
      />
      @if (errores().estimado; as error) {
        <p class="error" role="alert">{{ error }}</p>
      }

      @if (!omitido()) {
        <app-monto-input
          etiqueta="Monto real"
          placeholder="Sin cargar"
          [conError]="!!errores().real"
          [(valor)]="real"
          (valorChange)="form.limpiar('real')"
        />
        @if (errores().real; as error) {
          <p class="error" role="alert">{{ error }}</p>
        }

        <label class="etiqueta" for="fijo-fecha-pago">Fecha de pago</label>
        <input
          id="fijo-fecha-pago"
          class="campo"
          type="date"
          [class.con-error]="!!errores().fecha"
          [min]="inicio().iso"
          [max]="hoy().iso"
          [value]="fechaPago()"
          (input)="fechaPago.set(texto($event)); form.limpiar('fecha')"
        />
        @if (errores().fecha; as error) {
          <p class="error" role="alert">{{ error }}</p>
        }

        <p class="nota texto-secundario">
          Mientras no cargues el monto real, se descuenta el estimado. Si borrás el monto real,
          vuelve a contar el estimado.
        </p>
      }

      @if (errores().general; as error) {
        <p class="error" role="alert">{{ error }}</p>
      }

      <div class="acciones-hoja">
        @switch (fijo().estado) {
          @case ('pendiente') {
            <ion-button class="secundario" fill="clear" [disabled]="guardando()" (click)="omitir()">
              Omitir este mes
            </ion-button>
          }
          @case ('omitido') {
            <ion-button
              class="secundario"
              fill="clear"
              [disabled]="guardando()"
              (click)="incluir()"
            >
              Incluir este mes
            </ion-button>
          }
        }
        <ion-button class="boton-principal" [disabled]="guardando()" (click)="guardar()">
          Guardar
        </ion-button>
      </div>
    </form>
  `,
  styles: `
    .titulo-hoja {
      margin-bottom: 4px;
      overflow-wrap: anywhere;
    }

    .categoria {
      margin: 0;
    }
  `,
})
export class FijoFormComponent {
  private readonly store = inject(PeriodoStore);
  private readonly mensajes = inject(MensajesService);
  // "modal" es una propiedad reservada por Ionic en los componentes que abre como hoja.
  private readonly modales = inject(ModalController);
  private readonly formatoMonto = new MontoPipe();

  /** Rango permitido para la fecha de pago (RN-03, RN-04). */
  readonly inicio = input.required<FechaLocal>();
  readonly hoy = input.required<FechaLocal>();
  readonly fijo = input.required<FijoDto>();

  protected readonly omitido = computed(() => this.fijo().estado === 'omitido');
  protected readonly estimado = linkedSignal<number | null>(() => this.fijo().estimado);
  protected readonly real = linkedSignal<number | null>(() => this.fijo().real);
  protected readonly fechaPago = linkedSignal(() => (this.fijo().fechaPago ?? this.hoy()).iso);
  protected readonly form = new ErroresDelFormulario<Campo>(CAMPO_DE_LA_REGLA);
  protected readonly errores = this.form.errores;
  protected readonly guardando = signal(false);
  protected readonly texto = textoDelEvento;

  protected async guardar(): Promise<void> {
    const real = this.real();
    const fechaPago = this.fechaPago();
    if (real !== null && !esFechaCompleta(fechaPago)) {
      // Fecha vacía o incompleta: el selector no permite otra cosa. Sin monto real, no se usa.
      this.form.marcar('fecha', mensajeDeRango(this.inicio(), this.hoy(), 'La fecha de pago'));
      return;
    }
    await this.intentar(async () => {
      const editado = await this.store.editarFijo(this.fijo().id, {
        estimado: this.estimado(),
        real,
        fechaPago,
      });
      void this.mensajes.mostrar(this.mensajeAlGuardar(editado));
      await this.modales.dismiss(true);
    });
  }

  /** RN-09: el fijo deja de contar, con «Deshacer» en el mensaje. */
  protected async omitir(): Promise<void> {
    await this.intentar(async () => {
      const { concepto, liberado, deshacer } = await this.store.omitirFijo(this.fijo().id);
      await this.modales.dismiss(true);
      const mensaje = `${concepto} omitido. Se liberan ${this.formatoMonto.transform(liberado)}.`;
      if (await this.mensajes.mostrarConDeshacer(mensaje)) await deshacer();
    });
  }

  protected async incluir(): Promise<void> {
    await this.intentar(async () => {
      const { id, concepto } = this.fijo();
      await this.store.incluirFijo(id);
      void this.mensajes.mostrar(`${concepto} vuelve a contar este mes.`);
      await this.modales.dismiss(true);
    });
  }

  private mensajeAlGuardar({ concepto, diferencia }: FijoEditadoDto): string {
    if (diferencia === null || diferencia.tipo === 'igual') return `${concepto} guardado.`;
    const monto = this.formatoMonto.transform(diferencia.monto);
    return diferencia.tipo === 'menos'
      ? `${concepto}: ${monto} menos de lo estimado, que vuelven a tu disponible.`
      : `${concepto}: ${monto} más de lo estimado.`;
  }

  /** Corre la acción con los botones deshabilitados y ubica el error de negocio, si lo hay. */
  private async intentar(accion: () => Promise<void>): Promise<void> {
    this.guardando.set(true);
    try {
      await accion();
    } catch (error) {
      this.mostrarError(error);
    } finally {
      this.guardando.set(false);
    }
  }

  /** RN-11 vale para los dos montos: el mensaje del real va debajo del real. */
  private mostrarError(error: unknown): void {
    if (error instanceof ReglaNegocioError && error.message === MENSAJE_REAL_MAYOR_A_CERO) {
      this.form.marcar('real', error.message);
    } else {
      this.form.mostrar(error);
    }
  }
}
