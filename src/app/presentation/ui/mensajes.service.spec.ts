import { TestBed } from '@angular/core/testing';
import { ToastController } from '@ionic/angular';
import { ID_BARRA_PESTANAS, MensajesService } from './mensajes.service';

interface BotonToast {
  readonly text: string;
  readonly role: string;
  readonly handler?: () => unknown;
}

interface OpcionesToast {
  readonly message: string;
  readonly duration: number;
  readonly positionAnchor?: HTMLElement;
  readonly buttons?: readonly BotonToast[];
}

/**
 * Toast simulado. `onDidDismiss` queda pendiente hasta llamar a `cerrar`, para poder comprobar
 * que la respuesta de «Deshacer» llega al tocar el botón y no al terminar la animación de salida.
 */
const preparar = () => {
  let cerrar!: (rol: string) => void;
  const alCerrar = new Promise<{ role: string }>((resolver) => {
    cerrar = (role) => resolver({ role });
  });
  const toast = {
    present: vi.fn().mockResolvedValue(undefined),
    onDidDismiss: vi.fn().mockReturnValue(alCerrar),
    dismiss: vi.fn(async () => {
      cerrar('');
      return true;
    }),
  };
  const toasts = { create: vi.fn().mockResolvedValue(toast) };
  TestBed.configureTestingModule({ providers: [{ provide: ToastController, useValue: toasts }] });
  /** Opciones con las que se creó el toast número `n` (desde 0). */
  const opciones = (n = 0): OpcionesToast => {
    const llamada = toasts.create.mock.calls[n] as [OpcionesToast] | undefined;
    if (!llamada) throw new Error(`No se creó el toast ${n}`);
    return llamada[0];
  };
  const tocarDeshacer = () => {
    const boton = opciones().buttons?.find((b) => b.role === 'deshacer');
    if (!boton?.handler) throw new Error('El botón "Deshacer" no tiene handler');
    boton.handler();
  };
  return {
    toast,
    toasts,
    cerrar,
    opciones,
    tocarDeshacer,
    mensajes: TestBed.inject(MensajesService),
  };
};

const conBarraDePestanas = (): HTMLElement => {
  const barra = document.createElement('ion-tab-bar');
  barra.id = ID_BARRA_PESTANAS;
  document.body.appendChild(barra);
  return barra;
};

/** Espera a que se resuelvan las promesas pendientes (create y present). */
const esperarMicrotareas = () => new Promise((resolver) => setTimeout(resolver));

describe('MensajesService (toasts, diseño funcional §2.4)', () => {
  afterEach(() => document.getElementById(ID_BARRA_PESTANAS)?.remove());

  it('muestra un mensaje temporal abajo', async () => {
    const { toast, toasts, mensajes } = preparar();
    await mensajes.mostrar('Gasto actualizado');
    expect(toasts.create).toHaveBeenCalledWith(
      expect.objectContaining({ message: 'Gasto actualizado', position: 'bottom' }),
    );
    expect(toast.present).toHaveBeenCalled();
  });

  it('RN-31: con "Deshacer", ofrece el botón durante 6 segundos', async () => {
    const { toasts, opciones, mensajes } = preparar();
    void mensajes.mostrarConDeshacer('Gasto eliminado');
    await esperarMicrotareas();
    expect(toasts.create).toHaveBeenCalledWith(
      expect.objectContaining({ message: 'Gasto eliminado', duration: 6000 }),
    );
    expect(opciones().buttons).toEqual([
      expect.objectContaining({ text: 'Deshacer', role: 'deshacer' }),
    ]);
  });

  it('RN-31: responde apenas se toca "Deshacer", sin esperar a que el toast termine de irse', async () => {
    const { tocarDeshacer, mensajes } = preparar();
    const respuesta = mensajes.mostrarConDeshacer('Gasto eliminado');
    await esperarMicrotareas();
    tocarDeshacer();
    // El toast todavía no se cerró (onDidDismiss sigue pendiente).
    expect(await respuesta).toBe(true);
  });

  it('RN-31: si el mensaje se va solo, no se deshace nada', async () => {
    const { cerrar, mensajes } = preparar();
    const respuesta = mensajes.mostrarConDeshacer('Gasto eliminado');
    await esperarMicrotareas();
    cerrar('timeout');
    expect(await respuesta).toBe(false);
  });

  it('se ubica por encima de la barra de pestañas cuando está en pantalla', async () => {
    const barra = conBarraDePestanas();
    const { opciones, mensajes } = preparar();
    await mensajes.mostrar('Gasto actualizado');
    void mensajes.mostrarConDeshacer('Gasto eliminado');
    await esperarMicrotareas();
    expect(opciones(0).positionAnchor).toBe(barra);
    expect(opciones(1).positionAnchor).toBe(barra);
  });

  it('sin barra de pestañas (P01), no se ancla a nada', async () => {
    const { opciones, mensajes } = preparar();
    await mensajes.mostrar('Período iniciado');
    expect(opciones().positionAnchor).toBeUndefined();
  });

  describe('descartar (N7)', () => {
    it('cierra el mensaje con "Deshacer" que está a la vista, sin deshacer', async () => {
      const { toast, mensajes } = preparar();
      const respuesta = mensajes.mostrarConDeshacer('Gasto eliminado');
      await esperarMicrotareas();
      await mensajes.descartar();
      expect(toast.dismiss).toHaveBeenCalledOnce();
      expect(await respuesta).toBe(false);
    });

    it('sin un mensaje con "Deshacer", no hace nada', async () => {
      const { toast, mensajes } = preparar();
      await mensajes.descartar();
      await mensajes.mostrar('Gasto actualizado');
      await mensajes.descartar();
      expect(toast.dismiss).not.toHaveBeenCalled();
    });

    it('no cierra un mensaje que ya se fue', async () => {
      const { toast, cerrar, mensajes } = preparar();
      const respuesta = mensajes.mostrarConDeshacer('Gasto eliminado');
      await esperarMicrotareas();
      cerrar('timeout');
      await respuesta;
      await esperarMicrotareas();
      await mensajes.descartar();
      expect(toast.dismiss).not.toHaveBeenCalled();
    });

    it('si se fue uno anterior, igual cierra el que sigue a la vista', async () => {
      const { toasts, mensajes } = preparar();
      const crear = () => {
        let irse!: () => void;
        const alCerrar = new Promise<void>((resolver) => (irse = resolver));
        return {
          irse,
          present: vi.fn().mockResolvedValue(undefined),
          onDidDismiss: vi.fn().mockReturnValue(alCerrar),
          dismiss: vi.fn(async () => irse()),
        };
      };
      const [primero, segundo] = [crear(), crear()];
      toasts.create.mockResolvedValueOnce(primero).mockResolvedValueOnce(segundo);
      void mensajes.mostrarConDeshacer('Gasto eliminado');
      await esperarMicrotareas();
      void mensajes.mostrarConDeshacer('Ingreso eliminado');
      await esperarMicrotareas();
      primero.irse();
      await esperarMicrotareas();
      await mensajes.descartar();
      expect(segundo.dismiss).toHaveBeenCalledOnce();
    });

    it('con dos mensajes con "Deshacer" a la vista, cierra los dos, sin deshacer (T12)', async () => {
      const { toasts, mensajes } = preparar();
      const crear = () => {
        let irse!: () => void;
        const alCerrar = new Promise<void>((resolver) => (irse = resolver));
        return {
          present: vi.fn().mockResolvedValue(undefined),
          onDidDismiss: vi.fn().mockReturnValue(alCerrar),
          dismiss: vi.fn(async () => irse()),
        };
      };
      const [primero, segundo] = [crear(), crear()];
      toasts.create.mockResolvedValueOnce(primero).mockResolvedValueOnce(segundo);
      const respuestas = [
        mensajes.mostrarConDeshacer('Gasto eliminado'),
        mensajes.mostrarConDeshacer('Ingreso eliminado'),
      ];
      await esperarMicrotareas();
      await mensajes.descartar();
      expect(primero.dismiss).toHaveBeenCalledOnce();
      expect(segundo.dismiss).toHaveBeenCalledOnce();
      expect(await Promise.all(respuestas)).toEqual([false, false]);
    });
  });
});
