import { render, screen } from '@testing-library/angular';
import { SemaforoPillComponent } from './semaforo-pill.component';

describe('SemaforoPill (RN-21, diseño funcional §6.3)', () => {
  it.each`
    estado    | etiqueta
    ${'ok'}   | ${'En ritmo'}
    ${'warn'} | ${'Al límite'}
    ${'bad'}  | ${'Te pasaste'}
  `('$estado se muestra como "$etiqueta" con su color', async ({ estado, etiqueta }) => {
    await render(SemaforoPillComponent, { inputs: { estado } });
    const pildora = screen.getByText(etiqueta);
    expect(pildora).toHaveClass('pildora', estado);
  });

  it('H5.3: con un texto propio, lo muestra en lugar de la etiqueta', async () => {
    await render(SemaforoPillComponent, { inputs: { estado: 'ok', texto: '2 en ritmo' } });
    expect(screen.getByText('2 en ritmo')).toHaveClass('pildora', 'ok');
    expect(screen.queryByText('En ritmo')).toBeNull();
  });
});
