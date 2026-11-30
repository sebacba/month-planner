import { ModalController, provideIonicAngular } from '@ionic/angular';
import { fireEvent, render, screen } from '@testing-library/angular';
import { textosDe, unCatalogo } from '../../../../testing/builders/catalogo.builder';
import { unPeriodo } from '../../../../testing/builders/periodo.builder';
import { fecha } from '../../../../testing/fechas';
import { puertosEnMemoria } from '../../../../testing/puertos-en-memoria';
import { proveerPuertos } from '../../state/puertos';
import { IngresoDto } from '../../../application/dto/ingreso.dto';
import { ConfirmarEliminacionService } from '../../ui/confirmar-eliminacion.service';
import { MensajesService } from '../../ui/mensajes.service';
import { IngresoFormComponent } from './ingreso-form.component';

const INGRESO_GUARDADO: IngresoDto = {
  id: 'ingreso-1',
  fecha: fecha('2026-11-01'),
  concepto: 'Sueldo',
  monto: 30_000_000,
};

const renderizar = async (ingreso: IngresoDto | null = null) => {
  const puertos = puertosEnMemoria('2026-11-14');
  const base = unPeriodo().desde('2026-11-01');
  await puertos.periodos.guardar(
    (ingreso === null ? base : base.conIngreso('2026-11-01', 300_000, 'Sueldo')).build(),
  );
  await puertos.catalogos.guardar(unCatalogo('ingreso', 'Sueldo'));
  await puertos.catalogos.guardar(unCatalogo('gasto', 'Super'));
  const mensajes = { mostrar: vi.fn(), mostrarConDeshacer: vi.fn().mockResolvedValue(false) };
  const confirmacion = { confirmar: vi.fn().mockResolvedValue(true) };
  const modal = { dismiss: vi.fn().mockResolvedValue(true) };
  const vista = await render(IngresoFormComponent, {
    inputs: { inicio: fecha('2026-11-01'), hoy: fecha('2026-11-14'), ingreso },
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
    fireEvent.click(screen.getByText('Guardar ingreso'));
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
  const ingresos = async () => (await puertos.periodos.abierto())?.ingresos ?? [];
  return {
    ...vista,
    puertos,
    mensajes,
    confirmacion,
    modal,
    campo,
    escribir,
    guardar,
    ingresos,
    elegir,
    conceptos,
  };
};

describe('P04 — Nuevo ingreso', () => {
  it('muestra los campos, con la fecha de hoy y el rango permitido', async () => {
    const { campo } = await renderizar();
    expect(await screen.findByText('Nuevo ingreso')).toBeInTheDocument();
    expect(campo('Monto')).toHaveValue('');
    expect(campo('Concepto')).toHaveValue('');
    expect(campo('Fecha')).toHaveValue('2026-11-14');
    expect(campo('Fecha')).toHaveAttribute('min', '2026-11-01');
    expect(campo('Fecha')).toHaveAttribute('max', '2026-11-14');
    expect(
      screen.getByText(
        'Suma al disponible desde esta fecha. No cambia el presupuesto de los días anteriores.',
      ),
    ).toBeInTheDocument();
  });

  it('RN-39: el concepto admite hasta 40 caracteres', async () => {
    const { campo } = await renderizar();
    expect(campo('Concepto')).toHaveAttribute('maxlength', '40');
  });

  it('RN-14: guarda el ingreso, lo avisa y cierra la hoja', async () => {
    const { escribir, guardar, puertos, mensajes, modal } = await renderizar();
    escribir('Monto', '2800000');
    escribir('Concepto', 'Sueldo');
    await guardar();
    await vi.waitFor(() => expect(modal.dismiss).toHaveBeenCalledWith(true));
    const [ingreso] = (await puertos.periodos.abierto())?.ingresos ?? [];
    expect(ingreso?.monto.centavos).toBe(280_000_000);
    expect(ingreso?.concepto.texto).toBe('Sueldo');
    expect(ingreso?.fecha.iso).toBe('2026-11-14');
    expect(mensajes.mostrar).toHaveBeenCalledWith(
      expect.stringMatching(/^Ingreso de \$\s2\.800\.000 guardado$/),
    );
  });

  it('RN-14: sin monto, avisa y no guarda', async () => {
    const { escribir, guardar, puertos, modal } = await renderizar();
    escribir('Concepto', 'Sueldo');
    await guardar();
    expect(await screen.findByText('Ingresá un monto mayor a cero.')).toBeInTheDocument();
    expect((await puertos.periodos.abierto())?.ingresos).toEqual([]);
    expect(modal.dismiss).not.toHaveBeenCalled();
  });

  it('RN-29: sin concepto, avisa y no guarda', async () => {
    const { escribir, guardar, modal } = await renderizar();
    escribir('Monto', '1000');
    await guardar();
    expect(
      await screen.findByText('Escribí un concepto, por ejemplo «Sueldo».'),
    ).toBeInTheDocument();
    expect(modal.dismiss).not.toHaveBeenCalled();
  });

  it.each(['2026-10-20', '2026-11-20', ''])(
    'RN-03, RN-04: con la fecha "%s" fuera de rango, avisa y no guarda',
    async (valor) => {
      const { escribir, guardar, modal } = await renderizar();
      escribir('Monto', '1000');
      escribir('Concepto', 'Sueldo');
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
    escribir('Concepto', 'Sueldo');
    await guardar();
    expect(await screen.findByText('Ingresá un monto mayor a cero.')).toBeInTheDocument();
    escribir('Monto', '5');
    expect(screen.queryByText('Ingresá un monto mayor a cero.')).toBeNull();
  });
});

describe('P04 — Editar ingreso', () => {
  it('muestra los datos del ingreso y las acciones de edición', async () => {
    const { campo } = await renderizar(INGRESO_GUARDADO);
    expect(await screen.findByText('Editar ingreso')).toBeInTheDocument();
    expect(campo('Monto')).toHaveValue('300.000');
    expect(campo('Concepto')).toHaveValue('Sueldo');
    expect(campo('Fecha')).toHaveValue('2026-11-01');
    expect(screen.getByText('Guardar cambios')).toBeInTheDocument();
    expect(screen.getByText('Eliminar')).toBeInTheDocument();
  });

  it('RN-17: "Guardar cambios" corrige el ingreso, lo avisa y cierra la hoja', async () => {
    const { escribir, ingresos, mensajes, modal, fixture } = await renderizar(INGRESO_GUARDADO);
    escribir('Monto', '310000');
    fireEvent.click(screen.getByText('Guardar cambios'));
    await fixture.whenStable();
    await vi.waitFor(() => expect(modal.dismiss).toHaveBeenCalledWith(true));
    expect((await ingresos())[0]?.monto.centavos).toBe(31_000_000);
    expect(mensajes.mostrar).toHaveBeenCalledWith('Ingreso actualizado');
  });

  it('RN-31: si se cancela la confirmación, no elimina nada', async () => {
    const { confirmacion, ingresos, modal, fixture } = await renderizar(INGRESO_GUARDADO);
    confirmacion.confirmar.mockResolvedValue(false);
    fireEvent.click(screen.getByText('Eliminar'));
    await fixture.whenStable();
    await vi.waitFor(() => expect(confirmacion.confirmar).toHaveBeenCalled());
    expect(await ingresos()).toHaveLength(1);
    expect(modal.dismiss).not.toHaveBeenCalled();
  });

  it('RN-31: confirmar elimina y "Deshacer" lo restaura', async () => {
    const { ingresos, mensajes, modal, fixture } = await renderizar(INGRESO_GUARDADO);
    mensajes.mostrarConDeshacer.mockResolvedValue(true);
    fireEvent.click(screen.getByText('Eliminar'));
    await fixture.whenStable();
    await vi.waitFor(() => expect(modal.dismiss).toHaveBeenCalledWith(true));
    expect(mensajes.mostrarConDeshacer).toHaveBeenCalledWith('Ingreso eliminado');
    await vi.waitFor(async () => expect(await ingresos()).toHaveLength(1));
  });
});

describe('P04 — Concepto con autocompletado (H3.3)', () => {
  it('RN-35, RN-36: sugiere solo los conceptos de ingresos, con su cantidad de usos', async () => {
    const { escribir } = await renderizar();
    escribir('Concepto', 'su');
    const sueldo = await screen.findByRole('option', { name: /Sueldo/ });
    expect(sueldo).toHaveTextContent('0 usos');
    expect(screen.queryByRole('option', { name: /Super/ })).toBeNull();
  });

  it('RN-37: elegir una sugerencia pone el concepto con su escritura original', async () => {
    const { elegir, campo } = await renderizar();
    await elegir('SUEL', /Sueldo/);
    expect(campo('Concepto')).toHaveValue('Sueldo');
  });

  it('RN-37: guardar con un concepto nuevo lo agrega al catálogo de ingresos, y no al de gastos', async () => {
    const { escribir, elegir, guardar, conceptos, modal } = await renderizar();
    escribir('Monto', '50000');
    await elegir('Aguinaldo', /Usar «Aguinaldo»/);
    await guardar();
    await vi.waitFor(() => expect(modal.dismiss).toHaveBeenCalledWith(true));
    expect(await conceptos('ingreso')).toEqual(['Sueldo', 'Aguinaldo']);
    expect(await conceptos('gasto')).toEqual(['Super']);
  });

  it('RN-37 (decisión 6): guardar con el texto escrito, sin tocar «Usar», equivale a usarlo', async () => {
    const { escribir, guardar, conceptos, modal } = await renderizar();
    escribir('Monto', '50000');
    escribir('Concepto', 'Aguinaldo');
    await guardar();
    await vi.waitFor(() => expect(modal.dismiss).toHaveBeenCalledWith(true));
    expect(await conceptos('ingreso')).toEqual(['Sueldo', 'Aguinaldo']);
  });

  it('RN-37: si la hoja se cierra sin guardar, el concepto nuevo no se agrega', async () => {
    const { elegir, conceptos } = await renderizar();
    await elegir('Aguinaldo', /Usar «Aguinaldo»/);
    expect(await conceptos('ingreso')).toEqual(['Sueldo']);
  });

  it('RN-34, RN-37: " SUELDO " no se duplica: se guarda con la escritura del catálogo', async () => {
    const { escribir, guardar, ingresos, conceptos, modal } = await renderizar();
    escribir('Monto', '50000');
    escribir('Concepto', ' SUELDO ');
    expect(await screen.findByRole('option', { name: /Sueldo/ })).toBeInTheDocument();
    expect(screen.queryByRole('option', { name: /Usar/ })).toBeNull();
    await guardar();
    await vi.waitFor(() => expect(modal.dismiss).toHaveBeenCalledWith(true));
    expect((await ingresos())[0]?.concepto.texto).toBe('Sueldo');
    expect(await conceptos('ingreso')).toEqual(['Sueldo']);
  });

  it('RN-37 (decisión 4): en edición, cambiar a un concepto nuevo lo agrega al catálogo', async () => {
    const { escribir, conceptos, modal, fixture } = await renderizar(INGRESO_GUARDADO);
    escribir('Concepto', 'Aguinaldo');
    fireEvent.click(screen.getByText('Guardar cambios'));
    await fixture.whenStable();
    await vi.waitFor(() => expect(modal.dismiss).toHaveBeenCalledWith(true));
    expect(await conceptos('ingreso')).toEqual(['Sueldo', 'Aguinaldo']);
  });
});
