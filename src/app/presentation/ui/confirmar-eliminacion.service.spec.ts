import { TestBed } from '@angular/core/testing';
import { AlertController } from '@ionic/angular';
import { ConfirmarEliminacionService } from './confirmar-eliminacion.service';

const preparar = (rolAlCerrar: string | undefined) => {
  const dialogo = {
    present: vi.fn().mockResolvedValue(undefined),
    onDidDismiss: vi.fn().mockResolvedValue({ role: rolAlCerrar }),
  };
  const alertas = { create: vi.fn().mockResolvedValue(dialogo) };
  TestBed.configureTestingModule({ providers: [{ provide: AlertController, useValue: alertas }] });
  return { dialogo, alertas, confirmar: TestBed.inject(ConfirmarEliminacionService) };
};

describe('ConfirmarEliminacionService (diseño funcional §8.1, RN-31)', () => {
  it('muestra el diálogo "¿Eliminar este movimiento?" con Cancelar y Eliminar', async () => {
    const { alertas, dialogo, confirmar } = preparar('cancel');
    await confirmar.confirmar();
    expect(alertas.create).toHaveBeenCalledWith({
      header: '¿Eliminar este movimiento?',
      buttons: [
        { text: 'Cancelar', role: 'cancel' },
        { text: 'Eliminar', role: 'destructive', cssClass: 'boton-destructivo' },
      ],
    });
    expect(dialogo.present).toHaveBeenCalled();
  });

  it('"Eliminar" confirma', async () => {
    expect(await preparar('destructive').confirmar.confirmar()).toBe(true);
  });

  it.each(['cancel', 'backdrop', undefined])('"%s" no confirma', async (rol) => {
    expect(await preparar(rol).confirmar.confirmar()).toBe(false);
  });
});
