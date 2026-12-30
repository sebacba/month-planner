import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { ModalController } from '@ionic/angular';
import { HojasService } from './hojas.service';

@Component({ selector: 'app-hoja-de-prueba', template: '' })
class HojaDePrueba {}

/**
 * Hoja simulada. Como en Ionic, `onWillDismiss` solo se entera de un cierre posterior a la llamada:
 * si se la llama tarde, queda pendiente para siempre.
 */
const nuevaHoja = () => {
  const oyentes: ((detalle: { data?: unknown }) => void)[] = [];
  return {
    present: vi.fn().mockResolvedValue(undefined),
    onWillDismiss: vi.fn(() => new Promise<{ data?: unknown }>((r) => oyentes.push(r))),
    cerrar: (data?: unknown) => oyentes.splice(0).forEach((avisar) => avisar({ data })),
  };
};

const preparar = () => {
  const creadas: ReturnType<typeof nuevaHoja>[] = [];
  const modales = {
    create: vi.fn(async () => {
      const hoja = nuevaHoja();
      creadas.push(hoja);
      return hoja;
    }),
  };
  TestBed.configureTestingModule({
    providers: [{ provide: ModalController, useValue: modales }],
  });
  const hoja = (n: number) => {
    const creada = creadas[n];
    if (!creada) throw new Error(`No se creó la hoja ${n}`);
    return creada;
  };
  return { modales, hoja, hojas: TestBed.inject(HojasService) };
};

/** Espera a que se resuelvan las promesas pendientes (create y present). */
const esperarMicrotareas = () => new Promise((resolver) => setTimeout(resolver));

/** Resultado de una apertura, o 'pendiente' si la hoja sigue abierta. */
const resultadoDe = (apertura: Promise<boolean>) =>
  Promise.race([apertura, esperarMicrotareas().then(() => 'pendiente' as const)]);

describe('HojasService (hojas inferiores, diseño funcional §2.1)', () => {
  it('abre el componente con sus datos como hoja inferior', async () => {
    const { hojas, modales, hoja } = preparar();
    void hojas.abrir(HojaDePrueba, { id: 'x' });
    await esperarMicrotareas();
    expect(modales.create).toHaveBeenCalledExactlyOnceWith(
      expect.objectContaining({
        component: HojaDePrueba,
        componentProps: { id: 'x' },
        cssClass: 'hoja-inferior',
      }),
    );
    expect(hoja(0).present).toHaveBeenCalledOnce();
  });

  it.each([
    ['true si se cerró después de guardar', true, true],
    ['false si se cerró sin guardar', false, false],
    ['false si se tocó afuera, sin datos', undefined, false],
  ])('devuelve %s', async (_caso, data, esperado) => {
    const { hojas, hoja } = preparar();
    const apertura = hojas.abrir(HojaDePrueba, {});
    await esperarMicrotareas();
    hoja(0).cerrar(data);
    expect(await resultadoDe(apertura)).toBe(esperado);
  });

  describe('una sola hoja a la vez (doble clic)', () => {
    it('dos aperturas seguidas crean una sola hoja, y la descartada devuelve false', async () => {
      const { hojas, modales, hoja } = preparar();
      const primera = hojas.abrir(HojaDePrueba, {});
      const segunda = hojas.abrir(HojaDePrueba, {});
      await esperarMicrotareas();
      expect(modales.create).toHaveBeenCalledOnce();
      expect(await resultadoDe(segunda)).toBe(false);

      // La descartada no afecta a la primera, que sigue abierta y después avisa que se guardó.
      expect(await resultadoDe(primera)).toBe('pendiente');
      hoja(0).cerrar(true);
      expect(await resultadoDe(primera)).toBe(true);
    });

    it('con una hoja ya abierta, otra apertura se descarta, y descartarla no libera el lugar', async () => {
      const { hojas, modales } = preparar();
      void hojas.abrir(HojaDePrueba, {});
      await esperarMicrotareas();
      expect(await resultadoDe(hojas.abrir(HojaDePrueba, {}))).toBe(false);
      expect(await resultadoDe(hojas.abrir(HojaDePrueba, {}))).toBe(false);
      expect(modales.create).toHaveBeenCalledOnce();
    });

    it('apenas empieza a cerrarse, se puede abrir otra', async () => {
      const { hojas, modales, hoja } = preparar();
      const primera = hojas.abrir(HojaDePrueba, {});
      await esperarMicrotareas();
      hoja(0).cerrar(false);
      await primera;
      const segunda = hojas.abrir(HojaDePrueba, {});
      await esperarMicrotareas();
      expect(modales.create).toHaveBeenCalledTimes(2);
      hoja(1).cerrar(true);
      expect(await resultadoDe(segunda)).toBe(true);
    });

    it('si se cierra mientras todavía se está abriendo, no queda trabado', async () => {
      const { hojas, modales } = preparar();
      const apurada = nuevaHoja();
      apurada.present.mockImplementation(async () => apurada.cerrar(false));
      modales.create.mockResolvedValueOnce(apurada);
      expect(await resultadoDe(hojas.abrir(HojaDePrueba, {}))).toBe(false);
      void hojas.abrir(HojaDePrueba, {});
      await esperarMicrotareas();
      expect(modales.create).toHaveBeenCalledTimes(2);
    });

    it.each(['crear', 'mostrar'])('si falla al %s la hoja, la siguiente se abre', async (paso) => {
      const { hojas, modales, hoja } = preparar();
      const falla = new Error('falla de Ionic');
      if (paso === 'crear') {
        modales.create.mockRejectedValueOnce(falla);
      } else {
        const rota = nuevaHoja();
        rota.present.mockRejectedValue(falla);
        modales.create.mockResolvedValueOnce(rota);
      }
      await expect(hojas.abrir(HojaDePrueba, {})).rejects.toBe(falla);

      const siguiente = hojas.abrir(HojaDePrueba, {});
      await esperarMicrotareas();
      hoja(0).cerrar(true);
      expect(await resultadoDe(siguiente)).toBe(true);
    });
  });
});
