import { ModalController, provideIonicAngular } from '@ionic/angular';
import { fireEvent, render, screen, within } from '@testing-library/angular';
import { CalculadoraPresupuesto } from '../../../domain/calculo/calculadora-presupuesto';
import { unPeriodo } from '../../../../testing/builders/periodo.builder';
import { fecha } from '../../../../testing/fechas';
import { DesgloseSheetComponent } from './desglose-sheet.component';

/** Día 02/11 del ejemplo de la visión §7, con un arrastre de $ 1.000. */
const dia = CalculadoraPresupuesto.calcularDia(
  unPeriodo()
    .hasta('2026-11-30')
    .conArrastre(1_000)
    .conIngreso('2026-11-01', 300_000)
    .conFijo((f) => f.estimado(150_000))
    .conGasto('2026-11-01', 4_000)
    .conGasto('2026-11-02', 7_000)
    .build(),
  fecha('2026-11-02'),
);

const renderizar = async () => {
  const modal = { dismiss: vi.fn().mockResolvedValue(true) };
  const vista = await render(DesgloseSheetComponent, {
    inputs: { dia, finEstimado: fecha('2026-11-30') },
    providers: [provideIonicAngular({}), { provide: ModalController, useValue: modal }],
  });
  return { ...vista, modal };
};

const fila = (texto: string) => screen.getByText(texto).closest('tr') as HTMLElement;
const valor = (texto: string) =>
  within(fila(texto)).getAllByRole('cell').at(-1)?.textContent?.replace(/\s+/g, ' ').trim();

describe('P03 — Cómo se calcula hoy', () => {
  it('RN-19, RN-20: muestra la cuenta paso a paso con los valores reales', async () => {
    await renderizar();
    expect(screen.getByText('Cómo se calcula hoy')).toBeInTheDocument();
    expect(valor('Arrastre del período anterior')).toBe('$ 1.000');
    expect(valor('Ingresos hasta hoy')).toBe('$ 300.000');
    expect(valor('Gastos fijos comprometidos')).toBe('$ 150.000');
    expect(valor('Gastos de días anteriores')).toBe('$ 4.000');
    expect(valor('Disponible al empezar el día')).toBe('$ 147.000');
    expect(valor('Días hasta el fin estimado (30/11, incluye hoy)')).toBe('29');
    expect(valor('Presupuesto de hoy')).toBe('$ 5.069');
    expect(valor('Gastado hoy')).toBe('$ 7.000');
    expect(valor('Hoy podés gastar')).toBe('-$ 1.931');
  });

  it('RN-21: el resultado lleva el color del semáforo', async () => {
    await renderizar();
    expect(within(fila('Hoy podés gastar')).getByText('-$ 1.931')).toHaveClass('bad');
  });

  it('explica cómo cuentan los fijos y que lo que sobra o falta se reparte', async () => {
    await renderizar();
    expect(
      screen.getByText(
        'Los fijos pendientes cuentan por su monto estimado y los pagados por su monto real desde la fecha de pago. Lo que sobra o falta hoy se reparte entre los días que quedan.',
      ),
    ).toBeInTheDocument();
  });

  it('"Entendido" cierra la hoja', async () => {
    const { modal } = await renderizar();
    fireEvent.click(screen.getByText('Entendido'));
    expect(modal.dismiss).toHaveBeenCalled();
  });

  it('H4.5, RN-12: la línea de fijos muestra lo comprometido, con el real de los pagados', async () => {
    const conLuzPagada = CalculadoraPresupuesto.calcularDia(
      unPeriodo()
        .hasta('2026-11-30')
        .conIngreso('2026-11-01', 300_000)
        .conFijo((f) => f.estimado(140_000))
        .conFijo((f) => f.estimado(10_000).pagado(8_000, '2026-11-03'))
        .build(),
      fecha('2026-11-03'),
    );
    const modal = { dismiss: vi.fn().mockResolvedValue(true) };
    await render(DesgloseSheetComponent, {
      inputs: { dia: conLuzPagada, finEstimado: fecha('2026-11-30') },
      providers: [provideIonicAngular({}), { provide: ModalController, useValue: modal }],
    });
    expect(valor('Gastos fijos comprometidos')).toBe('$ 148.000');
    expect(valor('Disponible al empezar el día')).toBe('$ 152.000');
  });

  describe('N14: días restantes', () => {
    const conDia = async (hoy: string) => {
      await render(DesgloseSheetComponent, {
        inputs: {
          dia: CalculadoraPresupuesto.calcularDia(
            unPeriodo().hasta('2026-11-30').conIngreso('2026-11-01', 300_000).build(),
            fecha(hoy),
          ),
          finEstimado: fecha('2026-11-30'),
        },
        providers: [
          provideIonicAngular({}),
          { provide: ModalController, useValue: { dismiss: vi.fn() } },
        ],
      });
    };

    it('con el fin estimado vencido, dice que queda solo hoy', async () => {
      await conDia('2026-12-01');
      expect(valor('Días restantes (solo hoy)')).toBe('1');
      expect(screen.queryByText(/Días hasta el fin estimado/)).toBeNull();
    });

    it('el día del fin estimado todavía nombra la fecha', async () => {
      await conDia('2026-11-30');
      expect(valor('Días hasta el fin estimado (30/11, incluye hoy)')).toBe('1');
      expect(screen.queryByText(/solo hoy/)).toBeNull();
    });
  });
});
