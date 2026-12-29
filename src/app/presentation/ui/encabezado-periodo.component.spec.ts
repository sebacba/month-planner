import { fireEvent, render, screen } from '@testing-library/angular';
import { fecha } from '../../../testing/fechas';
import { EncabezadoPeriodoComponent } from './encabezado-periodo.component';

const renderizar = async () => {
  const cambiarFin = vi.fn();
  await render(EncabezadoPeriodoComponent, {
    inputs: { nombre: 'Período del 01/11 al 30/11', dia: 14, finEstimado: fecha('2026-11-30') },
    on: { cambiarFin },
  });
  return { cambiarFin };
};

// Encabezado compartido por Hoy e Historial (diseño funcional §2.1, N3).
describe('EncabezadoPeriodo', () => {
  it('RN-45: muestra el nombre del período, el día y el botón del fin estimado', async () => {
    await renderizar();
    expect(
      screen.getByRole('heading', { level: 1, name: 'Período del 01/11 al 30/11' }),
    ).toBeInTheDocument();
    expect(screen.getByText('Día 14')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Fin estimado 30/11' })).toBe(
      screen.getByTestId('cambiar-fin'),
    );
  });

  it('RN-42: tocar el fin estimado avisa a la página', async () => {
    const { cambiarFin } = await renderizar();
    fireEvent.click(screen.getByRole('button', { name: 'Fin estimado 30/11' }));
    expect(cambiarFin).toHaveBeenCalledTimes(1);
  });
});
