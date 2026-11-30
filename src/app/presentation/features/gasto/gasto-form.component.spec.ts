import { ModalController, provideIonicAngular } from '@ionic/angular';
import { fireEvent, render, screen } from '@testing-library/angular';
import { textosDe, unCatalogo } from '../../../../testing/builders/catalogo.builder';
import { unPeriodo } from '../../../../testing/builders/periodo.builder';
import { fecha } from '../../../../testing/fechas';
import { puertosEnMemoria } from '../../../../testing/puertos-en-memoria';
import { proveerPuertos } from '../../state/puertos';
import { GastoDto } from '../../../application/dto/gasto.dto';
import { ConfirmarEliminacionService } from '../../ui/confirmar-eliminacion.service';
import { MensajesService } from '../../ui/mensajes.service';
import { GastoFormComponent } from './gasto-form.component';

const GASTO_GUARDADO: GastoDto = {
  id: 'gasto-1',
  fecha: fecha('2026-11-13'),
  concepto: 'Uber',
  categoria: 'Transporte',
  monto: 450_000,
};

const renderizar = async (gasto: GastoDto | null = null) => {
  const puertos = puertosEnMemoria('2026-11-14');
  await puertos.periodos.guardar(
    unPeriodo()
      .desde('2026-11-01')
      .conGasto('2026-11-13', 4_500, 'Uber', 'Transporte')
      .conGasto('2026-11-14', 100)
      .build(),
  );
  await puertos.catalogos.guardar(unCatalogo('gasto', 'Uber'));
  await puertos.catalogos.guardar(unCatalogo('ingreso', 'Sueldo'));
  const mensajes = { mostrar: vi.fn(), mostrarConDeshacer: vi.fn().mockResolvedValue(false) };
  const confirmacion = { confirmar: vi.fn().mockResolvedValue(true) };
  const modal = { dismiss: vi.fn().mockResolvedValue(true) };
  const vista = await render(GastoFormComponent, {
    inputs: { inicio: fecha('2026-11-01'), hoy: fecha('2026-11-14'), gasto },
    providers: [
      provideIonicAngular({}),
      ...proveerPuertos(puertos),
      { provide: MensajesService, useValue: mensajes },
      { provide: ConfirmarEliminacionService, useValue: confirmacion },
      { provide: ModalController, useValue: modal },
    ],
  });
  const campo = (etiqueta: string) => screen.getByLabelText(etiqueta) as HTMLInputElement;
  const escribir = (etiqueta: string, texto: string) => {
    const input = campo(etiqueta);
    input.value = texto;
    fireEvent.input(input);
  };
  const guardar = async () => {
    fireEvent.click(screen.getByText('Guardar gasto'));
    await vista.fixture.whenStable();
  };
  /** H3.3: escribe en Concepto y toca (pointerdown, T5) la opción de la lista que coincide. */
  const elegir = async (texto: string, opcion: RegExp) => {
    escribir('Concepto', texto);
    const elegida = await screen.findByRole('option', { name: opcion });
    fireEvent.pointerDown(elegida);
    await vista.fixture.whenStable();
  };
  const conceptos = async (tipo: 'gasto' | 'ingreso') =>
    textosDe(await puertos.catalogos.obtener(tipo));
  const categoriaElegida = () =>
    screen
      .getAllByRole('button', { pressed: true })
      .map((b) => b.textContent?.trim())
      .join();
  const gastos = async () => (await puertos.periodos.abierto())?.gastos.slice(2) ?? [];
  const todos = async () => (await puertos.periodos.abierto())?.gastos ?? [];
  return {
    ...vista,
    puertos,
    mensajes,
    confirmacion,
    modal,
    campo,
    escribir,
    guardar,
    gastos,
    todos,
    elegir,
    conceptos,
    categoriaElegida,
  };
};

describe('P05 — Nuevo gasto', () => {
  it('muestra los campos, con "Otros" y la fecha de hoy por defecto', async () => {
    const { campo } = await renderizar();
    expect(await screen.findByText('Nuevo gasto')).toBeInTheDocument();
    expect(campo('Monto')).toHaveValue('');
    expect(campo('Concepto')).toHaveValue('');
    expect(campo('Concepto')).toHaveAttribute(
      'placeholder',
      'Opcional · por ejemplo Uber o Verdulería',
    );
    expect(campo('Concepto')).toHaveAttribute('maxlength', '40');
    expect(screen.getByRole('button', { name: 'Otros' })).toHaveAttribute('aria-pressed', 'true');
    expect(campo('Fecha')).toHaveValue('2026-11-14');
    expect(campo('Fecha')).toHaveAttribute('min', '2026-11-01');
    expect(campo('Fecha')).toHaveAttribute('max', '2026-11-14');
  });

  it('RN-15: guarda el gasto con su categoría, lo avisa y cierra la hoja', async () => {
    const { escribir, guardar, gastos, mensajes, modal } = await renderizar();
    escribir('Monto', '4500');
    escribir('Concepto', 'Uber');
    fireEvent.click(screen.getByRole('button', { name: 'Transporte' }));
    await guardar();
    await vi.waitFor(() => expect(modal.dismiss).toHaveBeenCalledWith(true));
    const [gasto] = await gastos();
    expect(gasto?.monto.centavos).toBe(450_000);
    expect(gasto?.concepto?.texto).toBe('Uber');
    expect(gasto?.categoria).toBe('Transporte');
    expect(gasto?.fecha.iso).toBe('2026-11-14');
    expect(mensajes.mostrar).toHaveBeenCalledWith(
      expect.stringMatching(/^Gasto de \$\s4\.500 guardado$/),
    );
  });

  it('RN-29: el concepto es opcional y la categoría por defecto es "Otros"', async () => {
    const { escribir, guardar, gastos, modal } = await renderizar();
    escribir('Monto', '100');
    await guardar();
    await vi.waitFor(() => expect(modal.dismiss).toHaveBeenCalledWith(true));
    const [gasto] = await gastos();
    expect(gasto?.concepto).toBeNull();
    expect(gasto?.categoria).toBe('Otros');
  });

  it('RN-15: sin monto, avisa y no guarda', async () => {
    const { guardar, gastos, modal } = await renderizar();
    await guardar();
    expect(await screen.findByText('Ingresá un monto mayor a cero.')).toBeInTheDocument();
    expect(await gastos()).toEqual([]);
    expect(modal.dismiss).not.toHaveBeenCalled();
  });

  it.each(['2026-10-20', '2026-11-20', ''])(
    'RN-03, RN-04: con la fecha "%s" fuera de rango, avisa y no guarda',
    async (valor) => {
      const { escribir, guardar, modal } = await renderizar();
      escribir('Monto', '1000');
      escribir('Fecha', valor);
      await guardar();
      expect(
        await screen.findByText('La fecha tiene que estar entre el 01/11 y el 14/11.'),
      ).toBeInTheDocument();
      expect(modal.dismiss).not.toHaveBeenCalled();
    },
  );

  it('el error de un campo desaparece al corregirlo', async () => {
    const { escribir, guardar } = await renderizar();
    await guardar();
    expect(await screen.findByText('Ingresá un monto mayor a cero.')).toBeInTheDocument();
    escribir('Monto', '5');
    expect(screen.queryByText('Ingresá un monto mayor a cero.')).toBeNull();
  });
});

describe('P05 — Editar gasto', () => {
  it('muestra los datos del gasto y las acciones de edición', async () => {
    const { campo } = await renderizar(GASTO_GUARDADO);
    expect(await screen.findByText('Editar gasto')).toBeInTheDocument();
    expect(campo('Monto')).toHaveValue('4.500');
    expect(campo('Concepto')).toHaveValue('Uber');
    expect(campo('Fecha')).toHaveValue('2026-11-13');
    expect(screen.getByRole('button', { name: 'Transporte' })).toHaveAttribute(
      'aria-pressed',
      'true',
    );
    expect(screen.getByText('Guardar cambios')).toBeInTheDocument();
    expect(screen.getByText('Eliminar')).toBeInTheDocument();
    expect(screen.queryByText('Guardar gasto')).toBeNull();
  });

  it('RN-17: "Guardar cambios" corrige el gasto, lo avisa y cierra la hoja', async () => {
    const { escribir, todos, mensajes, modal, fixture } = await renderizar(GASTO_GUARDADO);
    escribir('Monto', '5000');
    fireEvent.click(screen.getByRole('button', { name: 'Ocio' }));
    fireEvent.click(screen.getByText('Guardar cambios'));
    await fixture.whenStable();
    await vi.waitFor(() => expect(modal.dismiss).toHaveBeenCalledWith(true));
    const [gasto] = await todos();
    expect(gasto?.monto.centavos).toBe(500_000);
    expect(gasto?.categoria).toBe('Ocio');
    expect(gasto?.fecha.iso).toBe('2026-11-13');
    expect(mensajes.mostrar).toHaveBeenCalledWith('Gasto actualizado');
  });

  it('RN-03: una corrección inválida avisa y no cierra la hoja', async () => {
    const { escribir, modal, fixture } = await renderizar(GASTO_GUARDADO);
    escribir('Fecha', '2026-10-01');
    fireEvent.click(screen.getByText('Guardar cambios'));
    await fixture.whenStable();
    expect(
      await screen.findByText('La fecha tiene que estar entre el 01/11 y el 14/11.'),
    ).toBeInTheDocument();
    expect(modal.dismiss).not.toHaveBeenCalled();
  });

  it('RN-31: si se cancela la confirmación, no elimina nada', async () => {
    const { confirmacion, todos, modal, fixture } = await renderizar(GASTO_GUARDADO);
    confirmacion.confirmar.mockResolvedValue(false);
    fireEvent.click(screen.getByText('Eliminar'));
    await fixture.whenStable();
    await vi.waitFor(() => expect(confirmacion.confirmar).toHaveBeenCalled());
    expect(await todos()).toHaveLength(2);
    expect(modal.dismiss).not.toHaveBeenCalled();
  });

  it('RN-31: confirmar elimina, cierra la hoja y ofrece "Deshacer"', async () => {
    const { todos, mensajes, modal, fixture } = await renderizar(GASTO_GUARDADO);
    fireEvent.click(screen.getByText('Eliminar'));
    await fixture.whenStable();
    await vi.waitFor(() => expect(modal.dismiss).toHaveBeenCalledWith(true));
    expect((await todos()).map((g) => g.id)).toEqual(['gasto-2']);
    expect(mensajes.mostrarConDeshacer).toHaveBeenCalledWith('Gasto eliminado');
  });

  it('RN-31: "Deshacer" restaura el gasto eliminado', async () => {
    const { todos, mensajes, fixture } = await renderizar(GASTO_GUARDADO);
    mensajes.mostrarConDeshacer.mockResolvedValue(true);
    fireEvent.click(screen.getByText('Eliminar'));
    await fixture.whenStable();
    await vi.waitFor(async () =>
      expect((await todos()).map((g) => g.id)).toEqual(['gasto-1', 'gasto-2']),
    );
  });
});

describe('P05 — Concepto con autocompletado (H3.3) y categoría sugerida (H3.4)', () => {
  it('RN-35, RN-36: al escribir, sugiere los conceptos de gastos con su cantidad de usos', async () => {
    const { escribir } = await renderizar();
    escribir('Concepto', 'ub');
    const uber = await screen.findByRole('option', { name: /Uber/ });
    expect(uber).toHaveTextContent(/1 uso(?!s)/);
  });

  it('RN-35: no sugiere los conceptos de ingresos', async () => {
    const { escribir } = await renderizar();
    escribir('Concepto', 'su');
    expect(await screen.findByRole('option', { name: /Usar «su»/ })).toBeInTheDocument();
    expect(screen.queryByRole('option', { name: /Sueldo/ })).toBeNull();
  });

  it('RN-16: elegir "Uber" pone la última categoría usada con él (Transporte)', async () => {
    const { elegir, categoriaElegida } = await renderizar();
    expect(categoriaElegida()).toBe('Otros');
    await elegir('ub', /Uber/);
    expect(categoriaElegida()).toBe('Transporte');
  });

  it('RN-16 (decisión 5): elegir una sugerencia pone su categoría aunque se haya elegido otra a mano', async () => {
    const { elegir, categoriaElegida } = await renderizar();
    fireEvent.click(screen.getByRole('button', { name: 'Salud' }));
    await elegir('ub', /Uber/);
    expect(categoriaElegida()).toBe('Transporte');
  });

  it('RN-16 (decisión 5): «Usar» un concepto nuevo pone "Otros"', async () => {
    const { elegir, categoriaElegida } = await renderizar();
    fireEvent.click(screen.getByRole('button', { name: 'Salud' }));
    await elegir('Pizza', /Usar «Pizza»/);
    expect(categoriaElegida()).toBe('Otros');
  });

  it('RN-16 (decisión 5): borrar el concepto no cambia la categoría', async () => {
    const { elegir, escribir, categoriaElegida } = await renderizar();
    await elegir('ub', /Uber/);
    escribir('Concepto', '');
    expect(categoriaElegida()).toBe('Transporte');
  });

  it('RN-16: el usuario puede cambiar la categoría propuesta antes de guardar', async () => {
    const { elegir, escribir, guardar, gastos, modal } = await renderizar();
    escribir('Monto', '3000');
    await elegir('ub', /Uber/);
    fireEvent.click(screen.getByRole('button', { name: 'Ocio' }));
    await guardar();
    await vi.waitFor(() => expect(modal.dismiss).toHaveBeenCalledWith(true));
    const [gasto] = await gastos();
    expect(gasto?.concepto?.texto).toBe('Uber');
    expect(gasto?.categoria).toBe('Ocio');
  });

  it('RN-37: guardar con «Usar «Pizza»» agrega el concepto al catálogo de gastos', async () => {
    const { elegir, escribir, guardar, conceptos, modal } = await renderizar();
    escribir('Monto', '9000');
    await elegir('Pizza', /Usar «Pizza»/);
    fireEvent.click(screen.getByRole('button', { name: 'Salidas' }));
    await guardar();
    await vi.waitFor(() => expect(modal.dismiss).toHaveBeenCalledWith(true));
    expect(await conceptos('gasto')).toEqual(['Uber', 'Pizza']);
    expect(await conceptos('ingreso')).toEqual(['Sueldo']);
  });

  it('RN-37 (decisión 6): guardar con el texto escrito, sin tocar «Usar», equivale a usarlo', async () => {
    const { escribir, guardar, gastos, conceptos, modal } = await renderizar();
    escribir('Monto', '9000');
    escribir('Concepto', 'Pizza');
    await guardar();
    await vi.waitFor(() => expect(modal.dismiss).toHaveBeenCalledWith(true));
    expect((await gastos())[0]?.concepto?.texto).toBe('Pizza');
    expect(await conceptos('gasto')).toEqual(['Uber', 'Pizza']);
  });

  it('RN-37: si la hoja se cierra sin guardar, el concepto nuevo no se agrega', async () => {
    const { elegir, conceptos, gastos } = await renderizar();
    await elegir('Pizza', /Usar «Pizza»/);
    expect(await conceptos('gasto')).toEqual(['Uber']);
    expect(await gastos()).toEqual([]);
  });

  it('RN-37: si el gasto no se guarda por un error, el concepto nuevo no se agrega', async () => {
    const { escribir, guardar, conceptos } = await renderizar();
    escribir('Concepto', 'Pizza');
    await guardar();
    expect(await screen.findByText('Ingresá un monto mayor a cero.')).toBeInTheDocument();
    expect(await conceptos('gasto')).toEqual(['Uber']);
  });

  it('RN-34, RN-37: " UBER " no se duplica: se guarda con la escritura del catálogo', async () => {
    const { escribir, guardar, gastos, conceptos, modal } = await renderizar();
    escribir('Monto', '3000');
    escribir('Concepto', ' UBER ');
    expect(await screen.findByRole('option', { name: /Uber/ })).toBeInTheDocument();
    expect(screen.queryByRole('option', { name: /Usar/ })).toBeNull();
    await guardar();
    await vi.waitFor(() => expect(modal.dismiss).toHaveBeenCalledWith(true));
    expect((await gastos())[0]?.concepto?.texto).toBe('Uber');
    expect(await conceptos('gasto')).toEqual(['Uber']);
  });

  it('en edición, el campo muestra el concepto del gasto sin abrir la lista', async () => {
    const { campo } = await renderizar(GASTO_GUARDADO);
    expect(campo('Concepto')).toHaveValue('Uber');
    expect(screen.queryByRole('listbox')).toBeNull();
  });

  it('RN-37 (decisión 4): en edición, cambiar a un concepto nuevo lo agrega al catálogo', async () => {
    const { escribir, conceptos, modal, fixture } = await renderizar(GASTO_GUARDADO);
    escribir('Concepto', 'Taxi');
    fireEvent.click(screen.getByText('Guardar cambios'));
    await fixture.whenStable();
    await vi.waitFor(() => expect(modal.dismiss).toHaveBeenCalledWith(true));
    expect(await conceptos('gasto')).toEqual(['Uber', 'Taxi']);
  });
});
