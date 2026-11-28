import { fireEvent, render, screen } from '@testing-library/angular';
import { GastoDto } from '../../application/dto/gasto.dto';
import { fecha } from '../../../testing/fechas';
import { GastoItemComponent } from './gasto-item.component';

const gasto = (parcial: Partial<GastoDto> = {}): GastoDto => ({
  id: 'g-1',
  fecha: fecha('2026-11-14'),
  concepto: 'Uber',
  categoria: 'Transporte',
  monto: 450_000,
  ...parcial,
});

const renderizar = async (g: GastoDto) => {
  const elegir = vi.fn();
  await render(GastoItemComponent, { inputs: { gasto: g }, on: { elegir } });
  return { elegir };
};

describe('GastoItem', () => {
  it('muestra el concepto, la categoría y el monto', async () => {
    await renderizar(gasto());
    const fila = screen.getByRole('button');
    expect(fila).toHaveTextContent('Uber');
    expect(fila).toHaveTextContent('Transporte');
    expect(fila).toHaveTextContent(/\$\s4\.500/);
  });

  it('RN-29: sin concepto, muestra la categoría como título', async () => {
    await renderizar(gasto({ concepto: null, categoria: 'Salud' }));
    expect(screen.getByText('Salud')).toHaveClass('titulo');
    expect(screen.getByText('Sin concepto')).toBeInTheDocument();
  });

  it('tocarlo avisa cuál gasto se eligió', async () => {
    const { elegir } = await renderizar(gasto());
    fireEvent.click(screen.getByRole('button'));
    expect(elegir).toHaveBeenCalledWith(expect.objectContaining({ id: 'g-1' }));
  });
});
