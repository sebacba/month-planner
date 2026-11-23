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
});
