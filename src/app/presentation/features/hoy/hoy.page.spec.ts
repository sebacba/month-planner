import { provideRouter } from '@angular/router';
import { provideIonicAngular } from '@ionic/angular';
import { fireEvent, render, screen } from '@testing-library/angular';
import { unPeriodo } from '../../../../testing/builders/periodo.builder';
import { puertosEnMemoria } from '../../../../testing/puertos-en-memoria';
import { PeriodoStore } from '../../state/periodo.store';
import { proveerPuertos } from '../../state/puertos';
import { HojasService } from '../../ui/hojas.service';
import { IngresoFormComponent } from '../ingreso/ingreso-form.component';
import { DesgloseSheetComponent } from './desglose-sheet.component';
import { HoyPage } from './hoy.page';

const renderizar = async (periodo = unPeriodo().desde('2026-11-01').hasta('2026-11-30')) => {
  const puertos = puertosEnMemoria('2026-11-14');
  await puertos.periodos.guardar(periodo.build());
  const hojas = { abrir: vi.fn().mockResolvedValue(false) };
  const vista = await render(HoyPage, {
    providers: [
      provideIonicAngular({}),
      provideRouter([]),
      ...proveerPuertos(puertos),
      { provide: HojasService, useValue: hojas },
    ],
  });
  await screen.findByText('Período del 01/11 al 30/11');
  const store = vista.fixture.debugElement.injector.get(PeriodoStore);
  return { ...vista, puertos, hojas, store };
};

const conSueldo = () =>
  unPeriodo().desde('2026-11-01').hasta('2026-11-30').conIngreso('2026-11-14', 170_000);

describe('P02 — Hoy', () => {
  describe('encabezado', () => {
    it('RN-45: muestra el nombre del período, el día y el fin estimado', async () => {
      await renderizar();
      expect(screen.getByRole('heading', { name: 'Período del 01/11 al 30/11' })).toBeVisible();
      expect(screen.getByText('Día 14')).toBeInTheDocument();
      expect(screen.getByText('Fin estimado 30/11')).toBeInTheDocument();
    });
  });

  describe('sin ingresos', () => {
    it('RN-41: muestra el aviso "Cargá tus ingresos del mes"', async () => {
      await renderizar();
      expect(screen.getByText('Cargá tus ingresos del mes.')).toBeInTheDocument();
      expect(
        screen.getByText('Con eso calculamos cuánto podés gastar por día.'),
      ).toBeInTheDocument();
    });

    it('O3: no muestra la tarjeta principal', async () => {
      await renderizar();
      expect(screen.queryByText('Hoy podés gastar')).toBeNull();
    });

    it('muestra el disponible del período y los días restantes', async () => {
      await renderizar();
      expect(screen.getByText('Disponible del período')).toBeInTheDocument();
      expect(screen.getByTestId('disponible-periodo')).toHaveTextContent('$ 0');
      expect(screen.getByTestId('dias-restantes')).toHaveTextContent(
        '17 (hasta el 30/11, incluye hoy)',
      );
    });

    it('RN-41: tocar el aviso abre la carga de un ingreso', async () => {
      const { hojas } = await renderizar();
      fireEvent.click(screen.getByText('Cargá tus ingresos del mes.'));
      expect(hojas.abrir).toHaveBeenCalledWith(IngresoFormComponent, {
        inicio: expect.objectContaining({ iso: '2026-11-01' }),
        hoy: expect.objectContaining({ iso: '2026-11-14' }),
      });
    });

    it('"+ Ingreso" abre la carga de un ingreso', async () => {
      const { hojas } = await renderizar();
      fireEvent.click(screen.getByText('+ Ingreso'));
      expect(hojas.abrir).toHaveBeenCalledWith(IngresoFormComponent, expect.anything());
    });

    it('RN-41: al cargar el primer ingreso, el aviso desaparece y aparece la tarjeta', async () => {
      const { hojas, store } = await renderizar();
      hojas.abrir.mockImplementation(async () => {
        await store.registrarIngreso({ monto: 17_000_000, concepto: 'Sueldo' });
        return true;
      });
      fireEvent.click(screen.getByText('+ Ingreso'));
      expect(await screen.findByText('Hoy podés gastar')).toBeInTheDocument();
      expect(screen.queryByText('Cargá tus ingresos del mes.')).toBeNull();
      expect(screen.getByTestId('puedo-gastar')).toHaveTextContent('$ 10.000');
    });
  });

  describe('con ingresos', () => {
    it('RN-18 a RN-20: "Hoy podés gastar" vale ingresos ÷ días restantes', async () => {
      await renderizar(conSueldo());
      expect(screen.getByText('Hoy podés gastar')).toBeInTheDocument();
      expect(screen.getByTestId('puedo-gastar')).toHaveTextContent('$ 10.000');
      expect(screen.getByTestId('presupuesto-hoy')).toHaveTextContent('$ 10.000');
      expect(screen.getByTestId('disponible-periodo')).toHaveTextContent('$ 170.000');
    });

    it('RN-21: el monto y la píldora llevan el color del semáforo', async () => {
      await renderizar(conSueldo());
      expect(screen.getByText('En ritmo')).toHaveClass('ok');
      expect(screen.getByTestId('puedo-gastar')).toHaveClass('ok');
    });

    it('la barra muestra lo gastado sobre el presupuesto de hoy', async () => {
      await renderizar(conSueldo());
      expect(screen.getByRole('progressbar')).toHaveAttribute('aria-valuenow', '0');
    });

    it('"Ver cómo se calcula" abre el desglose con los valores del día', async () => {
      const { hojas } = await renderizar(conSueldo());
      fireEvent.click(screen.getByText('Ver cómo se calcula ›'));
      expect(hojas.abrir).toHaveBeenCalledWith(DesgloseSheetComponent, {
        dia: expect.objectContaining({ diasRestantes: 17 }),
        finEstimado: expect.objectContaining({ iso: '2026-11-30' }),
      });
    });
  });
});
