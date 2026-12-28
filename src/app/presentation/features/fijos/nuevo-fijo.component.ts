import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { IonButton, ModalController } from '@ionic/angular';
import { Categoria, CATEGORIA_POR_DEFECTO_FIJO } from '../../../domain/catalogo/categoria';
import { PeriodoStore } from '../../state/periodo.store';
import { CategoriaChipsComponent } from '../../ui/categoria-chips.component';
import {
  ConceptoAutocompleteComponent,
  ConceptoElegido,
} from '../../ui/concepto-autocomplete/concepto-autocomplete.component';
import { ErroresDelFormulario } from '../../ui/formulario-movimiento';
import { MensajesService } from '../../ui/mensajes.service';
import { MontoInputComponent } from '../../ui/monto-input/monto-input.component';

type Campo = 'concepto' | 'estimado';

/** Campo del formulario donde se muestra el error de cada regla. */
const CAMPO_DE_LA_REGLA: Readonly<Record<string, Campo>> = {
  'RN-29': 'concepto',
  'RN-39': 'concepto',
  'RN-11': 'estimado',
};

/**
 * P09 — Nuevo gasto fijo (hoja inferior, F02): concepto con autocompletado del catálogo de gastos
 * (categoría propuesta según D-N2), monto estimado, categoría ("Hogar" por defecto) y la casilla
 * de la plantilla, tildada por defecto (RN-07). La fecha de alta es hoy (RN-08).
 * Las validaciones son las del dominio; la hoja solo ubica cada mensaje debajo de su campo.
 */
@Component({
  selector: 'app-nuevo-fijo',
  imports: [IonButton, MontoInputComponent, ConceptoAutocompleteComponent, CategoriaChipsComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <form class="hoja" novalidate (submit)="$event.preventDefault()">
      <h2 class="display titulo-hoja">Nuevo gasto fijo</h2>

      <app-concepto-autocomplete
        etiqueta="Concepto"
        tipo="gasto"
        contexto="fijo"
        placeholder="Por ejemplo Internet"
        [conError]="!!errores().concepto"
        [(valor)]="concepto"
        (valorChange)="form.limpiar('concepto')"
        (elegido)="alElegirConcepto($event)"
      />
      @if (errores().concepto; as error) {
        <p class="error" role="alert">{{ error }}</p>
      }

      <app-monto-input
        etiqueta="Monto estimado"
        [conError]="!!errores().estimado"
        [(valor)]="estimado"
        (valorChange)="form.limpiar('estimado')"
      />
      @if (errores().estimado; as error) {
        <p class="error" role="alert">{{ error }}</p>
      }

      <app-categoria-chips [(seleccionada)]="categoria" />

      <label class="casilla">
        <input
          #casilla
          type="checkbox"
          [checked]="enPlantilla()"
          (change)="enPlantilla.set(casilla.checked)"
        />
        <span>Agregarlo también a la plantilla, para que aparezca en los próximos meses</span>
      </label>

      @if (errores().general; as error) {
        <p class="error" role="alert">{{ error }}</p>
      }

      <div class="acciones-hoja">
        <ion-button class="boton-principal" [disabled]="guardando()" (click)="agregar()">
          Agregar gasto fijo
        </ion-button>
      </div>
    </form>
  `,
  styles: `
    .casilla {
      display: flex;
      align-items: center;
      gap: 12px;
      min-height: 44px;
      margin-top: 16px;
      line-height: 1.4;
      cursor: pointer;
    }

    .casilla input {
      flex: none;
      width: 22px;
      height: 22px;
      margin: 0;
      accent-color: var(--mp-brand);
    }
  `,
})
export class NuevoFijoComponent {
  private readonly store = inject(PeriodoStore);
  private readonly mensajes = inject(MensajesService);
  // "modal" es una propiedad reservada por Ionic en los componentes que abre como hoja.
  private readonly modales = inject(ModalController);

  protected readonly concepto = signal('');
  protected readonly estimado = signal<number | null>(null);
  protected readonly categoria = signal<Categoria>(CATEGORIA_POR_DEFECTO_FIJO);
  protected readonly enPlantilla = signal(true);
  protected readonly form = new ErroresDelFormulario<Campo>(CAMPO_DE_LA_REGLA);
  protected readonly errores = this.form.errores;
  protected readonly guardando = signal(false);

  /**
   * D-N2: un concepto con historial pone su categoría, aunque se haya elegido otra a mano.
   * Sin historial, o con «Usar» un concepto nuevo, queda la que estaba.
   */
  protected alElegirConcepto({ categoria }: ConceptoElegido): void {
    if (categoria !== undefined) this.categoria.set(categoria);
  }

  protected async agregar(): Promise<void> {
    this.guardando.set(true);
    try {
      const fijo = await this.store.agregarFijo({
        concepto: this.concepto(),
        estimado: this.estimado(),
        categoria: this.categoria(),
        enPlantilla: this.enPlantilla(),
      });
      void this.mensajes.mostrar(`${fijo.concepto.texto} agregado a los fijos`);
      await this.modales.dismiss(true);
    } catch (error) {
      this.form.mostrar(error);
    } finally {
      this.guardando.set(false);
    }
  }
}
