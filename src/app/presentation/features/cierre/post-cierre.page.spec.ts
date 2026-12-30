import { provideRouter, Router } from '@angular/router';
import { provideIonicAngular } from '@ionic/angular';
import { fireEvent, render, screen } from '@testing-library/angular';
import {
  PeriodoBuilder,
  unPeriodo,
  unPeriodoComoElDeLaVision,
} from '../../../../testing/builders/periodo.builder';
import { puertosEnMemoria } from '../../../../testing/puertos-en-memoria';
import { PeriodoStore } from '../../state/periodo.store';
import { proveerPuertos } from '../../state/puertos';
import { MensajesService } from '../../ui/mensajes.service';
import { PostCierrePage } from './post-cierre.page';

/** Período del 01/11 al 30/11, cerrado hoy (14/11) con $ 141.000 para el período siguiente. */
const cerrado = (resultado = 141_000, decision: 'arrastrar' | 'descartar' = 'arrastrar') =>
  unPeriodoComoElDeLaVision().cerradoEl('2026-11-14', { resultado, decision });

const renderizar = async (periodo: PeriodoBuilder = cerrado()) => {
  const puertos = puertosEnMemoria('2026-11-14');
  await puertos.periodos.guardar(periodo.build());
  /** Lo que hace la página después de cada acción, en orden. */
  const pasos: string[] = [];
  const mensajes = { mostrar: vi.fn(async (mensaje: string) => void pasos.push(mensaje)) };
  const vista = await render(PostCierrePage, {
    providers: [
      provideIonicAngular({}),
      provideRouter([]),
      ...proveerPuertos(puertos),
      { provide: MensajesService, useValue: mensajes },
    ],
  });
  const navegar = vi
    .spyOn(vista.fixture.debugElement.injector.get(Router), 'navigateByUrl')
    .mockImplementation(async (url) => {
      await new Promise((resolver) => setTimeout(resolver));
      pasos.push(`ir a ${String(url)}`);
      return true;
    });
  await screen.findByTestId('post-cierre-resultado');
  const store = vista.fixture.debugElement.injector.get(PeriodoStore);
  return { ...vista, puertos, mensajes, navegar, pasos, store };
};

const nuevo = () => screen.getByTestId('nuevo-periodo');
const reiniciar = () => screen.getByTestId('reiniciar-periodo');

// H6.2 — P14 (RN-44).
describe('P14 — Después de cerrar', () => {
  it('RN-44: dice qué período se cerró, con la fecha de cierre, y el resultado', async () => {
    await renderizar();
    expect(screen.getByRole('heading', { name: 'Month Planner', level: 1 })).toBeInTheDocument();
    expect(screen.getByText('Cerraste el período del 01/11 al 14/11')).toBeInTheDocument();
    expect(screen.getByTestId('post-cierre-resultado')).toHaveTextContent(/^\$\s141\.000$/);
  });

  it.each`
    resultado  | tono
    ${141_000} | ${'ok'}
    ${0}       | ${'ok'}
    ${-5_000}  | ${'bad'}
  `('N6: un resultado de $resultado se ve en "$tono"', async ({ resultado, tono }) => {
    await renderizar(cerrado(resultado));
    expect(screen.getByTestId('post-cierre-resultado')).toHaveClass(tono);
  });

  it.each`
    decision       | elegiste
    ${'arrastrar'} | ${'pasarlo al período siguiente'}
    ${'descartar'} | ${'descartarlo'}
  `('RN-28: recuerda que se eligió $decision', async ({ decision, elegiste }) => {
    await renderizar(cerrado(141_000, decision));
    expect(screen.getByTestId('post-cierre-decision')).toHaveTextContent(
      `Resultado del período. Elegiste ${elegiste}. Para seguir usando la app, elegí una opción.`,
    );
  });

  it.each`
    caso            | resultado  | decision       | final
    ${'positivo'}   | ${141_000} | ${'arrastrar'} | ${' y $ 141.000 de arrastre.'}
    ${'negativo'}   | ${-5_000}  | ${'arrastrar'} | ${' y -$ 5.000 de arrastre.'}
    ${'cero'}       | ${0}       | ${'arrastrar'} | ${'.'}
    ${'descartado'} | ${141_000} | ${'descartar'} | ${'.'}
  `('RN-25: "Nuevo período" con un saldo $caso', async ({ resultado, decision, final }) => {
    await renderizar(cerrado(resultado, decision));
    expect(nuevo()).toHaveTextContent('Nuevo período');
    expect(nuevo()).toHaveTextContent(`Empieza hoy, 14/11, con los fijos de tu plantilla${final}`);
  });

  it('RN-44: explica qué hace "Reiniciar período"', async () => {
    await renderizar();
    expect(reiniciar()).toHaveTextContent('Reiniciar período');
    expect(reiniciar()).toHaveTextContent(
      'Lo reabre tal como estaba, por si lo cerraste por error. Se descarta lo que elegiste sobre el saldo.',
    );
  });

  it('RN-01, RN-25: "Nuevo período" lo inicia hoy con el arrastre, va a Hoy y después avisa', async () => {
    const { puertos, mensajes, navegar, pasos } = await renderizar();
    fireEvent.click(nuevo());
    await vi.waitFor(() => expect(mensajes.mostrar).toHaveBeenCalled());
    expect(pasos).toEqual(['ir a /hoy', 'Período del 14/11 al 13/12 iniciado.']);
    expect(navegar).toHaveBeenCalledExactlyOnceWith('/hoy', { replaceUrl: true });
    const abierto = await puertos.periodos.abierto();
    expect(abierto?.inicio.iso).toBe('2026-11-14');
    expect(abierto?.arrastre.centavos).toBe(14_100_000);
  });

  it('RN-44, RN-45: "Reiniciar período" lo reabre, va a Hoy y después avisa', async () => {
    const { puertos, mensajes, navegar, pasos } = await renderizar();
    fireEvent.click(reiniciar());
    await vi.waitFor(() => expect(mensajes.mostrar).toHaveBeenCalled());
    expect(pasos).toEqual(['ir a /hoy', 'Período reabierto: período del 01/11 al 30/11.']);
    expect(navegar).toHaveBeenCalledExactlyOnceWith('/hoy', { replaceUrl: true });
    const abierto = await puertos.periodos.abierto();
    expect(abierto?.id).toBe('periodo-1');
    expect(abierto?.gastos).toHaveLength(2);
  });

  it('RN-01: si el día cambió con la pantalla abierta, el período empieza el día real', async () => {
    const { puertos, mensajes } = await renderizar();
    puertos.reloj.avanzar(1);
    fireEvent.click(nuevo());
    await vi.waitFor(() =>
      expect(mensajes.mostrar).toHaveBeenCalledWith('Período del 15/11 al 14/12 iniciado.'),
    );
    expect((await puertos.periodos.abierto())?.inicio.iso).toBe('2026-11-15');
  });

  it.each`
    accion                 | tarjeta
    ${'Nuevo período'}     | ${nuevo}
    ${'Reiniciar período'} | ${reiniciar}
  `('RN-02: si ya hay otro abierto, "$accion" lo avisa y no navega', async ({ tarjeta }) => {
    const { puertos, mensajes, navegar } = await renderizar();
    await puertos.periodos.guardar(unPeriodo().id('otro').desde('2026-11-14').build());
    fireEvent.click(tarjeta());
    await vi.waitFor(() =>
      expect(mensajes.mostrar).toHaveBeenCalledExactlyOnceWith('Ya hay un período abierto.'),
    );
    expect(navegar).not.toHaveBeenCalled();
    await vi.waitFor(() => expect(tarjeta()).toHaveProperty('disabled', false));
  });

  it.each`
    accion                 | tarjeta      | metodo
    ${'Nuevo período'}     | ${nuevo}     | ${'iniciarPeriodo'}
    ${'Reiniciar período'} | ${reiniciar} | ${'reiniciarPeriodo'}
  `('mientras corre "$accion", las dos quedan deshabilitadas', async ({ tarjeta, metodo }) => {
    const { store, navegar } = await renderizar();
    let terminar!: (nombre: string) => void;
    vi.spyOn(store, metodo as 'iniciarPeriodo' | 'reiniciarPeriodo').mockReturnValue(
      new Promise((resolver) => (terminar = resolver)),
    );
    fireEvent.click(tarjeta());
    await vi.waitFor(() => {
      expect(nuevo()).toHaveProperty('disabled', true);
      expect(reiniciar()).toHaveProperty('disabled', true);
    });
    terminar('Período del 14/11 al 13/12');
    await vi.waitFor(() => expect(navegar).toHaveBeenCalled());
  });
});
