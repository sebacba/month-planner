import { render, screen } from '@testing-library/angular';
import { ConteoSemaforoComponent } from './conteo-semaforo.component';

const texto = (id: string) => screen.getByTestId(id).textContent?.replace(/\s+/g, ' ').trim();

// H6.3 — Compartido por P10 y P11.
describe('ConteoSemaforo (RN-21)', () => {
  it('muestra cuántos días hubo en cada estado, con su color', async () => {
    await render(ConteoSemaforoComponent, { inputs: { conteo: { ok: 12, warn: 3, bad: 2 } } });
    expect(texto('conteo-ok')).toBe('12 en ritmo');
    expect(texto('conteo-warn')).toBe('3 al límite');
    expect(texto('conteo-bad')).toBe('2 excedidos');
    expect(screen.getByText('12 en ritmo')).toHaveClass('ok');
    expect(screen.getByText('3 al límite')).toHaveClass('warn');
    expect(screen.getByText('2 excedidos')).toHaveClass('bad');
  });

  it.each`
    bad  | esperado
    ${0} | ${'0 excedidos'}
    ${1} | ${'1 excedido'}
  `('con $bad dice "$esperado"', async ({ bad, esperado }) => {
    await render(ConteoSemaforoComponent, { inputs: { conteo: { ok: 0, warn: 0, bad } } });
    expect(texto('conteo-bad')).toBe(esperado);
  });
});
