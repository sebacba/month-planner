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
import { GastoDto } from '../../../application/dto/gasto.dto';
import { Categoria, CATEGORIA_POR_DEFECTO } from '../../../domain/catalogo/categoria';
import { FechaLocal } from '../../../domain/shared/fecha-local';
import { PeriodoStore } from '../../state/periodo.store';
import { CategoriaChipsComponent } from '../../ui/categoria-chips.component';
import {
  ConceptoAutocompleteComponent,
  ConceptoElegido,
} from '../../ui/concepto-autocomplete/concepto-autocomplete.component';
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
  'RN-15': 'monto',
  'RN-39': 'concepto',
  'RN-03': 'fecha',
  'RN-04': 'fecha',
};

/**
 * P05 — Nuevo gasto / Editar gasto (hoja inferior), pensado para cargar en menos de 5 segundos (F05).
 * El concepto es opcional (D8) y se autocompleta del catálogo de gastos (F11); al elegirlo, la categoría
 * pasa a la sugerida (RN-16). Un concepto nuevo se agrega al catálogo recién al guardar (RN-37).
 * Las validaciones son las del dominio; la hoja solo ubica cada mensaje debajo de su campo.
 */
@Component({
  selector: 'app-gasto-form',
  imports: [IonButton, MontoInputComponent, ConceptoAutocompleteComponent, CategoriaChipsComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <form class="hoja" novalidate (submit)="$event.preventDefault()">
      <h2 class="display titulo-hoja">{{ editando() ? 'Editar gasto' : 'Nuevo gasto' }}</h2>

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

      <app-concepto-autocomplete
        etiqueta="Concepto"
        tipo="gasto"
        placeholder="Opcional · por ejemplo Uber o Verdulería"
        [conError]="!!errores().concepto"
        [(valor)]="concepto"
        (valorChange)="form.limpiar('concepto')"
        (elegido)="alElegirConcepto($event)"
      />
      @if (errores().concepto; as error) {
        <p class="error" role="alert">{{ error }}</p>
      }

      <app-categoria-chips [(seleccionada)]="categoria" />

      <label class="etiqueta" for="gasto-fecha">Fecha</label>
      <input
        id="gasto-fecha"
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
          {{ editando() ? 'Guardar cambios' : 'Guardar gasto' }}
        </ion-button>
      </div>
    </form>
  `,
})
export class GastoFormComponent {
  private readonly store = inject(PeriodoStore);
  private readonly mensajes = inject(MensajesService);
  private readonly confirmacion = inject(ConfirmarEliminacionService);
  // "modal" es una propiedad reservada por Ionic en los componentes que abre como hoja.
  private readonly modales = inject(ModalController);
  private readonly formatoMonto = new MontoPipe();

  /** Rango permitido para la fecha (RN-03, RN-04). */
  readonly inicio = input.required<FechaLocal>();
  readonly hoy = input.required<FechaLocal>();
  /** Gasto a editar (P05 en edición), o `null` para uno nuevo. */
  readonly gasto = input<GastoDto | null>(null);

  protected readonly editando = computed(() => this.gasto() !== null);
  protected readonly monto = linkedSignal<number | null>(() => this.gasto()?.monto ?? null);
  protected readonly concepto = linkedSignal(() => this.gasto()?.concepto ?? '');
  protected readonly categoria = linkedSignal<Categoria>(
    () => this.gasto()?.categoria ?? CATEGORIA_POR_DEFECTO,
  );
  protected readonly fecha = linkedSignal(() => (this.gasto()?.fecha ?? this.hoy()).iso);
  protected readonly form = new ErroresDelFormulario<Campo>(CAMPO_DE_LA_REGLA);
  protected readonly errores = this.form.errores;
  protected readonly guardando = signal(false);
  protected readonly texto = textoDelEvento;

  /**
   * RN-16 (decisión 5): elegir una sugerencia pone su categoría, aunque se haya elegido otra a mano;
   * «Usar» un concepto nuevo pone "Otros". Después, el usuario la puede cambiar.
   */
  protected alElegirConcepto({ categoria }: ConceptoElegido): void {
    this.categoria.set(categoria ?? CATEGORIA_POR_DEFECTO);
  }

  protected async guardar(): Promise<void> {
    const fecha = this.fecha();
    if (!esFechaCompleta(fecha)) {
      // Fecha vacía o incompleta: el selector no permite otra cosa.
      this.form.marcar('fecha', mensajeDeRango(this.inicio(), this.hoy()));
      return;
    }
    const datos = {
      monto: this.monto() ?? 0,
      concepto: this.concepto(),
      categoria: this.categoria(),
      fecha,
    };
    const gasto = this.gasto();
    this.guardando.set(true);
    try {
      if (gasto === null) {
        const nuevo = await this.store.registrarGasto(datos);
        void this.mensajes.mostrar(
          `Gasto de ${this.formatoMonto.transform(nuevo.monto.centavos)} guardado`,
        );
      } else {
        await this.store.editarGasto(gasto.id, datos);
        void this.mensajes.mostrar('Gasto actualizado');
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
    const gasto = this.gasto();
    if (gasto === null) return;
    await eliminarConDeshacer({
      confirmar: () => this.confirmacion.confirmar(),
      eliminar: () => this.store.eliminarGasto(gasto.id),
      cerrarHoja: () => this.modales.dismiss(true),
      ofrecerDeshacer: () => this.mensajes.mostrarConDeshacer('Gasto eliminado'),
    });
  }
}
