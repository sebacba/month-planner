import { ModalController, provideIonicAngular } from '@ionic/angular';
import { fireEvent, render, screen } from '@testing-library/angular';
import { unPeriodo } from '../../../../testing/builders/periodo.builder';
import { fecha } from '../../../../testing/fechas';
import { puertosEnMemoria } from '../../../../testing/puertos-en-memoria';
import { proveerPuertos } from '../../state/puertos';
import { MensajesService } from '../../ui/mensajes.service';
import { FinEstimadoComponent } from './fin-estimado.component';

/** Período del 01/11 al 30/11, con la hoja abierta en el día `hoy`. */
const renderizar = async (hoy = '2026-11-03') => {
  const puertos = puertosEnMemoria(hoy);
  await puertos.periodos.guardar(unPeriodo().desde('2026-11-01').hasta('2026-11-30').build());
  const mensajes = { mostrar: vi.fn() };
  const modal = { dismiss: vi.fn().mockResolvedValue(true) };
  const vista = await render(FinEstimadoComponent, {
    inputs: { hoy: fecha(hoy), finEstimado: fecha('2026-11-30') },
    providers: [
      provideIonicAngular({}),
      ...proveerPuertos(puertos),
      { provide: MensajesService, useValue: mensajes },
      { provide: ModalController, useValue: modal },
    ],
  });
  const campo = () => screen.getByLabelText('Fecha') as HTMLInputElement;
  const escribir = (valor: string) => {
    const input = campo();
    input.value = valor;
    fireEvent.input(input);
  };
  const guardar = async () => {
    fireEvent.click(screen.getByText('Guardar'));
    await vista.fixture.whenStable();
  };
  const fin = async () => (await puertos.periodos.abierto())?.finEstimado.iso;
  /** El error se ve, la hoja sigue abierta y no se guardó nada. */
  const comprobarError = async (mensaje: string) => {
    expect(await screen.findByRole('alert')).toHaveTextContent(mensaje);
    expect(modal.dismiss).not.toHaveBeenCalled();
    expect(mensajes.mostrar).not.toHaveBeenCalled();
    expect(await fin()).toBe('2026-11-30');
  };
  return { ...vista, puertos, mensajes, modal, campo, escribir, guardar, fin, comprobarError };
};

// H5.1 — P12 (RN-42).
describe('P12 — Fin estimado', () => {
  it('RN-42: explica para qué sirve y muestra la fecha actual, con hoy como mínimo', async () => {
    const { campo } = await renderizar();
    expect(screen.getByRole('heading', { name: 'Fin estimado del período' })).toBeInTheDocument();
    expect(
      screen.getByText(
        'Es la fecha hasta la que te tiene que alcanzar la plata, por ejemplo el día antes de cobrar. Solo se usa para repartir el presupuesto diario: el período termina cuando lo cerrás.',
      ),
    ).toBeInTheDocument();
    expect(campo()).toHaveAttribute('type', 'date');
    expect(campo()).toHaveValue('2026-11-30');
    expect(campo()).toHaveAttribute('min', '2026-11-03');
    // N7: sin máximo.
    expect(campo()).not.toHaveAttribute('max');
  });

  it('RN-42 (N4): si el fin ya pasó, muestra igual la fecha actual, con hoy como mínimo', async () => {
    const { campo } = await renderizar('2026-12-02');
    expect(campo()).toHaveValue('2026-11-30');
    expect(campo()).toHaveAttribute('min', '2026-12-02');
  });

  it('RN-42 (N4): guardar sin cambiar un fin que ya pasó muestra el error', async () => {
    const { guardar, comprobarError } = await renderizar('2026-12-02');
    await guardar();
    await comprobarError('Elegí una fecha desde hoy, 02/12, en adelante.');
  });

  it('RN-42: con el campo vacío muestra el mismo error y no guarda', async () => {
    const { escribir, guardar, comprobarError } = await renderizar();
    escribir('');
    await guardar();
    await comprobarError('Elegí una fecha desde hoy, 03/11, en adelante.');
  });

  it('RN-42: guarda la fecha, lo avisa y cierra la hoja', async () => {
    const { escribir, guardar, mensajes, modal, fin } = await renderizar();
    escribir('2026-12-10');
    await guardar();
    await vi.waitFor(() => expect(modal.dismiss).toHaveBeenCalledWith(true));
    expect(await fin()).toBe('2026-12-10');
    expect(mensajes.mostrar).toHaveBeenCalledWith(
      'El presupuesto ahora se reparte hasta el 10/12.',
    );
  });

  it('el error desaparece al corregir la fecha', async () => {
    const { escribir, guardar, comprobarError } = await renderizar();
    escribir('2026-11-02');
    await guardar();
    await comprobarError('Elegí una fecha desde hoy, 03/11, en adelante.');
    escribir('2026-12-10');
    expect(screen.queryByRole('alert')).toBeNull();
  });

  it('RN-42 (N5): si el día cambió con la hoja abierta, vale el día real', async () => {
    const { puertos, escribir, guardar, comprobarError } = await renderizar();
    puertos.reloj.avanzar(1);
    escribir('2026-11-03');
    await guardar();
    await comprobarError('Elegí una fecha desde hoy, 04/11, en adelante.');
  });
});
