import { Component, signal } from '@angular/core';
import { fireEvent, render, screen } from '@testing-library/angular';
import { MontoInputComponent } from './monto-input.component';

@Component({
  imports: [MontoInputComponent],
  template: `<app-monto-input etiqueta="Monto" [(valor)]="valor" />`,
})
class AnfitrionComponent {
  readonly valor = signal<number | null>(null);
}

const renderizar = async () => {
  const vista = await render(AnfitrionComponent);
  const campo = screen.getByLabelText('Monto') as HTMLInputElement;
  const escribir = (texto: string) => {
    campo.value = texto;
    campo.setSelectionRange(texto.length, texto.length);
    fireEvent.input(campo);
  };
  return { ...vista, campo, escribir, valor: vista.fixture.componentInstance.valor };
};

describe('MontoInput', () => {
  it('usa el teclado decimal', async () => {
    const { campo } = await renderizar();
    expect(campo).toHaveAttribute('inputmode', 'decimal');
  });

  it('O2: formatea con separador de miles mientras se escribe', async () => {
    const { campo, escribir, valor, fixture } = await renderizar();
    escribir('2800000');
    fixture.detectChanges();
    expect(campo.value).toBe('2.800.000');
    expect(valor()).toBe(280_000_000);
  });

  it('acepta decimales con coma', async () => {
    const { campo, escribir, valor } = await renderizar();
    escribir('12500,50');
    expect(campo.value).toBe('12.500,50');
    expect(valor()).toBe(1_250_050);
  });

  it('acepta un monto pegado con puntos', async () => {
    const { escribir, valor } = await renderizar();
    escribir('2.800.000');
    expect(valor()).toBe(280_000_000);
  });

  it('vacío no tiene valor', async () => {
    const { escribir, valor } = await renderizar();
    escribir('15');
    escribir('');
    expect(valor()).toBeNull();
  });

  it('muestra el valor que recibe, formateado', async () => {
    const { campo, fixture } = await renderizar();
    fixture.componentInstance.valor.set(1_250_050);
    fixture.detectChanges();
    await fixture.whenStable();
    expect(campo.value).toBe('12.500,50');
  });
});
