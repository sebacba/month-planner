import { provideIonicAngular } from '@ionic/angular';
import { fireEvent, render, screen, within } from '@testing-library/angular';
import { unPeriodo } from '../../../../testing/builders/periodo.builder';
import { puertosEnMemoria } from '../../../../testing/puertos-en-memoria';
import { PeriodoStore } from '../../state/periodo.store';
import { proveerPuertos } from '../../state/puertos';
import { HojasService } from '../../ui/hojas.service';
import { FijoFormComponent } from './fijo-form.component';
import { FijosPage } from './fijos.page';
import { NuevoFijoComponent } from './nuevo-fijo.component';

const renderizar = async (periodo = unPeriodo().desde('2026-11-01').hasta('2026-11-30')) => {
  const puertos = puertosEnMemoria('2026-11-14');
  await puertos.periodos.guardar(periodo.build());
  const hojas = { abrir: vi.fn().mockResolvedValue(false) };
  const vista = await render(FijosPage, {
    providers: [
      provideIonicAngular({}),
      ...proveerPuertos(puertos),
      { provide: HojasService, useValue: hojas },
    ],
  });
  await screen.findByText('Agregar gasto fijo');
  const store = vista.fixture.debugElement.injector.get(PeriodoStore);
  return { ...vista, puertos, hojas, store };
};

/** Alquiler pendiente · Luz pagada por menos el 03/11 · Gimnasio omitido · Internet con alta el 10/11. */
const conFijos = () =>
  unPeriodo()
    .desde('2026-11-01')
    .hasta('2026-11-30')
    .conIngreso('2026-11-01', 300_000)
    .conFijo((f) => f.concepto('Alquiler').categoria('Hogar').estimado(140_000))
    .conFijo((f) =>
      f.concepto('Luz').categoria('Hogar').estimado(10_000).pagado(8_000, '2026-11-03'),
    )
    .conFijo((f) => f.concepto('Gimnasio').categoria('Salud').estimado(9_000).omitido())
    .conFijo((f) =>
      f.concepto('Internet').categoria('Educación').estimado(5_000).desde('2026-11-10'),
    );

const AVISO = 'Cargá tus gastos fijos del mes.';
const fila = (concepto: string) =>
  screen.getAllByTestId('fijo-item').find((f) => f.textContent?.includes(concepto)) as HTMLElement;
const texto = (e: HTMLElement | null) => e?.textContent?.replace(/\s+/g, ' ').trim();

// H4.2 — P07 Fijos (F03): tabla Concepto · Estimado · Real, total, nota y aviso (RN-12, RN-13, RN-41).
describe('P07 — Fijos', () => {
  describe('sin fijos (RN-41)', () => {
    it('muestra el aviso "Cargá tus gastos fijos del mes" y el estado vacío', async () => {
      await renderizar();
      expect(screen.getByText(AVISO)).toBeInTheDocument();
      expect(
        screen.getByText(
          'Alquiler, servicios, tarjeta: se descuentan antes de calcular cuánto podés gastar por día.',
        ),
      ).toBeInTheDocument();
      expect(screen.getByText('Todavía no hay gastos fijos.')).toBeInTheDocument();
    });

    it('tocar el aviso abre el alta de un fijo (P09)', async () => {
      const { hojas } = await renderizar();
      fireEvent.click(screen.getByText(AVISO));
      expect(hojas.abrir).toHaveBeenCalledWith(NuevoFijoComponent, {});
    });

    it('el total y la nota quedan en cero', async () => {
      await renderizar();
      expect(screen.getByTestId('total-estimado')).toHaveTextContent('$ 0');
      expect(screen.getByTestId('total-real')).toHaveTextContent('$ 0');
      expect(screen.getByTestId('nota-fijos')).toHaveTextContent(
        'Hoy se descuentan $ 0 del disponible',
      );
    });
  });

  describe('con fijos', () => {
    it('RN-41: con un fijo, aunque esté omitido, no hay aviso', async () => {
      await renderizar(
        unPeriodo()
          .desde('2026-11-01')
          .hasta('2026-11-30')
          .conFijo((f) => f.omitido()),
      );
      expect(screen.queryByText(AVISO)).toBeNull();
    });

    it('F03: la tabla tiene las columnas Concepto, Estimado y Real', async () => {
      await renderizar(conFijos());
      expect(screen.getByText('Concepto')).toBeInTheDocument();
      expect(screen.getByText('Estimado')).toBeInTheDocument();
      expect(screen.getByText('Real')).toBeInTheDocument();
    });

    it('F03: lista los fijos en el orden de carga, con la categoría debajo del concepto', async () => {
      await renderizar(conFijos());
      const filas = screen.getAllByTestId('fijo-item');
      expect(filas.map((f) => within(f).getByTestId('fijo-concepto').textContent?.trim())).toEqual([
        'Alquiler',
        'Luz',
        'Gimnasio',
        'Internet',
      ]);
      expect(filas.map((f) => within(f).getByTestId('fijo-categoria').textContent?.trim())).toEqual(
        ['Hogar', 'Hogar', 'Salud', 'Educación'],
      );
    });

    it('F03: real vacío se muestra "—" y cuenta el estimado', async () => {
      await renderizar(conFijos());
      expect(texto(within(fila('Alquiler')).getByTestId('fijo-estimado'))).toBe('$ 140.000');
      expect(texto(within(fila('Alquiler')).getByTestId('fijo-real'))).toBe('—');
    });

    it('F03: real cargado muestra el monto', async () => {
      await renderizar(conFijos());
      expect(texto(within(fila('Luz')).getByTestId('fijo-estimado'))).toBe('$ 10.000');
      expect(texto(within(fila('Luz')).getByTestId('fijo-real'))).toBe('$ 8.000');
    });

    it('F03: un fijo omitido tiene el estimado tachado y "Omitido" en Real', async () => {
      await renderizar(conFijos());
      const estimado = within(fila('Gimnasio')).getByTestId('fijo-estimado');
      expect(texto(estimado)).toBe('$ 9.000');
      expect(estimado.querySelector('s')).not.toBeNull();
      expect(texto(within(fila('Gimnasio')).getByTestId('fijo-real'))).toBe('Omitido');
    });

    it('F03: los pendientes y pagados no van tachados', async () => {
      await renderizar(conFijos());
      expect(within(fila('Alquiler')).getByTestId('fijo-estimado').querySelector('s')).toBeNull();
      expect(within(fila('Luz')).getByTestId('fijo-estimado').querySelector('s')).toBeNull();
    });

    it('F03: la fila Total suma los estimados no omitidos y los reales cargados', async () => {
      await renderizar(conFijos());
      expect(screen.getByTestId('total-fijos')).toHaveTextContent('Total');
      expect(screen.getByTestId('total-estimado')).toHaveTextContent('$ 155.000');
      expect(screen.getByTestId('total-real')).toHaveTextContent('$ 8.000');
    });

    it('RN-13: la nota dice cuánto se descuenta hoy del disponible', async () => {
      await renderizar(conFijos());
      expect(texto(screen.getByTestId('nota-fijos'))).toBe(
        'Hoy se descuentan $ 153.000 del disponible: el monto real de los fijos que ya cargaste y el estimado del resto. Tocá un fijo para cargar su monto real.',
      );
    });

    it('F03: no se muestran estados ni agrupaciones', async () => {
      await renderizar(conFijos());
      expect(screen.queryByText(/pendiente/i)).toBeNull();
      expect(screen.queryByText(/pagado/i)).toBeNull();
    });
  });

  describe('al volver a la pestaña', () => {
    it('RN-04: si cambió el día, un fijo se puede pagar con la fecha de hoy', async () => {
      const { fixture, puertos, hojas, store } = await renderizar(conFijos());
      puertos.reloj.avanzar(1);
      fixture.componentInstance.ionViewWillEnter();
      await vi.waitFor(() => expect(store.fijos()?.hoy.iso).toBe('2026-11-15'));
      await fixture.whenStable();
      fireEvent.click(fila('Alquiler'));
      expect(hojas.abrir).toHaveBeenCalledWith(
        FijoFormComponent,
        expect.objectContaining({ hoy: expect.objectContaining({ iso: '2026-11-15' }) }),
      );
    });
  });

  describe('acciones', () => {
    it('"Agregar gasto fijo" abre P09', async () => {
      const { hojas } = await renderizar(conFijos());
      fireEvent.click(screen.getByText('Agregar gasto fijo'));
      expect(hojas.abrir).toHaveBeenCalledWith(NuevoFijoComponent, {});
    });

    it('tocar un fijo abre P08 con el fijo y el rango de la fecha de pago', async () => {
      const { hojas } = await renderizar(conFijos());
      fireEvent.click(fila('Luz'));
      expect(hojas.abrir).toHaveBeenCalledWith(FijoFormComponent, {
        inicio: expect.objectContaining({ iso: '2026-11-01' }),
        hoy: expect.objectContaining({ iso: '2026-11-14' }),
        fijo: expect.objectContaining({ id: 'fijo-2', concepto: 'Luz', real: 800_000 }),
      });
    });

    it('al cerrar la hoja después de guardar, la tabla se actualiza', async () => {
      const { hojas, store } = await renderizar(conFijos());
      hojas.abrir.mockImplementation(async () => {
        await store.editarFijo('fijo-1', { estimado: 14_000_000, real: 13_500_000 });
        return true;
      });
      fireEvent.click(fila('Alquiler'));
      await vi.waitFor(() =>
        expect(texto(within(fila('Alquiler')).getByTestId('fijo-real'))).toBe('$ 135.000'),
      );
      expect(screen.getByTestId('total-real')).toHaveTextContent('$ 143.000');
    });

    it('al agregar el primer fijo, el aviso desaparece', async () => {
      const { hojas, store } = await renderizar();
      hojas.abrir.mockImplementation(async () => {
        await store.agregarFijo({
          concepto: 'Alquiler',
          estimado: 14_000_000,
          categoria: 'Hogar',
          enPlantilla: true,
        });
        return true;
      });
      fireEvent.click(screen.getByText('Agregar gasto fijo'));
      await vi.waitFor(() => expect(screen.queryByText(AVISO)).toBeNull());
      expect(screen.getAllByTestId('fijo-item')).toHaveLength(1);
    });
  });
});
