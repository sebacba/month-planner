import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  inject,
  input,
  model,
  output,
  signal,
} from '@angular/core';
import {
  ContextoConcepto,
  SugerenciaDto,
  SugerenciasDto,
} from '../../../application/dto/sugerencia.dto';
import { TipoConcepto } from '../../../domain/catalogo/catalogo-conceptos';
import { Categoria } from '../../../domain/catalogo/categoria';
import { limpiarTexto } from '../../../domain/shared/texto-normalizado';
import { PeriodoStore } from '../../state/periodo.store';

/** Espera después de la última tecla antes de buscar sugerencias (debounce). */
export const ESPERA_SUGERENCIAS_MS = 150;

/** Lo que eligió el usuario en la lista: una sugerencia o «Usar «texto»» (concepto nuevo). */
export interface ConceptoElegido {
  readonly texto: string;
  /** RN-37: `true` si eligió «Usar «texto»». */
  readonly nuevo: boolean;
  /**
   * En los gastos, la categoría sugerida para el concepto elegido (RN-16 en P05, D-N2 en P09).
   * En P09 falta si el concepto no tiene historial: la hoja deja la categoría que ya estaba.
   */
  readonly categoria?: Categoria;
}

/** Lista abierta: las sugerencias y, si el texto es nuevo, la opción «Usar «texto»». */
interface ListaAbierta {
  readonly sugerencias: readonly SugerenciaDto[];
  /** Texto de «Usar «texto»», o `null` si el texto coincide con un concepto del catálogo (RN-37). */
  readonly usar: string | null;
}

let siguienteId = 0;

/**
 * Campo Concepto con autocompletado propio (F11, RN-35 a RN-37, decisión técnica T5).
 * Las sugerencias, sus usos y la categoría salen de la query del catálogo: el campo no calcula ni compara.
 * Las opciones se eligen al apoyar el dedo (`pointerdown` con `preventDefault`), así el campo no pierde
 * el foco antes del toque. La lista va debajo del campo, como en el prototipo (diseño funcional P05).
 */
@Component({
  selector: 'app-concepto-autocomplete',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <label class="etiqueta" [for]="id">{{ etiqueta() }}</label>
    <input
      #campo
      class="campo"
      type="text"
      role="combobox"
      maxlength="40"
      autocomplete="off"
      autocapitalize="sentences"
      enterkeyhint="next"
      aria-autocomplete="list"
      [id]="id"
      [placeholder]="placeholder()"
      [class.con-error]="conError()"
      [attr.aria-invalid]="conError()"
      [attr.aria-expanded]="lista() !== null"
      [attr.aria-controls]="idLista"
      [value]="valor()"
      (input)="alEscribir(campo.value)"
      (blur)="cerrar()"
    />
    @if (lista(); as lista) {
      <ul class="sugerencias" role="listbox" [id]="idLista">
        @for (sugerencia of lista.sugerencias; track sugerencia.texto) {
          <li
            class="opcion"
            role="option"
            aria-selected="false"
            (pointerdown)="elegir($event, sugerencia)"
          >
            <span class="texto">{{ sugerencia.texto }}</span>
            <span class="detalle"
              >{{ sugerencia.usos }} {{ sugerencia.usos === 1 ? 'uso' : 'usos' }}</span
            >
          </li>
        }
        @if (lista.usar; as texto) {
          <li
            class="opcion nuevo"
            role="option"
            aria-selected="false"
            (pointerdown)="usar($event, texto)"
          >
            <span class="texto">Usar «{{ texto }}»</span>
            <span class="detalle">concepto nuevo</span>
          </li>
        }
      </ul>
    }
  `,
  styles: `
    .sugerencias {
      list-style: none;
      margin: 8px 0 0;
      padding: 0;
      background: var(--mp-surface);
      border: 1.5px solid color-mix(in srgb, var(--mp-ok) 22%, transparent);
      border-radius: 14px;
      overflow: hidden;
    }

    .opcion {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 12px;
      min-height: 44px;
      padding: 8px 14px;
      cursor: pointer;
      user-select: none;
      -webkit-tap-highlight-color: transparent;
    }

    .opcion + .opcion {
      border-top: 1px solid color-mix(in srgb, var(--mp-ok) 22%, transparent);
    }

    .opcion:active {
      background: color-mix(in srgb, var(--mp-ok) 12%, var(--mp-surface));
    }

    .texto {
      font-size: 1.05rem;
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
    }

    .detalle {
      flex: none;
      color: var(--mp-muted);
      font-size: 0.85rem;
    }

    .nuevo .texto {
      color: var(--mp-brand);
      font-weight: 600;
    }
  `,
})
export class ConceptoAutocompleteComponent {
  private readonly store = inject(PeriodoStore);

  readonly etiqueta = input.required<string>();
  /** RN-35: de qué catálogo sugiere. */
  readonly tipo = input.required<TipoConcepto>();
  /** D-T2: para qué se pide el concepto; en P09 (`fijo`), la categoría sugerida sigue D-N2. */
  readonly contexto = input<ContextoConcepto>('variable');
  readonly placeholder = input('');
  readonly conError = input(false);
  /** Texto del campo. */
  readonly valor = model('');
  /** Se emite al elegir una sugerencia o «Usar «texto»». */
  readonly elegido = output<ConceptoElegido>();

  protected readonly id = `concepto-${++siguienteId}`;
  protected readonly idLista = `${this.id}-sugerencias`;
  /** La lista abierta, o `null` si está cerrada. */
  protected readonly lista = signal<ListaAbierta | null>(null);

  private espera: ReturnType<typeof setTimeout> | undefined;
  /** Número de la última búsqueda: las respuestas de búsquedas anteriores se descartan. */
  private busqueda = 0;

  constructor() {
    inject(DestroyRef).onDestroy(() => this.cancelarBusqueda());
  }

  /** Debounce: busca una sola vez, después de la última tecla. Sin texto, no hay lista (RN-35). */
  protected alEscribir(texto: string): void {
    this.valor.set(texto);
    this.cancelarBusqueda();
    if (texto.trim() === '') {
      this.lista.set(null);
      return;
    }
    const busqueda = this.busqueda;
    this.espera = setTimeout(() => void this.buscar(texto, busqueda), ESPERA_SUGERENCIAS_MS);
  }

  /** RN-37: la sugerencia se usa con su escritura original y, en los gastos, con su categoría (RN-16). */
  protected elegir(evento: Event, { texto, categoria }: SugerenciaDto): void {
    this.confirmar(
      evento,
      categoria === undefined ? { texto, nuevo: false } : { texto, nuevo: false, categoria },
    );
  }

  /** RN-37: «Usar «texto»». El concepto se agrega al catálogo recién al guardar el movimiento. */
  protected usar(evento: Event, texto: string): void {
    this.confirmar(evento, { texto, nuevo: true });
  }

  /** Al salir del campo, la lista se cierra sin elegir nada. */
  protected cerrar(): void {
    this.cancelarBusqueda();
    this.lista.set(null);
  }

  private async buscar(texto: string, busqueda: number): Promise<void> {
    const contexto = this.contexto();
    // `variable` es el contexto por defecto de la consulta: solo P09 lo indica.
    const { sugerencias, conceptoNuevo }: SugerenciasDto = await (contexto === 'variable'
      ? this.store.sugerirConceptos(this.tipo(), texto)
      : this.store.sugerirConceptos(this.tipo(), texto, contexto));
    if (busqueda !== this.busqueda) return;
    this.lista.set({ sugerencias, usar: conceptoNuevo ? limpiarTexto(texto) : null });
  }

  /** T5: `preventDefault` en el `pointerdown`, así el toque no le saca el foco al campo. */
  private confirmar(evento: Event, elegido: ConceptoElegido): void {
    evento.preventDefault();
    this.cerrar();
    this.valor.set(elegido.texto);
    this.elegido.emit(elegido);
  }

  private cancelarBusqueda(): void {
    clearTimeout(this.espera);
    this.busqueda++;
  }
}
