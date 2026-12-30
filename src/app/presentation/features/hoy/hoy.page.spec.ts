import { provideRouter, Router } from '@angular/router';
import { provideIonicAngular } from '@ionic/angular';
import { fireEvent, render, screen } from '@testing-library/angular';
import { unPeriodo } from '../../../../testing/builders/periodo.builder';
import { puertosEnMemoria } from '../../../../testing/puertos-en-memoria';
import { PeriodoStore } from '../../state/periodo.store';
import { proveerPuertos } from '../../state/puertos';
import { HojasService } from '../../ui/hojas.service';
import { CierreComponent } from '../cierre/cierre.component';
import { FinEstimadoComponent } from '../fin-estimado/fin-estimado.component';
import { GastoFormComponent } from '../gasto/gasto-form.component';
import { IngresoFormComponent } from '../ingreso/ingreso-form.component';
import { DesgloseSheetComponent } from './desglose-sheet.component';
import { HoyPage } from './hoy.page';

const renderizar = async (
  periodo = unPeriodo().desde('2026-11-01').hasta('2026-11-30'),
  hoy = '2026-11-14',
) => {
  const puertos = puertosEnMemoria(hoy);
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

    it('O3: no muestra la tarjeta principal ni los últimos días', async () => {
      await renderizar();
      expect(screen.queryByText('Hoy podés gastar')).toBeNull();
      expect(screen.queryByText('Últimos días')).toBeNull();
    });

    it('muestra igual los gastos de hoy, para poder corregirlos', async () => {
      await renderizar(
        unPeriodo().desde('2026-11-01').hasta('2026-11-30').conGasto('2026-11-14', 500, 'Café'),
      );
      expect(screen.getByText('Gastos de hoy')).toBeInTheDocument();
      expect(screen.getByText('Café')).toBeInTheDocument();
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

    it('F07: "+ Gasto" abre la carga de un gasto (P05)', async () => {
      const { hojas } = await renderizar();
      fireEvent.click(screen.getByText('+ Gasto'));
      expect(hojas.abrir).toHaveBeenCalledWith(GastoFormComponent, {
        inicio: expect.objectContaining({ iso: '2026-11-01' }),
        hoy: expect.objectContaining({ iso: '2026-11-14' }),
      });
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

  describe('RN-22: alerta de disponible negativo', () => {
    it('aparece apenas el gasto de hoy deja el período en negativo', async () => {
      await renderizar(conSueldo().conGasto('2026-11-14', 200_000));
      const alerta = screen.getByRole('alert');
      expect(alerta).toHaveTextContent(
        'Disponible negativo. Superaste el ritmo de gasto del período.',
      );
      expect(screen.getByTestId('puedo-gastar')).toHaveTextContent('-$ 190.000');
    });

    it('muestra la causa "fijos superan ingresos"', async () => {
      await renderizar(conSueldo().conFijo((f) => f.estimado(200_000)));
      expect(screen.getByRole('alert')).toHaveTextContent(
        'Disponible negativo. Tus gastos fijos superan tus ingresos.',
      );
    });

    it('con el disponible en positivo no hay alerta', async () => {
      await renderizar(conSueldo().conGasto('2026-11-14', 12_000));
      expect(screen.queryByRole('alert')).toBeNull();
    });

    it('RN-41: sin ingresos se ve el aviso de ingresos y no la alerta', async () => {
      await renderizar(
        unPeriodo().desde('2026-11-01').hasta('2026-11-30').conGasto('2026-11-14', 1),
      );
      expect(screen.getByText('Cargá tus ingresos del mes.')).toBeInTheDocument();
      expect(screen.queryByRole('alert')).toBeNull();
    });
  });

  describe('gastos de hoy', () => {
    it('sin gastos, muestra el estado vacío', async () => {
      await renderizar(conSueldo());
      expect(screen.getByText('Gastos de hoy')).toBeInTheDocument();
      expect(
        screen.getByText('Todavía no cargaste gastos hoy. Usá «+ Gasto».'),
      ).toBeInTheDocument();
    });

    it('lista los gastos de hoy con el total del día; sin concepto, muestra la categoría', async () => {
      await renderizar(
        conSueldo()
          .conGasto('2026-11-13', 9_000, 'Ayer')
          .conGasto('2026-11-14', 4_000, 'Uber', 'Transporte')
          .conGasto('2026-11-14', 1_500, null, 'Salud'),
      );
      expect(screen.getByTestId('total-gastos-hoy')).toHaveTextContent('$ 5.500');
      const filas = screen.getAllByTestId('gasto-item');
      expect(filas).toHaveLength(2);
      expect(filas[0]).toHaveTextContent('Salud');
      expect(filas[0]).toHaveTextContent('Sin concepto');
      expect(filas[1]).toHaveTextContent('Uber');
      expect(screen.queryByText('Ayer')).toBeNull();
    });

    it('tocar un gasto de hoy abre P05 en modo edición', async () => {
      const { hojas } = await renderizar(conSueldo().conGasto('2026-11-14', 4_000, 'Uber'));
      fireEvent.click(screen.getByText('Uber'));
      expect(hojas.abrir).toHaveBeenCalledWith(GastoFormComponent, {
        inicio: expect.objectContaining({ iso: '2026-11-01' }),
        hoy: expect.objectContaining({ iso: '2026-11-14' }),
        gasto: expect.objectContaining({ id: 'gasto-1', concepto: 'Uber' }),
      });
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

    it('RN-20: sin gastos hoy, la tarjeta dice "Gastaste $ 0"', async () => {
      await renderizar(conSueldo());
      expect(screen.getByTestId('gastado-hoy')).toHaveTextContent(/^Gastaste \$\s0$/);
    });

    it('RN-20: con gastos, "Gastaste" suma lo de hoy y la barra avanza', async () => {
      await renderizar(conSueldo().conGasto('2026-11-14', 4_000, 'Uber', 'Transporte'));
      expect(screen.getByTestId('gastado-hoy')).toHaveTextContent(/^Gastaste \$\s4\.000$/);
      expect(screen.getByTestId('puedo-gastar')).toHaveTextContent('$ 6.000');
      expect(screen.getByRole('progressbar')).toHaveAttribute('aria-valuenow', '40');
    });

    it('RN-21: si el gasto supera el presupuesto, dice "Te pasaste" y el monto va en rojo', async () => {
      await renderizar(conSueldo().conGasto('2026-11-14', 12_000));
      expect(screen.getByTestId('gastado-hoy')).toHaveTextContent(/^Te pasaste \$\s2\.000$/);
      expect(screen.getByTestId('puedo-gastar')).toHaveTextContent('-$ 2.000');
      expect(screen.getByTestId('puedo-gastar')).toHaveClass('bad');
    });

    it('RN-21: muestra los últimos días con su semáforo y marca hoy', async () => {
      await renderizar(
        unPeriodo()
          .desde('2026-11-01')
          .hasta('2026-11-30')
          .conIngreso('2026-11-01', 300_000)
          .conGasto('2026-11-13', 50_000),
      );
      const dias = screen.getAllByTestId('ultimo-dia');
      expect(dias.map((d) => d.textContent?.trim())).toEqual([
        '8',
        '9',
        '10',
        '11',
        '12',
        '13',
        '14',
      ]);
      expect(dias[5]).toHaveClass('bad');
      expect(dias[6]).toHaveClass('ok');
      expect(dias[6]).toHaveAttribute('aria-current', 'date');
      expect(dias[5]).not.toHaveAttribute('aria-current');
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

  describe('RN-41: aviso "Cargá tus gastos fijos del mes" (H4.2)', () => {
    const AVISO = 'Cargá tus gastos fijos del mes.';

    it('sin fijos, muestra el aviso debajo del de ingresos', async () => {
      await renderizar();
      expect(screen.getByText(AVISO)).toBeInTheDocument();
      expect(
        screen.getByText(
          'Alquiler, servicios, tarjeta: se descuentan antes de calcular cuánto podés gastar por día.',
        ),
      ).toBeInTheDocument();
      const ingresos = screen.getByText('Cargá tus ingresos del mes.');
      const fijos = screen.getByText(AVISO);
      expect(
        ingresos.compareDocumentPosition(fijos) & Node.DOCUMENT_POSITION_FOLLOWING,
      ).toBeTruthy();
    });

    it('con ingresos y sin fijos, sigue el aviso de fijos', async () => {
      await renderizar(conSueldo());
      expect(screen.getByText(AVISO)).toBeInTheDocument();
      expect(screen.queryByText('Cargá tus ingresos del mes.')).toBeNull();
    });

    it('va debajo de la alerta de disponible negativo', async () => {
      await renderizar(conSueldo().conGasto('2026-11-14', 200_000));
      const alerta = screen.getByRole('alert');
      expect(
        alerta.compareDocumentPosition(screen.getByText(AVISO)) & Node.DOCUMENT_POSITION_FOLLOWING,
      ).toBeTruthy();
    });

    it('tocar el aviso lleva a la pestaña Fijos', async () => {
      const { fixture } = await renderizar();
      const router = fixture.debugElement.injector.get(Router);
      const navegar = vi.spyOn(router, 'navigateByUrl').mockResolvedValue(true);
      fireEvent.click(screen.getByText(AVISO));
      expect(navegar).toHaveBeenCalled();
      expect(String(navegar.mock.calls[0]?.[0])).toBe('/fijos');
    });

    it('con un fijo, aunque esté omitido, el aviso no aparece', async () => {
      await renderizar(conSueldo().conFijo((f) => f.omitido()));
      expect(screen.queryByText(AVISO)).toBeNull();
    });

    it('al agregar el primer fijo (desde Fijos), el aviso de Hoy desaparece', async () => {
      const { store } = await renderizar(conSueldo());
      expect(screen.getByText(AVISO)).toBeInTheDocument();
      await store.agregarFijo({
        concepto: 'Alquiler',
        estimado: 1_000_000,
        categoria: 'Hogar',
        enPlantilla: false,
      });
      await vi.waitFor(() => expect(screen.queryByText(AVISO)).toBeNull());
    });
  });

  describe('H5.1: cambiar el fin estimado', () => {
    it('RN-42: tocar "Fin estimado 30/11" abre P12', async () => {
      const { hojas } = await renderizar(conSueldo());
      fireEvent.click(screen.getByRole('button', { name: 'Fin estimado 30/11' }));
      expect(hojas.abrir).toHaveBeenCalledExactlyOnceWith(FinEstimadoComponent, {
        hoy: expect.objectContaining({ iso: '2026-11-14' }),
        finEstimado: expect.objectContaining({ iso: '2026-11-30' }),
      });
    });
  });

  describe('H5.2: aviso "Pasó el fin estimado" (RN-42)', () => {
    const texto = (e: HTMLElement) => e.textContent?.replace(/\s+/g, ' ').trim();

    it('avisa qué pasa con el disponible y que se puede cerrar el período o cambiar la fecha', async () => {
      await renderizar(conSueldo(), '2026-12-01');
      expect(texto(screen.getByTestId('aviso-fin-estimado'))).toBe(
        'Pasó el fin estimado (30/11). Todo el disponible queda para hoy. Cerrá el período o cambiá la fecha.',
      );
    });

    it('RN-22, RN-41: va debajo de la alerta de disponible negativo y del aviso de fijos', async () => {
      await renderizar(conSueldo().conGasto('2026-11-14', 200_000), '2026-12-01');
      const aviso = screen.getByTestId('aviso-fin-estimado');
      const alerta = screen.getByRole('alert');
      const fijos = screen.getByText('Cargá tus gastos fijos del mes.');
      for (const anterior of [alerta, fijos]) {
        expect(
          anterior.compareDocumentPosition(aviso) & Node.DOCUMENT_POSITION_FOLLOWING,
        ).toBeTruthy();
      }
    });

    it('tocarlo abre P12', async () => {
      const { hojas } = await renderizar(conSueldo(), '2026-12-01');
      fireEvent.click(screen.getByTestId('aviso-fin-estimado'));
      expect(hojas.abrir).toHaveBeenCalledExactlyOnceWith(FinEstimadoComponent, {
        hoy: expect.objectContaining({ iso: '2026-12-01' }),
        finEstimado: expect.objectContaining({ iso: '2026-11-30' }),
      });
    });

    it('F09: con el fin estimado vencido también está el botón "Cerrar período"', async () => {
      await renderizar(conSueldo(), '2026-12-01');
      expect(screen.getByTestId('aviso-fin-estimado')).toBeInTheDocument();
      expect(screen.getByTestId('cerrar-periodo')).toHaveTextContent('Cerrar período');
    });

    it('N10: con el fin estimado vencido, los días restantes son "1 (solo hoy)"', async () => {
      await renderizar(conSueldo(), '2026-12-01');
      expect(texto(screen.getByTestId('dias-restantes'))).toBe('1 (solo hoy)');
    });

    it('N10: el día del fin estimado todavía no venció', async () => {
      await renderizar(conSueldo(), '2026-11-30');
      expect(screen.queryByTestId('aviso-fin-estimado')).toBeNull();
      expect(texto(screen.getByTestId('dias-restantes'))).toBe('1 (hasta el 30/11, incluye hoy)');
    });
  });

  describe('H5.3: acceso al historial (F08)', () => {
    it('"Historial ›" lleva a la pestaña Historial', async () => {
      const { fixture } = await renderizar(conSueldo());
      const router = fixture.debugElement.injector.get(Router);
      const navegar = vi.spyOn(router, 'navigateByUrl').mockResolvedValue(true);
      fireEvent.click(screen.getByText('Historial ›'));
      expect(navegar).toHaveBeenCalled();
      expect(String(navegar.mock.calls[0]?.[0])).toBe('/historial');
    });

    it('N6: sin ingresos no aparece, igual que los últimos días', async () => {
      await renderizar();
      expect(screen.queryByText('Últimos días')).toBeNull();
      expect(screen.queryByText('Historial ›')).toBeNull();
    });
  });

  describe('H4.5: los fijos en Hoy (RN-13, RN-22)', () => {
    it('RN-13: el presupuesto de hoy descuenta los fijos comprometidos', async () => {
      await renderizar(conSueldo().conFijo((f) => f.estimado(68_000)));
      // (170.000 − 68.000) ÷ 17 días = 6.000
      expect(screen.getByTestId('puedo-gastar')).toHaveTextContent('$ 6.000');
      expect(screen.getByTestId('disponible-periodo')).toHaveTextContent('$ 102.000');
    });

    it('RN-12: un fijo pagado por menos de lo estimado cuenta por el real', async () => {
      await renderizar(conSueldo().conFijo((f) => f.estimado(68_000).pagado(51_000, '2026-11-14')));
      // (170.000 − 51.000) ÷ 17 días = 7.000
      expect(screen.getByTestId('puedo-gastar')).toHaveTextContent('$ 7.000');
    });
  });

  describe('H6.1: cerrar el período (F09)', () => {
    it.each`
      caso              | periodo
      ${'sin ingresos'} | ${undefined}
      ${'con ingresos'} | ${conSueldo()}
    `('$caso, "Cerrar período" va al final y abre P13', async ({ periodo }) => {
      const { hojas } = await renderizar(periodo);
      const boton = screen.getByTestId('cerrar-periodo');
      expect(boton).toHaveTextContent('Cerrar período');
      expect(
        screen.getByText('Gastos de hoy').compareDocumentPosition(boton) &
          Node.DOCUMENT_POSITION_FOLLOWING,
      ).toBeTruthy();
      fireEvent.click(boton);
      expect(hojas.abrir).toHaveBeenCalledExactlyOnceWith(CierreComponent, {});
    });
  });
});
