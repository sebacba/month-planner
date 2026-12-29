import { ModalController, provideIonicAngular } from '@ionic/angular';
import { fireEvent, render, screen } from '@testing-library/angular';
import { textosDe, unCatalogo } from '../../../../testing/builders/catalogo.builder';
import { unPeriodo } from '../../../../testing/builders/periodo.builder';
import { puertosEnMemoria } from '../../../../testing/puertos-en-memoria';
import { proveerPuertos } from '../../state/puertos';
import { MensajesService } from '../../ui/mensajes.service';
import { NuevoFijoComponent } from './nuevo-fijo.component';

const PLANTILLA = 'Agregarlo también a la plantilla, para que aparezca en los próximos meses';

/**
 * Catálogo de gastos: Colegio (fijo de Educación en octubre), Netflix (gasto variable de Ocio), Uber
 * (sin historial) y Alquiler (fijo de Hogar en octubre).
 * Período abierto desde el 01/11; hoy es 14/11.
 */
const renderizar = async () => {
  const puertos = puertosEnMemoria('2026-11-14');
  await puertos.periodos.guardar(
    unPeriodo()
      .id('octubre')
      .desde('2026-10-01')
      .cerradoEl('2026-10-31')
      .conFijo((f) => f.concepto('Colegio').categoria('Educación').desde('2026-10-01'))
      .conFijo((f) => f.concepto('Alquiler').categoria('Hogar').desde('2026-10-01'))
      .build(),
  );
  await puertos.periodos.guardar(
    unPeriodo()
      .id('noviembre')
      .desde('2026-11-01')
      .conGasto('2026-11-03', 100, 'Netflix', 'Ocio')
      .build(),
  );
  await puertos.catalogos.guardar(unCatalogo('gasto', 'Colegio', 'Netflix', 'Uber', 'Alquiler'));
  await puertos.catalogos.guardar(unCatalogo('ingreso', 'Sueldo'));
  const mensajes = { mostrar: vi.fn(), mostrarConDeshacer: vi.fn() };
  const modal = { dismiss: vi.fn().mockResolvedValue(true) };
  const vista = await render(NuevoFijoComponent, {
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
  const agregar = async () => {
    fireEvent.click(screen.getByText('Agregar gasto fijo', { selector: 'ion-button, button' }));
    await vista.fixture.whenStable();
  };
  /** Escribe en Concepto y toca (pointerdown, T5) la opción de la lista que coincide. */
  const elegir = async (texto: string, opcion: RegExp) => {
    escribir('Concepto', texto);
    const elegida = await screen.findByRole('option', { name: opcion });
    fireEvent.pointerDown(elegida);
    await vista.fixture.whenStable();
  };
  const categoriaElegida = () =>
    screen
      .getAllByRole('button', { pressed: true })
      .map((b) => b.textContent?.trim())
      .join();
  const fijos = async () => (await puertos.periodos.abierto())?.fijos ?? [];
  const plantilla = async () =>
    (await puertos.plantilla.obtener()).items.map((i) => [i.concepto.texto, i.categoria]);
  const conceptos = async () => textosDe(await puertos.catalogos.obtener('gasto'));
  return {
    ...vista,
    puertos,
    mensajes,
    modal,
    campo,
    escribir,
    agregar,
    elegir,
    categoriaElegida,
    fijos,
    plantilla,
    conceptos,
  };
};

// H4.3 — P09 Nuevo gasto fijo (F02, RN-07, RN-08, RN-33, RN-34 a RN-37, D-N2).
describe('P09 — Nuevo gasto fijo', () => {
  describe('contenido', () => {
    it('muestra el título, los campos y el botón', async () => {
      const { campo } = await renderizar();
      expect(await screen.findByRole('heading', { name: 'Nuevo gasto fijo' })).toBeInTheDocument();
      expect(campo('Concepto')).toHaveValue('');
      expect(campo('Concepto')).toHaveAttribute('placeholder', 'Por ejemplo Internet');
      expect(campo('Concepto')).toHaveAttribute('maxlength', '40');
      expect(campo('Monto estimado')).toHaveValue('');
      expect(
        screen.getByText('Agregar gasto fijo', { selector: 'ion-button, button' }),
      ).toBeInTheDocument();
    });

    it('RN-33: la categoría por defecto es "Hogar"', async () => {
      const { categoriaElegida } = await renderizar();
      await screen.findByRole('heading', { name: 'Nuevo gasto fijo' });
      expect(categoriaElegida()).toBe('Hogar');
    });

    it('RN-07: la casilla de la plantilla está tildada por defecto', async () => {
      await renderizar();
      expect(await screen.findByLabelText(PLANTILLA)).toBeChecked();
    });

    it('O2: el monto estimado se formatea mientras se escribe', async () => {
      const { escribir, campo } = await renderizar();
      await screen.findByLabelText('Monto estimado');
      escribir('Monto estimado', '140000');
      expect(campo('Monto estimado')).toHaveValue('140.000');
    });
  });

  describe('agregar (RN-07, RN-08)', () => {
    it('RN-08: agrega el fijo con fecha de alta hoy, lo avisa y cierra la hoja', async () => {
      const { escribir, agregar, fijos, mensajes, modal } = await renderizar();
      await screen.findByLabelText('Concepto');
      escribir('Concepto', 'Internet');
      escribir('Monto estimado', '9000');
      fireEvent.click(screen.getByRole('button', { name: 'Educación' }));
      await agregar();
      await vi.waitFor(() => expect(modal.dismiss).toHaveBeenCalledWith(true));
      const [fijo] = await fijos();
      expect(fijo?.concepto.texto).toBe('Internet');
      expect(fijo?.estimado.centavos).toBe(900_000);
      expect(fijo?.categoria).toBe('Educación');
      expect(fijo?.fechaAlta.iso).toBe('2026-11-14');
      expect(mensajes.mostrar).toHaveBeenCalledWith('Internet agregado a los fijos');
    });

    it('RN-07: con la casilla tildada, el fijo queda en la plantilla', async () => {
      const { escribir, agregar, plantilla, modal } = await renderizar();
      await screen.findByLabelText('Concepto');
      escribir('Concepto', 'Internet');
      escribir('Monto estimado', '9000');
      await agregar();
      await vi.waitFor(() => expect(modal.dismiss).toHaveBeenCalledWith(true));
      expect(await plantilla()).toEqual([['Internet', 'Hogar']]);
    });

    it('RN-07: si se destilda, el fijo es solo para este período', async () => {
      const { escribir, agregar, plantilla, fijos, modal } = await renderizar();
      await screen.findByLabelText('Concepto');
      escribir('Concepto', 'Internet');
      escribir('Monto estimado', '9000');
      fireEvent.click(screen.getByLabelText(PLANTILLA));
      await agregar();
      await vi.waitFor(() => expect(modal.dismiss).toHaveBeenCalledWith(true));
      expect(await fijos()).toHaveLength(1);
      expect(await plantilla()).toEqual([]);
    });

    it('RN-11: el estimado puede ser cero', async () => {
      const { escribir, agregar, fijos, modal } = await renderizar();
      await screen.findByLabelText('Concepto');
      escribir('Concepto', 'Gimnasio');
      escribir('Monto estimado', '0');
      await agregar();
      await vi.waitFor(() => expect(modal.dismiss).toHaveBeenCalledWith(true));
      expect((await fijos())[0]?.estimado.centavos).toBe(0);
    });

    it.each`
      concepto      | estimado  | mensaje
      ${''}         | ${'9000'} | ${'Escribí un concepto para el gasto fijo.'}
      ${'Internet'} | ${''}     | ${'Ingresá el monto estimado (puede ser cero).'}
    `('§6.2: "$mensaje" y no agrega nada', async ({ concepto, estimado, mensaje }) => {
      const { escribir, agregar, fijos, conceptos, modal } = await renderizar();
      await screen.findByLabelText('Concepto');
      escribir('Concepto', concepto);
      escribir('Monto estimado', estimado);
      await agregar();
      expect(await screen.findByText(mensaje)).toBeInTheDocument();
      expect(modal.dismiss).not.toHaveBeenCalled();
      expect(await fijos()).toEqual([]);
      expect(await conceptos()).toEqual(['Colegio', 'Netflix', 'Uber', 'Alquiler']);
    });
  });

  describe('concepto con autocompletado (RN-35 a RN-37) y categoría propuesta (D-N2)', () => {
    it('RN-35: sugiere del catálogo de gastos, no del de ingresos', async () => {
      const { escribir } = await renderizar();
      await screen.findByLabelText('Concepto');
      escribir('Concepto', 'u');
      expect(await screen.findByRole('option', { name: /Uber/ })).toBeInTheDocument();
      expect(screen.queryByRole('option', { name: /Sueldo/ })).toBeNull();
    });

    it('D-N2: elegir un concepto de un fijo propone la categoría de ese fijo', async () => {
      const { elegir, categoriaElegida } = await renderizar();
      await screen.findByLabelText('Concepto');
      await elegir('cole', /Colegio/);
      expect(categoriaElegida()).toBe('Educación');
    });

    it('D-N2, RN-16: sin fijos con ese concepto, propone la del último gasto variable', async () => {
      const { elegir, categoriaElegida } = await renderizar();
      await screen.findByLabelText('Concepto');
      await elegir('net', /Netflix/);
      expect(categoriaElegida()).toBe('Ocio');
    });

    it('D-N2: sin historial, la sugerencia no cambia la categoría elegida a mano', async () => {
      const { elegir, categoriaElegida } = await renderizar();
      await screen.findByLabelText('Concepto');
      fireEvent.click(screen.getByRole('button', { name: 'Salud' }));
      await elegir('ub', /Uber/);
      expect(categoriaElegida()).toBe('Salud');
    });

    it('D-N2: sin historial y sin tocar la categoría, queda "Hogar"', async () => {
      const { elegir, categoriaElegida } = await renderizar();
      await screen.findByLabelText('Concepto');
      await elegir('ub', /Uber/);
      expect(categoriaElegida()).toBe('Hogar');
    });

    it('D-N2: un historial que dice "Hogar" lo propone aunque se haya elegido otra a mano', async () => {
      const { elegir, categoriaElegida } = await renderizar();
      await screen.findByLabelText('Concepto');
      fireEvent.click(screen.getByRole('button', { name: 'Salud' }));
      await elegir('alq', /Alquiler/);
      expect(categoriaElegida()).toBe('Hogar');
    });

    it('D-N2: «Usar» un concepto nuevo no cambia la categoría elegida', async () => {
      const { elegir, categoriaElegida } = await renderizar();
      await screen.findByLabelText('Concepto');
      fireEvent.click(screen.getByRole('button', { name: 'Salud' }));
      await elegir('Pileta', /Usar «Pileta»/);
      expect(categoriaElegida()).toBe('Salud');
    });

    it('RN-37: al agregar, un concepto nuevo entra al catálogo de gastos', async () => {
      const { escribir, agregar, conceptos, modal } = await renderizar();
      await screen.findByLabelText('Concepto');
      escribir('Concepto', 'Internet');
      escribir('Monto estimado', '9000');
      await agregar();
      await vi.waitFor(() => expect(modal.dismiss).toHaveBeenCalledWith(true));
      expect(await conceptos()).toEqual(['Colegio', 'Netflix', 'Uber', 'Alquiler', 'Internet']);
    });

    it('RN-34, RN-37: " UBER " no se duplica: se usa la escritura del catálogo', async () => {
      const { escribir, agregar, conceptos, fijos, mensajes, modal } = await renderizar();
      await screen.findByLabelText('Concepto');
      escribir('Concepto', ' UBER ');
      escribir('Monto estimado', '1000');
      await agregar();
      await vi.waitFor(() => expect(modal.dismiss).toHaveBeenCalledWith(true));
      expect((await fijos())[0]?.concepto.texto).toBe('Uber');
      expect(await conceptos()).toEqual(['Colegio', 'Netflix', 'Uber', 'Alquiler']);
      expect(mensajes.mostrar).toHaveBeenCalledWith('Uber agregado a los fijos');
    });

    it('RN-37: si la hoja se cierra sin agregar, el concepto nuevo no queda', async () => {
      const { escribir, conceptos, fixture } = await renderizar();
      await screen.findByLabelText('Concepto');
      escribir('Concepto', 'Pileta');
      fixture.destroy();
      expect(await conceptos()).toEqual(['Colegio', 'Netflix', 'Uber', 'Alquiler']);
    });
  });
});
