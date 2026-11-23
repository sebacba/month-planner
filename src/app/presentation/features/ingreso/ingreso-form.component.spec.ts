import { ModalController, provideIonicAngular } from '@ionic/angular';
import { fireEvent, render, screen } from '@testing-library/angular';
import { unPeriodo } from '../../../../testing/builders/periodo.builder';
import { fecha } from '../../../../testing/fechas';
import { puertosEnMemoria } from '../../../../testing/puertos-en-memoria';
import { proveerPuertos } from '../../state/puertos';
import { MensajesService } from '../../ui/mensajes.service';
import { IngresoFormComponent } from './ingreso-form.component';

const renderizar = async () => {
  const puertos = puertosEnMemoria('2026-11-14');
  await puertos.periodos.guardar(unPeriodo().desde('2026-11-01').build());
  const mensajes = { mostrar: vi.fn() };
  const modal = { dismiss: vi.fn().mockResolvedValue(true) };
  const vista = await render(IngresoFormComponent, {
    inputs: { inicio: fecha('2026-11-01'), hoy: fecha('2026-11-14') },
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
  const guardar = async () => {
    fireEvent.click(screen.getByText('Guardar ingreso'));
    await vista.fixture.whenStable();
  };
  return { ...vista, puertos, mensajes, modal, campo, escribir, guardar };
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
