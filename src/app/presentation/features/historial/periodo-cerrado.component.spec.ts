import { ModalController, provideIonicAngular } from '@ionic/angular';
import { fireEvent, render, screen } from '@testing-library/angular';
import { unPeriodoComoElDeLaVision } from '../../../../testing/builders/periodo.builder';
import { puertosEnMemoria } from '../../../../testing/puertos-en-memoria';
import { proveerPuertos } from '../../state/puertos';
import { PeriodoCerradoComponent } from './periodo-cerrado.component';

/** El ejemplo de la visión (§7) cerrado el 03/11, visto mucho después. */
const renderizar = async (
  resultado = 141_000,
  decision: 'arrastrar' | 'descartar' = 'arrastrar',
) => {
  const puertos = puertosEnMemoria('2027-01-20');
  await puertos.periodos.guardar(
    unPeriodoComoElDeLaVision().id('p').cerradoEl('2026-11-03', { resultado, decision }).build(),
  );
  const modal = { dismiss: vi.fn().mockResolvedValue(true) };
  const vista = await render(PeriodoCerradoComponent, {
    inputs: { id: 'p' },
    providers: [
      provideIonicAngular({}),
      ...proveerPuertos(puertos),
      { provide: ModalController, useValue: modal },
    ],
  });
  await screen.findByTestId('cerrado-resultado');
  return { ...vista, modal };
};

const texto = (e: Element | null | undefined) => e?.textContent?.replace(/\s+/g, ' ').trim();

// H6.3 — P11 (F08, RN-05).
describe('P11 — Detalle de un período cerrado', () => {
  it('RN-45, RN-05: muestra el nombre con la fecha de cierre y que es de solo lectura', async () => {
    await renderizar();
    expect(screen.getByRole('heading', { name: 'Período del 01/11 al 03/11' })).toBeInTheDocument();
    expect(screen.getByText('Resultado')).toBeInTheDocument();
    expect(screen.getByText('Decisión')).toBeInTheDocument();
    expect(screen.getByText('Período cerrado, solo lectura.')).toBeInTheDocument();
  });

  it.each`
    resultado  | monto          | tono
    ${141_000} | ${'$ 141.000'} | ${'ok'}
    ${0}       | ${'$ 0'}       | ${'ok'}
    ${-5_000}  | ${'-$ 5.000'}  | ${'bad'}
  `('RN-28, N6: el resultado $monto se ve en "$tono"', async ({ resultado, monto, tono }) => {
    await renderizar(resultado);
    expect(texto(screen.getByTestId('cerrado-resultado'))).toBe(monto);
    expect(screen.getByTestId('cerrado-resultado')).toHaveClass(tono);
  });

  it.each`
    decision       | mensaje
    ${'arrastrar'} | ${'Arrastrado al período siguiente'}
    ${'descartar'} | ${'Descartado'}
  `('RN-28: con $decision dice "$mensaje"', async ({ decision, mensaje }) => {
    await renderizar(141_000, decision);
    expect(texto(screen.getByTestId('cerrado-decision'))).toBe(mensaje);
  });

  it('F08, RN-21: el conteo y la tabla llegan hasta el cierre, aunque hoy sea posterior', async () => {
    await renderizar();
    expect(texto(screen.getByTestId('conteo-ok'))).toBe('2 en ritmo');
    expect(texto(screen.getByTestId('conteo-warn'))).toBe('0 al límite');
    expect(texto(screen.getByTestId('conteo-bad'))).toBe('1 excedido');
    const filas = screen.getAllByTestId('historial-dia').map(texto);
    expect(filas).toHaveLength(3);
    expect(filas[0]).toContain('mar 03/11');
    expect(filas[1]).toContain('lun 02/11');
    expect(filas[2]).toContain('dom 01/11');
  });

  it('RN-05: la única acción es "Cerrar", que baja la hoja', async () => {
    const { container, modal } = await renderizar();
    const acciones = container.querySelectorAll(
      'button, ion-button, a, input, select, textarea, [role="button"]',
    );
    expect([...acciones].map(texto)).toEqual(['Cerrar']);
    fireEvent.click(screen.getByText('Cerrar'));
    expect(modal.dismiss).toHaveBeenCalledOnce();
  });
});
