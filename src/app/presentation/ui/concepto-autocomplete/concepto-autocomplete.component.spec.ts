import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { fireEvent, render, screen, waitFor } from '@testing-library/angular';
import { textosDe, unCatalogo } from '../../../../testing/builders/catalogo.builder';
import { unPeriodo } from '../../../../testing/builders/periodo.builder';
import { puertosEnMemoria } from '../../../../testing/puertos-en-memoria';
import { TipoConcepto } from '../../../domain/catalogo/catalogo-conceptos';
import { PeriodoStore } from '../../state/periodo.store';
import { proveerPuertos } from '../../state/puertos';
import {
  ConceptoAutocompleteComponent,
  ConceptoElegido,
  ESPERA_SUGERENCIAS_MS,
} from './concepto-autocomplete.component';

@Component({
  imports: [ConceptoAutocompleteComponent],
  template: `
    <app-concepto-autocomplete
      etiqueta="Concepto"
      [tipo]="tipo"
      [(valor)]="valor"
      (elegido)="elegidos.push($event)"
    />
  `,
})
class AnfitrionComponent {
  tipo: TipoConcepto = 'gasto';
  readonly valor = signal('');
  readonly elegidos: ConceptoElegido[] = [];
}

/** Espera un poco más que el debounce del campo. */
const esperarDebounce = () => new Promise((r) => setTimeout(r, ESPERA_SUGERENCIAS_MS + 100));

const renderizar = async (tipo: TipoConcepto = 'gasto') => {
  const puertos = puertosEnMemoria('2026-11-14');
  await puertos.catalogos.guardar(unCatalogo('gasto', 'Uber', 'Subte', 'Super'));
  await puertos.catalogos.guardar(unCatalogo('ingreso', 'Sueldo'));
  await puertos.periodos.guardar(
    unPeriodo()
      .desde('2026-11-01')
      .conIngreso('2026-11-01', 300_000, 'Sueldo')
      .conGasto('2026-11-02', 100, 'Uber', 'Transporte')
      .conGasto('2026-11-03', 100, 'Uber', 'Transporte')
      .conGasto('2026-11-04', 100, 'Subte', 'Transporte')
      .build(),
  );
  const vista = await render(AnfitrionComponent, {
    componentProperties: { tipo },
    providers: [...proveerPuertos(puertos)],
  });
  const campo = screen.getByLabelText('Concepto') as HTMLInputElement;
  const escribir = (texto: string) => {
    campo.value = texto;
    fireEvent.input(campo);
  };
  const opciones = () => screen.queryAllByRole('option');
  const nombres = () => opciones().map((o) => o.textContent?.replace(/\s+/g, ' ').trim());
  const sugerencias = async (texto: string) => {
    escribir(texto);
    await screen.findByRole('listbox');
    return opciones();
  };
  const anfitrion = vista.fixture.componentInstance;
  return { ...vista, puertos, campo, escribir, opciones, nombres, sugerencias, anfitrion };
};

// H3.3 — Autocompletado propio del campo Concepto (P04, P05; RN-35 a RN-37; decisión técnica T5).
describe('ConceptoAutocomplete', () => {
  it('muestra el campo con su etiqueta, de hasta 40 caracteres (RN-39)', async () => {
    const { campo } = await renderizar();
    expect(campo).toHaveAttribute('type', 'text');
    expect(campo).toHaveAttribute('maxlength', '40');
    expect(screen.queryByRole('listbox')).toBeNull();
  });

  it('el texto escrito llega al valor del campo', async () => {
    const { escribir, anfitrion } = await renderizar();
    escribir('Pizza');
    expect(anfitrion.valor()).toBe('Pizza');
  });

  it('debounce: busca sugerencias una sola vez, después de la última tecla', async () => {
    const { escribir } = await renderizar();
    const buscar = vi.spyOn(TestBed.inject(PeriodoStore), 'sugerirConceptos');
    escribir('u');
    escribir('ub');
    escribir('ube');
    expect(buscar).not.toHaveBeenCalled();
    await esperarDebounce();
    await waitFor(() => expect(buscar).toHaveBeenCalledTimes(1));
    expect(buscar).toHaveBeenCalledWith('gasto', 'ube');
  });

  it('RN-35, RN-36: muestra las sugerencias con sus usos, en orden, y al final «Usar «texto»»', async () => {
    const { sugerencias, nombres } = await renderizar();
    const lista = await sugerencias('ub');
    expect(lista).toHaveLength(3);
    expect(lista[0]).toHaveTextContent(/^\s*Uber\s*2 usos\s*$/);
    expect(lista[1]).toHaveTextContent(/^\s*Subte\s*1 uso\s*$/);
    expect(nombres()[2]).toMatch(/^Usar «ub»\s*concepto nuevo$/);
  });

  it('RN-35: sugiere desde el primer carácter', async () => {
    const { sugerencias } = await renderizar();
    const lista = await sugerencias('s');
    expect(lista.map((o) => o.textContent)).toEqual([
      expect.stringContaining('Subte'),
      expect.stringContaining('Super'),
      expect.stringContaining('Usar «s»'),
    ]);
  });

  it('RN-38: un concepto sin usos se sigue sugiriendo, con 0 usos', async () => {
    const { sugerencias } = await renderizar();
    const [sinUsos] = await sugerencias('sup');
    expect(sinUsos).toHaveTextContent(/^\s*Super\s*0 usos\s*$/);
  });

  it('RN-37: sin coincidencias, ofrece solo «Usar «Pizza»» · concepto nuevo', async () => {
    const { sugerencias, nombres } = await renderizar();
    await sugerencias('Pizza');
    expect(nombres()).toEqual([expect.stringMatching(/^Usar «Pizza»\s*concepto nuevo$/)]);
  });

  it('RN-34, RN-37: si el texto coincide con un concepto existente, lo sugiere con su escritura y no ofrece «Usar»', async () => {
    const { sugerencias, nombres } = await renderizar();
    await sugerencias(' UBER ');
    expect(nombres()).toHaveLength(1);
    expect(nombres()[0]).toMatch(/^Uber\s*2 usos$/);
    expect(screen.queryByText(/Usar/)).toBeNull();
  });

  it('RN-35: sin texto no muestra la lista', async () => {
    const { sugerencias, escribir } = await renderizar();
    await sugerencias('ub');
    escribir('   ');
    await waitFor(() => expect(screen.queryByRole('listbox')).toBeNull());
  });

  it('RN-37: elegir una sugerencia pone su escritura original, la emite con su categoría (RN-16) y cierra la lista', async () => {
    const { sugerencias, campo, anfitrion } = await renderizar();
    const [uber] = await sugerencias('UB');
    fireEvent.pointerDown(uber as HTMLElement);
    await waitFor(() => expect(screen.queryByRole('listbox')).toBeNull());
    expect(anfitrion.valor()).toBe('Uber');
    expect(campo).toHaveValue('Uber');
    expect(anfitrion.elegidos).toEqual([{ texto: 'Uber', nuevo: false, categoria: 'Transporte' }]);
  });

  it('RN-37: «Usar «Pizza»» emite un concepto nuevo y cierra la lista', async () => {
    const { sugerencias, anfitrion } = await renderizar();
    const [usar] = await sugerencias('Pizza');
    fireEvent.pointerDown(usar as HTMLElement);
    await waitFor(() => expect(screen.queryByRole('listbox')).toBeNull());
    expect(anfitrion.valor()).toBe('Pizza');
    expect(anfitrion.elegidos).toEqual([{ texto: 'Pizza', nuevo: true }]);
  });

  it('RN-37: elegir «Usar» no agrega el concepto al catálogo: eso pasa recién al guardar', async () => {
    const { sugerencias, puertos } = await renderizar();
    const [usar] = await sugerencias('Pizza');
    fireEvent.pointerDown(usar as HTMLElement);
    await esperarDebounce();
    expect(textosDe(await puertos.catalogos.obtener('gasto'))).toEqual(['Uber', 'Subte', 'Super']);
  });

  it('T5: el toque se toma al apoyar el dedo (pointerdown) y no le saca el foco al campo', async () => {
    const { sugerencias, anfitrion } = await renderizar();
    const [uber] = await sugerencias('ub');
    const noCancelado = fireEvent.pointerDown(uber as HTMLElement);
    expect(noCancelado).toBe(false);
    expect(anfitrion.elegidos).toHaveLength(1);
  });

  it('la lista se cierra al salir del campo, sin elegir nada', async () => {
    const { sugerencias, campo, anfitrion } = await renderizar();
    await sugerencias('ub');
    fireEvent.blur(campo);
    await waitFor(() => expect(screen.queryByRole('listbox')).toBeNull());
    expect(anfitrion.valor()).toBe('ub');
    expect(anfitrion.elegidos).toEqual([]);
  });

  it('RN-35: en los ingresos sugiere solo del catálogo de ingresos, sin categoría', async () => {
    const { sugerencias, nombres, anfitrion } = await renderizar('ingreso');
    const [sueldo] = await sugerencias('su');
    expect(nombres()).toEqual([
      expect.stringMatching(/^Sueldo\s*1 uso$/),
      expect.stringMatching(/^Usar «su»/),
    ]);
    fireEvent.pointerDown(sueldo as HTMLElement);
    expect(anfitrion.elegidos).toEqual([{ texto: 'Sueldo', nuevo: false }]);
  });
});

// H4.3 — D-T2: en P09 el campo pide las sugerencias con el contexto `fijo` (categoría según D-N2).
describe('ConceptoAutocomplete en P09 (contexto fijo)', () => {
  @Component({
    imports: [ConceptoAutocompleteComponent],
    template: `
      <app-concepto-autocomplete
        etiqueta="Concepto"
        tipo="gasto"
        contexto="fijo"
        [(valor)]="valor"
        (elegido)="elegidos.push($event)"
      />
    `,
  })
  class AnfitrionFijoComponent {
    readonly valor = signal('');
    readonly elegidos: ConceptoElegido[] = [];
  }

  it('D-T2: pide las sugerencias con el contexto del campo', async () => {
    const puertos = puertosEnMemoria('2026-11-14');
    await puertos.catalogos.guardar(unCatalogo('gasto', 'Colegio'));
    await render(AnfitrionFijoComponent, { providers: [...proveerPuertos(puertos)] });
    const store = TestBed.inject(PeriodoStore);
    const sugerir = vi.spyOn(store, 'sugerirConceptos');
    const campo = screen.getByLabelText('Concepto') as HTMLInputElement;
    campo.value = 'col';
    fireEvent.input(campo);
    await waitFor(() => expect(sugerir).toHaveBeenCalledWith('gasto', 'col', 'fijo'));
  });

  it('D-N2: elegir un concepto emite la categoría del fijo más reciente', async () => {
    const puertos = puertosEnMemoria('2026-11-14');
    await puertos.catalogos.guardar(unCatalogo('gasto', 'Colegio'));
    await puertos.periodos.guardar(
      unPeriodo()
        .conFijo((f) => f.concepto('Colegio').categoria('Educación'))
        .build(),
    );
    const vista = await render(AnfitrionFijoComponent, { providers: [...proveerPuertos(puertos)] });
    const campo = screen.getByLabelText('Concepto') as HTMLInputElement;
    campo.value = 'col';
    fireEvent.input(campo);
    fireEvent.pointerDown(await screen.findByRole('option', { name: /Colegio/ }));
    expect(vista.fixture.componentInstance.elegidos).toEqual([
      { texto: 'Colegio', nuevo: false, categoria: 'Educación' },
    ]);
  });
});
