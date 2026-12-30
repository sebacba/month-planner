import { provideIonicAngular } from '@ionic/angular';
import { fireEvent, render, screen, within } from '@testing-library/angular';
import { unPeriodo } from '../../../../testing/builders/periodo.builder';
import { puertosEnMemoria } from '../../../../testing/puertos-en-memoria';
import { PeriodoStore } from '../../state/periodo.store';
import { proveerPuertos } from '../../state/puertos';
import { HojasService } from '../../ui/hojas.service';
import { GastoFormComponent } from '../gasto/gasto-form.component';
import { IngresoFormComponent } from '../ingreso/ingreso-form.component';
import { MovimientosPage } from './movimientos.page';

const renderizar = async (periodo = unPeriodo().desde('2026-11-01').hasta('2026-11-30')) => {
  const puertos = puertosEnMemoria('2026-11-14');
  await puertos.periodos.guardar(periodo.build());
  const hojas = { abrir: vi.fn().mockResolvedValue(false) };
  const vista = await render(MovimientosPage, {
    providers: [
      provideIonicAngular({}),
      ...proveerPuertos(puertos),
      { provide: HojasService, useValue: hojas },
    ],
  });
  await screen.findByRole('button', { name: 'Gastos' });
  const store = vista.fixture.debugElement.injector.get(PeriodoStore);
  return { ...vista, puertos, hojas, store };
};

const conMovimientos = () =>
  unPeriodo()
    .desde('2026-11-01')
    .hasta('2026-11-30')
    .conIngreso('2026-11-01', 300_000, 'Sueldo')
    .conIngreso('2026-11-10', 20_000, 'Venta')
    .conGasto('2026-11-02', 1_000, 'Uber', 'Transporte')
    .conGasto('2026-11-02', 500, null, 'Salud')
    .conGasto('2026-11-12', 2_000, 'Farmacia', 'Salud');

describe('P06 — Movimientos', () => {
  it('el selector arranca en Gastos', async () => {
    await renderizar();
    expect(screen.getByRole('button', { name: 'Gastos' })).toHaveAttribute('aria-pressed', 'true');
    expect(screen.getByRole('button', { name: 'Ingresos' })).toHaveAttribute(
      'aria-pressed',
      'false',
    );
  });

  describe('Gastos', () => {
    it('sin gastos, muestra el estado vacío', async () => {
      await renderizar();
      expect(screen.getByText('Todavía no hay gastos en este período.')).toBeInTheDocument();
      expect(screen.getByTestId('total-gastos')).toHaveTextContent('$ 0');
    });

    it('muestra el total del período y los gastos agrupados por día, del más reciente', async () => {
      await renderizar(conMovimientos());
      expect(screen.getByText('Gastado en el período')).toBeInTheDocument();
      expect(screen.getByTestId('total-gastos')).toHaveTextContent('$ 3.500');
      const dias = screen.getAllByTestId('dia-gastos');
      expect(dias).toHaveLength(2);
      expect(within(dias[0] as HTMLElement).getByRole('heading')).toHaveTextContent(
        /jueves 12\/11\s*\$\s2\.000/,
      );
      expect(within(dias[1] as HTMLElement).getByRole('heading')).toHaveTextContent(
        /lunes 02\/11\s*\$\s1\.500/,
      );
      expect(within(dias[1] as HTMLElement).getAllByTestId('gasto-item')).toHaveLength(2);
    });

    it('RN-29: un gasto sin concepto muestra la categoría', async () => {
      await renderizar(conMovimientos());
      expect(screen.getByText('Sin concepto')).toBeInTheDocument();
    });

    it('tocar un gasto abre P05 en modo edición', async () => {
      const { hojas } = await renderizar(conMovimientos());
      fireEvent.click(screen.getByText('Farmacia'));
      expect(hojas.abrir).toHaveBeenCalledWith(GastoFormComponent, {
        inicio: expect.objectContaining({ iso: '2026-11-01' }),
        hoy: expect.objectContaining({ iso: '2026-11-14' }),
        gasto: expect.objectContaining({ id: 'gasto-3' }),
      });
    });

    it('al cerrar la hoja después de guardar, la lista se actualiza', async () => {
      const { hojas, store } = await renderizar(conMovimientos());
      hojas.abrir.mockImplementation(async () => {
        await store.eliminarGasto('gasto-3');
        return true;
      });
      fireEvent.click(screen.getByText('Farmacia'));
      await vi.waitFor(() => expect(screen.queryByText('Farmacia')).toBeNull());
      expect(screen.getByTestId('total-gastos')).toHaveTextContent('$ 1.500');
    });
  });

  describe('Ingresos', () => {
    const verIngresos = () => fireEvent.click(screen.getByRole('button', { name: 'Ingresos' }));

    it('sin ingresos, muestra el estado vacío y el botón para agregar', async () => {
      await renderizar();
      verIngresos();
      expect(await screen.findByText('Todavía no cargaste ingresos.')).toBeInTheDocument();
      expect(screen.getByText('Agregar ingreso')).toBeInTheDocument();
      expect(screen.getByRole('button', { name: 'Ingresos' })).toHaveAttribute(
        'aria-pressed',
        'true',
      );
    });

    it('muestra el total y la lista de ingresos, del más reciente', async () => {
      await renderizar(conMovimientos());
      verIngresos();
      expect(await screen.findByText('Ingresos del período')).toBeInTheDocument();
      expect(screen.getByTestId('total-ingresos')).toHaveTextContent('$ 320.000');
      const filas = screen.getAllByTestId('ingreso-item');
      expect(filas[0]).toHaveTextContent(/Venta\s*martes 10\/11\s*\$\s20\.000/);
      expect(filas[1]).toHaveTextContent(/Sueldo\s*domingo 01\/11\s*\$\s300\.000/);
    });

    it('"Agregar ingreso" abre P04', async () => {
      const { hojas } = await renderizar();
      verIngresos();
      fireEvent.click(await screen.findByText('Agregar ingreso'));
      expect(hojas.abrir).toHaveBeenCalledWith(IngresoFormComponent, {
        inicio: expect.objectContaining({ iso: '2026-11-01' }),
        hoy: expect.objectContaining({ iso: '2026-11-14' }),
      });
    });

    it('tocar un ingreso abre P04 en modo edición', async () => {
      const { hojas } = await renderizar(conMovimientos());
      verIngresos();
      fireEvent.click(await screen.findByText('Venta'));
      expect(hojas.abrir).toHaveBeenCalledWith(IngresoFormComponent, {
        inicio: expect.objectContaining({ iso: '2026-11-01' }),
        hoy: expect.objectContaining({ iso: '2026-11-14' }),
        ingreso: expect.objectContaining({ id: 'ingreso-2', concepto: 'Venta' }),
      });
    });
  });

  describe('H6.4: arrastre del período anterior (RN-25)', () => {
    const verIngresos = async () => {
      fireEvent.click(screen.getByRole('button', { name: 'Ingresos' }));
      await screen.findByText('Ingresos del período');
    };

    it.each`
      arrastre   | monto
      ${141_000} | ${'$ 141.000'}
      ${-5_000}  | ${'-$ 5.000'}
    `('con $monto lo dice debajo de la lista, sin sumarlo a los ingresos', async (caso) => {
      await renderizar(conMovimientos().conArrastre(caso.arrastre));
      await verIngresos();
      const nota = screen.getByTestId('arrastre-ingresos');
      expect(nota.textContent?.replace(/\s+/g, ' ').trim()).toBe(
        `Además, este período arrancó con ${caso.monto} de arrastre del período anterior.`,
      );
      const ultimo = screen.getAllByTestId('ingreso-item').at(-1) as HTMLElement;
      expect(ultimo.compareDocumentPosition(nota) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
      expect(screen.getByTestId('total-ingresos')).toHaveTextContent(/^\$\s320\.000$/);
    });

    it('se ve aunque todavía no haya ingresos, y no en Gastos', async () => {
      await renderizar(unPeriodo().conArrastre(141_000));
      expect(screen.queryByTestId('arrastre-ingresos')).toBeNull();
      await verIngresos();
      expect(screen.getByText('Todavía no cargaste ingresos.')).toBeInTheDocument();
      expect(screen.getByTestId('arrastre-ingresos')).toBeInTheDocument();
      expect(screen.getByTestId('total-ingresos')).toHaveTextContent(/^\$\s0$/);
    });

    it('sin arrastre no aparece', async () => {
      await renderizar(conMovimientos());
      await verIngresos();
      expect(screen.queryByTestId('arrastre-ingresos')).toBeNull();
    });
  });
});
