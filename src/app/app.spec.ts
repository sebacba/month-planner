import { provideRouter } from '@angular/router';
import { provideIonicAngular } from '@ionic/angular';
import { render, within } from '@testing-library/angular';
import { App } from './app';
import { routes } from './app.routes';

const PESTANAS = ['Hoy', 'Movimientos', 'Fijos', 'Historial'];

describe('App', () => {
  it('arranca y muestra las cuatro pestañas', async () => {
    const { fixture } = await render(App, {
      providers: [provideIonicAngular({}), provideRouter(routes)],
    });
    await fixture.whenStable();

    const host = fixture.nativeElement as HTMLElement;
    const barra = host.querySelector('ion-tab-bar');
    expect(barra).not.toBeNull();

    const botones = Array.from(barra?.querySelectorAll('ion-tab-button') ?? []);
    expect(botones.map((b) => b.textContent?.trim())).toEqual(PESTANAS);
    for (const nombre of PESTANAS) {
      expect(within(barra as HTMLElement).getByText(nombre)).toBeInTheDocument();
    }
  });
});
