import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { provideIonicAngular } from '@ionic/angular';
import { render, screen, within } from '@testing-library/angular';
import { unPeriodo } from '../testing/builders/periodo.builder';
import { puertosEnMemoria, PuertosEnMemoria } from '../testing/puertos-en-memoria';
import { App } from './app';
import { routes } from './app.routes';
import { proveerPuertos } from './presentation/state/puertos';
import { MensajesService } from './presentation/ui/mensajes.service';

const PESTANAS = ['Hoy', 'Movimientos', 'Fijos', 'Historial'];

const renderizar = async (puertos: PuertosEnMemoria) => {
  const vista = await render(App, {
    providers: [
      provideIonicAngular({}),
      provideRouter(routes),
      ...proveerPuertos(puertos),
      { provide: MensajesService, useValue: { mostrar: vi.fn() } },
    ],
  });
  await vista.fixture.whenStable();
  return vista.fixture.nativeElement as HTMLElement;
};

describe('App', () => {
  it('RN-43: sin período, abre en el primer uso, sin barra de pestañas', async () => {
    const host = await renderizar(puertosEnMemoria());
    expect(await screen.findByText('Empezá tu primer período')).toBeInTheDocument();
    expect(host.querySelector('ion-tab-bar')).toBeNull();
  });

  it('RN-44: recién cerrado, abre en P14, sin barra de pestañas ni primer uso', async () => {
    const puertos = puertosEnMemoria();
    await puertos.periodos.guardar(unPeriodo().cerradoEl('2026-11-14').build());
    const host = await renderizar(puertos);
    expect(await screen.findByText('Cerraste el período del 01/11 al 14/11')).toBeInTheDocument();
    expect(TestBed.inject(Router).url).toBe('/cierre');
    expect(host.querySelector('ion-tab-bar')).toBeNull();
    expect(screen.queryByText('Empezá tu primer período')).toBeNull();
  });

  it('con un período abierto, arranca y muestra las cuatro pestañas', async () => {
    const puertos = puertosEnMemoria();
    await puertos.periodos.guardar(unPeriodo().build());
    const host = await renderizar(puertos);

    await vi.waitFor(() => expect(host.querySelector('ion-tab-bar')).not.toBeNull());
    const barra = host.querySelector('ion-tab-bar') as HTMLElement;
    const botones = Array.from(barra.querySelectorAll('ion-tab-button'));
    expect(botones.map((b) => b.textContent?.trim())).toEqual(PESTANAS);
    for (const nombre of PESTANAS) {
      expect(within(barra).getByText(nombre)).toBeInTheDocument();
    }
    expect(screen.queryByText('Empezá tu primer período')).toBeNull();
  });
});
