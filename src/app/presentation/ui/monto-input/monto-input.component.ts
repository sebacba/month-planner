import {
  afterNextRender,
  ChangeDetectionStrategy,
  Component,
  effect,
  ElementRef,
  input,
  model,
  signal,
  viewChild,
} from '@angular/core';
import {
  formatearMientrasSeEscribe,
  parsearMonto,
  posicionDelCursor,
  textoDesdeCentavos,
} from './formato-monto';

let siguienteId = 0;

/**
 * Campo de monto (arquitectura §6.5): teclado decimal, formato es-AR mientras se escribe (O2)
 * y valor en centavos (`null` si está vacío o no es válido).
 */
@Component({
  selector: 'app-monto-input',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <label class="etiqueta" [for]="id">{{ etiqueta() }}</label>
    <input
      #campo
      class="campo campo-monto display monto"
      type="text"
      inputmode="decimal"
      autocomplete="off"
      enterkeyhint="next"
      [id]="id"
      [placeholder]="placeholder()"
      [class.con-error]="conError()"
      [attr.aria-invalid]="conError()"
      [value]="texto()"
      (input)="alEscribir(campo)"
    />
  `,
})
export class MontoInputComponent {
  readonly etiqueta = input.required<string>();
  /** Texto del campo vacío, por ejemplo "Sin cargar" en P08. */
  readonly placeholder = input('');
  readonly enfocar = input(false);
  readonly conError = input(false);
  /** Monto en centavos. */
  readonly valor = model<number | null>(null);

  protected readonly id = `monto-${++siguienteId}`;
  protected readonly texto = signal('');
  private readonly campo = viewChild.required<ElementRef<HTMLInputElement>>('campo');

  constructor() {
    // Si el valor cambia desde afuera, el campo lo muestra formateado.
    effect(() => {
      const valor = this.valor();
      if (valor !== parsearMonto(this.texto())) {
        this.texto.set(valor === null ? '' : textoDesdeCentavos(valor));
      }
    });
    afterNextRender(() => {
      if (this.enfocar()) setTimeout(() => this.campo().nativeElement.focus(), 300);
    });
  }

  protected alEscribir(campo: HTMLInputElement): void {
    const anterior = campo.value;
    const cursor = campo.selectionStart ?? anterior.length;
    const nuevo = formatearMientrasSeEscribe(anterior);
    if (nuevo !== anterior) {
      campo.value = nuevo;
      const posicion = posicionDelCursor(anterior, cursor, nuevo);
      campo.setSelectionRange(posicion, posicion);
    }
    this.texto.set(nuevo);
    this.valor.set(parsearMonto(nuevo));
  }
}
