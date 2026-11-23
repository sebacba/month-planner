import { provideRouter, Router } from '@angular/router';
import { provideIonicAngular } from '@ionic/angular';
import { fireEvent, render, screen } from '@testing-library/angular';
import { puertosEnMemoria } from '../../../../testing/puertos-en-memoria';
import { proveerPuertos } from '../../state/puertos';
import { MensajesService } from '../../ui/mensajes.service';
import { InicioPage } from './inicio.page';

const renderizar = async (hoy = '2026-11-14') => {
  const puertos = puertosEnMemoria(hoy);
  const mensajes = { mostrar: vi.fn() };
  const vista = await render(InicioPage, {
    providers: [
      provideIonicAngular({}),
      provideRouter([]),
      ...proveerPuertos(puertos),
      { provide: MensajesService, useValue: mensajes },
    ],
  });
  const router = vista.fixture.debugElement.injector.get(Router);
  const navegar = vi.spyOn(router, 'navigateByUrl').mockResolvedValue(true);
  return { ...vista, puertos, mensajes, navegar };
};

describe('P01 — Primer uso', () => {
  it('RN-43: invita a iniciar el primer período', async () => {
    await renderizar();
    expect(await screen.findByText('Empezá tu primer período')).toBeInTheDocument();
    expect(screen.getByText('Iniciar período')).toBeInTheDocument();
  });

  it('RN-42: informa que empieza hoy y el fin estimado propuesto', async () => {
    await renderizar('2026-11-14');
    expect(
      await screen.findByText(
        'Empieza hoy, sábado 14/11. El presupuesto diario se reparte hasta el 13/12, una fecha que podés cambiar cuando quieras. El período termina cuando vos lo cerrás.',
      ),
    ).toBeInTheDocument();
  });

  it('RN-01: "Iniciar período" crea el período, lo avisa y lleva a Hoy', async () => {
    const { puertos, mensajes, navegar } = await renderizar('2026-11-01');
    fireEvent.click(await screen.findByText('Iniciar período'));
    await vi.waitFor(() => expect(navegar).toHaveBeenCalledWith('/hoy', { replaceUrl: true }));
    expect((await puertos.periodos.abierto())?.inicio.iso).toBe('2026-11-01');
    expect(mensajes.mostrar).toHaveBeenCalledWith('Período del 01/11 al 30/11 iniciado.');
  });
});
