import { render, screen, within } from '@testing-library/angular';
import { fecha } from '../../../testing/fechas';
import { TablaHistorialComponent } from './tabla-historial.component';

const DIAS = [
  {
    fecha: fecha('2026-11-03'),
    presupuesto: 500_000,
    gasto: 450_000,
    saldo: 50_000,
    semaforo: 'warn',
  },
  {
    fecha: fecha('2026-11-02'),
    presupuesto: 503_400,
    gasto: 700_000,
    saldo: -196_600,
    semaforo: 'bad',
  },
  { fecha: fecha('2026-11-01'), presupuesto: 500_000, gasto: 0, saldo: 500_000, semaforo: 'ok' },
] as const;

const texto = (e: Element) => e.textContent?.replace(/\s+/g, ' ').trim();

// H6.3 — Compartida por P10 y P11.
describe('TablaHistorial (F08)', () => {
  it('muestra las cuatro columnas y una fila por día, en el orden que recibe', async () => {
    await render(TablaHistorialComponent, { inputs: { dias: DIAS } });
    expect(screen.getAllByRole('columnheader').map(texto)).toEqual([
      'Día',
      'Presup.',
      'Gasto',
      'Saldo',
    ]);
    const filas = screen.getAllByTestId('historial-dia');
    expect(filas.map((f) => texto(within(f).getAllByRole('cell')[0] as HTMLElement))).toEqual([
      'mar 03/11',
      'lun 02/11',
      'dom 01/11',
    ]);
  });

  it('RN-19, RN-24: cada fila muestra presupuesto, gasto y saldo', async () => {
    await render(TablaHistorialComponent, { inputs: { dias: DIAS } });
    const lunes = within(screen.getAllByTestId('historial-dia')[1] as HTMLElement);
    expect(texto(lunes.getByTestId('dia-presupuesto'))).toBe('$ 5.034');
    expect(texto(lunes.getByTestId('dia-gasto'))).toBe('$ 7.000');
    expect(texto(lunes.getByTestId('dia-saldo'))).toBe('-$ 1.966');
  });

  it('RN-21: el estado va en el color del saldo y como texto para lectores de pantalla', async () => {
    await render(TablaHistorialComponent, { inputs: { dias: DIAS } });
    const filas = screen.getAllByTestId('historial-dia');
    const estados = [
      ['warn', 'Al límite'],
      ['bad', 'Te pasaste'],
      ['ok', 'En ritmo'],
    ] as const;
    estados.forEach(([clase, etiqueta], n) => {
      const fila = within(filas[n] as HTMLElement);
      expect(fila.getByTestId('dia-saldo')).toHaveClass(clase);
      expect(fila.getByText(etiqueta)).toBeInTheDocument();
    });
  });
});
