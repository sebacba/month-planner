import { TestBed } from '@angular/core/testing';
import { ModalController, provideIonicAngular } from '@ionic/angular';
import { fireEvent, render, screen } from '@testing-library/angular';
import { FijoDto } from '../../../application/dto/fijos.dto';
import { unPeriodo } from '../../../../testing/builders/periodo.builder';
import { fecha } from '../../../../testing/fechas';
import { puertosEnMemoria } from '../../../../testing/puertos-en-memoria';
import { PeriodoStore } from '../../state/periodo.store';
import { proveerPuertos } from '../../state/puertos';
import { MensajesService } from '../../ui/mensajes.service';
import { FijoFormComponent } from './fijo-form.component';

/** Los tres fijos del período de prueba, como los arma `FijosQuery`. */
const LUZ: FijoDto = {
  id: 'fijo-1',
  concepto: 'Luz',
  categoria: 'Hogar',
  estimado: 1_000_000,
  real: null,
  estado: 'pendiente',
  fechaPago: null,
  fechaAlta: fecha('2026-11-01'),
};
const ALQUILER: FijoDto = {
  id: 'fijo-2',
  concepto: 'Alquiler',
  categoria: 'Hogar',
  estimado: 14_000_000,
  real: 14_000_000,
  estado: 'pagado',
  fechaPago: fecha('2026-11-05'),
  fechaAlta: fecha('2026-11-01'),
};
const GIMNASIO: FijoDto = {
  id: 'fijo-3',
  concepto: 'Gimnasio',
  categoria: 'Salud',
  estimado: 900_000,
  real: null,
  estado: 'omitido',
  fechaPago: null,
  fechaAlta: fecha('2026-11-01'),
};

const renderizar = async (fijo: FijoDto = LUZ) => {
  const puertos = puertosEnMemoria('2026-11-14');
  await puertos.periodos.guardar(
    unPeriodo()
      .desde('2026-11-01')
      .hasta('2026-11-30')
      .conIngreso('2026-11-01', 300_000)
      .conFijo((f) => f.concepto('Luz').categoria('Hogar').estimado(10_000))
      .conFijo((f) =>
        f.concepto('Alquiler').categoria('Hogar').estimado(140_000).pagado(140_000, '2026-11-05'),
      )
      .conFijo((f) => f.concepto('Gimnasio').categoria('Salud').estimado(9_000).omitido())
      .build(),
  );
  const mensajes = { mostrar: vi.fn(), mostrarConDeshacer: vi.fn().mockResolvedValue(false) };
  const modal = { dismiss: vi.fn().mockResolvedValue(true) };
  const vista = await render(FijoFormComponent, {
    inputs: { inicio: fecha('2026-11-01'), hoy: fecha('2026-11-14'), fijo },
    providers: [
      provideIonicAngular({}),
      ...proveerPuertos(puertos),
      { provide: MensajesService, useValue: mensajes },
      { provide: ModalController, useValue: modal },
    ],
  });
  const campo = (etiqueta: string) => screen.getByLabelText(etiqueta) as HTMLInputElement;
  const escribir = (etiqueta: string, texto: string) => {
    const input = campo(etiqueta);
    input.value = texto;
    fireEvent.input(input);
  };
  const tocar = async (texto: string) => {
    fireEvent.click(screen.getByText(texto));
    await vista.fixture.whenStable();
  };
  const guardado = async (id: string) =>
    (await puertos.periodos.abierto())?.fijos.find((f) => f.id === id);
  return { ...vista, puertos, mensajes, modal, campo, escribir, tocar, guardado };
};

// H4.4 — P08 Editar fijo (F03): cargar el real es pagar, borrarlo vuelve a pendiente (RN-09 a RN-12).
describe('P08 — Editar fijo', () => {
  describe('contenido', () => {
    it('el título es el concepto, con la categoría debajo', async () => {
      await renderizar();
      expect(await screen.findByRole('heading', { name: 'Luz' })).toBeInTheDocument();
      expect(screen.getByText('Hogar')).toBeInTheDocument();
    });

    it('RN-10: un fijo sin pagar muestra el estimado, el real vacío ("Sin cargar") y la fecha de hoy', async () => {
      const { campo } = await renderizar();
      await screen.findByLabelText('Monto estimado');
      expect(campo('Monto estimado')).toHaveValue('10.000');
      expect(campo('Monto real')).toHaveValue('');
      expect(campo('Monto real')).toHaveAttribute('placeholder', 'Sin cargar');
      expect(campo('Fecha de pago')).toHaveValue('2026-11-14');
      expect(campo('Fecha de pago')).toHaveAttribute('min', '2026-11-01');
      expect(campo('Fecha de pago')).toHaveAttribute('max', '2026-11-14');
    });

    it('un fijo pagado muestra su monto real y su fecha de pago', async () => {
      const { campo } = await renderizar(ALQUILER);
      await screen.findByLabelText('Monto real');
      expect(campo('Monto real')).toHaveValue('140.000');
      expect(campo('Fecha de pago')).toHaveValue('2026-11-05');
    });

    it('muestra la nota fija sobre cómo cuenta el estimado', async () => {
      await renderizar();
      expect(
        await screen.findByText(
          'Mientras no cargues el monto real, se descuenta el estimado. Si borrás el monto real, vuelve a contar el estimado.',
        ),
      ).toBeInTheDocument();
    });

    it('O2: los montos se formatean mientras se escriben', async () => {
      const { escribir, campo } = await renderizar();
      await screen.findByLabelText('Monto real');
      escribir('Monto real', '1234567');
      expect(campo('Monto real')).toHaveValue('1.234.567');
    });
  });

  describe('Guardar (RN-10, RN-12)', () => {
    it('cargar un real menor al estimado paga el fijo hoy y avisa cuánto vuelve al disponible', async () => {
      const { escribir, tocar, guardado, mensajes, modal } = await renderizar();
      await screen.findByLabelText('Monto real');
      escribir('Monto real', '8000');
      await tocar('Guardar');
      await vi.waitFor(() => expect(modal.dismiss).toHaveBeenCalledWith(true));
      expect((await guardado('fijo-1'))?.estado).toMatchObject({
        tipo: 'pagado',
        fechaPago: expect.objectContaining({ iso: '2026-11-14' }),
      });
      expect(mensajes.mostrar).toHaveBeenCalledWith(
        expect.stringMatching(
          /^Luz: \$\s2\.000 menos de lo estimado, que vuelven a tu disponible\.$/,
        ),
      );
    });

    it('cargar un real mayor al estimado avisa cuánto más se pagó', async () => {
      const { escribir, tocar, mensajes, modal } = await renderizar();
      await screen.findByLabelText('Monto real');
      escribir('Monto real', '10500');
      await tocar('Guardar');
      await vi.waitFor(() => expect(modal.dismiss).toHaveBeenCalledWith(true));
      expect(mensajes.mostrar).toHaveBeenCalledWith(
        expect.stringMatching(/^Luz: \$\s500 más de lo estimado\.$/),
      );
    });

    it('cargar el real igual al estimado dice "<Concepto> guardado."', async () => {
      const { escribir, tocar, mensajes, modal } = await renderizar();
      await screen.findByLabelText('Monto real');
      escribir('Monto real', '10000');
      await tocar('Guardar');
      await vi.waitFor(() => expect(modal.dismiss).toHaveBeenCalledWith(true));
      expect(mensajes.mostrar).toHaveBeenCalledWith('Luz guardado.');
    });

    it('con otra fecha de pago, el pago queda en esa fecha', async () => {
      const { escribir, tocar, guardado, modal } = await renderizar();
      await screen.findByLabelText('Monto real');
      escribir('Monto real', '8000');
      escribir('Fecha de pago', '2026-11-03');
      await tocar('Guardar');
      await vi.waitFor(() => expect(modal.dismiss).toHaveBeenCalledWith(true));
      expect((await guardado('fijo-1'))?.estado).toMatchObject({
        fechaPago: expect.objectContaining({ iso: '2026-11-03' }),
      });
    });

    it('RN-11: cambiar solo el estimado lo guarda y el fijo sigue sin pagar', async () => {
      const { escribir, tocar, guardado, mensajes, modal } = await renderizar();
      await screen.findByLabelText('Monto estimado');
      escribir('Monto estimado', '12000');
      await tocar('Guardar');
      await vi.waitFor(() => expect(modal.dismiss).toHaveBeenCalledWith(true));
      const luz = await guardado('fijo-1');
      expect(luz?.estimado.centavos).toBe(1_200_000);
      expect(luz?.estado).toEqual({ tipo: 'pendiente' });
      expect(mensajes.mostrar).toHaveBeenCalledWith('Luz guardado.');
    });

    it('RN-10: borrar el monto real vuelve el fijo a pendiente', async () => {
      const { escribir, tocar, guardado, mensajes, modal } = await renderizar(ALQUILER);
      await screen.findByLabelText('Monto real');
      escribir('Monto real', '');
      await tocar('Guardar');
      await vi.waitFor(() => expect(modal.dismiss).toHaveBeenCalledWith(true));
      expect((await guardado('fijo-2'))?.estado).toEqual({ tipo: 'pendiente' });
      expect(mensajes.mostrar).toHaveBeenCalledWith('Alquiler guardado.');
    });

    it.each`
      etiqueta            | valor           | mensaje
      ${'Monto real'}     | ${'0'}          | ${'El monto real tiene que ser mayor a cero.'}
      ${'Monto estimado'} | ${''}           | ${'Ingresá el monto estimado (puede ser cero).'}
      ${'Fecha de pago'}  | ${'2026-10-31'} | ${'La fecha de pago tiene que estar entre el 01/11 y el 14/11.'}
    `('§6.2: "$mensaje" y no cierra la hoja', async ({ etiqueta, valor, mensaje }) => {
      const { escribir, tocar, modal, guardado } = await renderizar();
      await screen.findByLabelText('Monto real');
      escribir('Monto real', '8000');
      escribir(etiqueta, valor);
      await tocar('Guardar');
      expect(await screen.findByText(mensaje)).toBeInTheDocument();
      expect(modal.dismiss).not.toHaveBeenCalled();
      expect((await guardado('fijo-1'))?.estado).toEqual({ tipo: 'pendiente' });
    });
  });

  describe('Errores debajo de su campo (§6.2)', () => {
    /** Lo que sigue al campo en la hoja: ahí va su mensaje de error. */
    const debajoDe = (input: HTMLElement) =>
      (input.closest('app-monto-input') ?? input).nextElementSibling;

    it.each`
      etiqueta            | valor           | correccion      | mensaje
      ${'Monto real'}     | ${'0'}          | ${'8000'}       | ${'El monto real tiene que ser mayor a cero.'}
      ${'Monto estimado'} | ${''}           | ${'12000'}      | ${'Ingresá el monto estimado (puede ser cero).'}
      ${'Fecha de pago'}  | ${'2026-10-31'} | ${'2026-11-03'} | ${'La fecha de pago tiene que estar entre el 01/11 y el 14/11.'}
    `(
      '"$mensaje" va debajo de "$etiqueta" y se va al corregirlo',
      async ({ etiqueta, valor, correccion, mensaje }) => {
        const { escribir, tocar, campo, fixture } = await renderizar();
        await screen.findByLabelText('Monto real');
        escribir('Monto real', '8000');
        escribir(etiqueta, valor);
        await tocar('Guardar');

        const error = await screen.findByRole('alert');
        expect(error).toHaveTextContent(mensaje);
        expect(debajoDe(campo(etiqueta))).toBe(error);
        const marcados = ['Monto estimado', 'Monto real', 'Fecha de pago'].filter((e) =>
          campo(e).classList.contains('con-error'),
        );
        expect(marcados).toEqual([etiqueta]);

        escribir(etiqueta, correccion);
        await fixture.whenStable();
        expect(screen.queryByRole('alert')).toBeNull();
        expect(campo(etiqueta)).not.toHaveClass('con-error');
      },
    );

    it('RN-03, RN-04: con monto real y la fecha vacía o incompleta, pide una fecha del rango y no paga', async () => {
      const { escribir, tocar, campo, modal, guardado } = await renderizar();
      await screen.findByLabelText('Monto real');
      escribir('Monto real', '8000');
      // Mientras la fecha está incompleta, el selector del navegador informa un valor vacío.
      escribir('Fecha de pago', '');
      await tocar('Guardar');
      const error = await screen.findByRole('alert');
      expect(error).toHaveTextContent(
        'La fecha de pago tiene que estar entre el 01/11 y el 14/11.',
      );
      expect(debajoDe(campo('Fecha de pago'))).toBe(error);
      expect(modal.dismiss).not.toHaveBeenCalled();
      expect((await guardado('fijo-1'))?.estado).toEqual({ tipo: 'pendiente' });
    });

    it('sin monto real, la fecha vacía no impide guardar el estimado', async () => {
      const { escribir, tocar, modal, guardado } = await renderizar();
      await screen.findByLabelText('Monto estimado');
      escribir('Monto estimado', '12000');
      escribir('Fecha de pago', '');
      await tocar('Guardar');
      await vi.waitFor(() => expect(modal.dismiss).toHaveBeenCalledWith(true));
      expect((await guardado('fijo-1'))?.estimado.centavos).toBe(1_200_000);
    });

    it('un error que no es de ningún campo se muestra igual y no cierra la hoja', async () => {
      const { tocar, modal } = await renderizar();
      await screen.findByText('Omitir este mes');
      // El fijo cambió por otro lado mientras la hoja estaba abierta.
      await TestBed.inject(PeriodoStore).omitirFijo('fijo-1');
      await tocar('Omitir este mes');
      expect(await screen.findByRole('alert')).toHaveTextContent(
        'Solo se puede omitir un gasto fijo pendiente.',
      );
      expect(modal.dismiss).not.toHaveBeenCalled();
    });
  });

  describe('Omitir e incluir (RN-09, D-N1)', () => {
    it('«Omitir este mes» omite el fijo, cierra la hoja y ofrece «Deshacer» con lo que se libera', async () => {
      const { tocar, guardado, mensajes, modal } = await renderizar();
      await screen.findByText('Omitir este mes');
      await tocar('Omitir este mes');
      await vi.waitFor(() => expect(modal.dismiss).toHaveBeenCalledWith(true));
      expect((await guardado('fijo-1'))?.estado).toEqual({ tipo: 'omitido' });
      expect(mensajes.mostrarConDeshacer).toHaveBeenCalledWith(
        expect.stringMatching(/^Luz omitido\. Se liberan \$\s10\.000\.$/),
      );
    });

    it('RN-31: «Deshacer» vuelve a contar el fijo', async () => {
      const { tocar, guardado, mensajes } = await renderizar();
      mensajes.mostrarConDeshacer.mockResolvedValue(true);
      await screen.findByText('Omitir este mes');
      await tocar('Omitir este mes');
      await vi.waitFor(async () =>
        expect((await guardado('fijo-1'))?.estado).toEqual({ tipo: 'pendiente' }),
      );
    });

    it('RN-09: un «Deshacer» tardío no borra el pago cargado mientras se veía el mensaje', async () => {
      const { tocar, guardado, mensajes, fixture } = await renderizar();
      let tocarDeshacer!: (deshacer: boolean) => void;
      mensajes.mostrarConDeshacer.mockReturnValue(
        new Promise<boolean>((resolver) => (tocarDeshacer = resolver)),
      );
      await screen.findByText('Omitir este mes');
      await tocar('Omitir este mes');
      await vi.waitFor(() => expect(mensajes.mostrarConDeshacer).toHaveBeenCalled());

      const store = TestBed.inject(PeriodoStore);
      await store.incluirFijo('fijo-1');
      await store.editarFijo('fijo-1', { estimado: 1_000_000, real: 800_000 });
      const deshacer = vi.spyOn(store, 'incluirFijo');
      tocarDeshacer(true);
      await vi.waitFor(() => expect(deshacer).toHaveBeenCalled());
      await Promise.allSettled(deshacer.mock.results.map((r) => r.value));
      await fixture.whenStable();

      expect((await guardado('fijo-1'))?.estado).toMatchObject({
        tipo: 'pagado',
        real: { centavos: 800_000 },
      });
    });

    it('D-N1: con el monto real cargado no se puede omitir', async () => {
      await renderizar(ALQUILER);
      await screen.findByText('Guardar');
      expect(screen.queryByText('Omitir este mes')).toBeNull();
      expect(screen.queryByText('Incluir este mes')).toBeNull();
    });

    it('un fijo omitido oculta el monto real y la fecha de pago y ofrece «Incluir este mes»', async () => {
      await renderizar(GIMNASIO);
      expect(await screen.findByText('Incluir este mes')).toBeInTheDocument();
      expect(screen.getByLabelText('Monto estimado')).toBeInTheDocument();
      expect(screen.queryByLabelText('Monto real')).toBeNull();
      expect(screen.queryByLabelText('Fecha de pago')).toBeNull();
      expect(screen.queryByText('Omitir este mes')).toBeNull();
    });

    it('«Incluir este mes» vuelve a contar el fijo, lo avisa y cierra la hoja', async () => {
      const { tocar, guardado, mensajes, modal } = await renderizar(GIMNASIO);
      await screen.findByText('Incluir este mes');
      await tocar('Incluir este mes');
      await vi.waitFor(() => expect(modal.dismiss).toHaveBeenCalledWith(true));
      expect((await guardado('fijo-3'))?.estado).toEqual({ tipo: 'pendiente' });
      expect(mensajes.mostrar).toHaveBeenCalledWith('Gimnasio vuelve a contar este mes.');
    });
  });
});
