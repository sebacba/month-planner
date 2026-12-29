import { unFijo } from '../../../testing/builders/fijo.builder';
import { fecha, pesos } from '../../../testing/fechas';
import { Concepto } from '../catalogo/concepto';
import { GastoFijo } from './gasto-fijo';

const nuevoFijo = (estimado: number) =>
  GastoFijo.crear({
    id: 'luz',
    concepto: Concepto.crear('Luz'),
    categoria: 'Hogar',
    estimado: pesos(estimado),
    fechaAlta: fecha('2026-11-01'),
  });

describe('GastoFijo', () => {
  describe('alta', () => {
    it('RN-09: un fijo nuevo empieza pendiente', () => {
      const f = nuevoFijo(10_000);
      expect(f.id).toBe('luz');
      expect(f.concepto.texto).toBe('Luz');
      expect(f.categoria).toBe('Hogar');
      expect(f.estimado.centavos).toBe(1_000_000);
      expect(f.fechaAlta.iso).toBe('2026-11-01');
      expect(f.estado).toEqual({ tipo: 'pendiente' });
    });

    it('RN-11: el monto estimado puede ser cero', () => {
      expect(nuevoFijo(0).estimado.centavos).toBe(0);
    });

    it('RN-11: el monto estimado no puede ser negativo', () => {
      expect(() => nuevoFijo(-1)).toThrowRegla('RN-11');
    });

    it('RN-11: tampoco se puede reconstituir con un estimado negativo', () => {
      expect(() => unFijo().estimado(-1).build()).toThrowRegla('RN-11');
    });
  });

  describe('categoría (H4.3)', () => {
    it('RN-33: un fijo tiene exactamente una categoría de la lista cerrada', () => {
      expect(unFijo().categoria('Salud').build().categoria).toBe('Salud');
    });

    it('RN-33: la categoría no cambia al pagar, omitir ni revertir', () => {
      const f = unFijo().categoria('Educación').build();
      f.pagar(fecha('2026-11-05'));
      f.revertir();
      f.omitir();
      expect(f.categoria).toBe('Educación');
    });
  });

  describe('cambiar el estimado (H4.4, P08)', () => {
    it('RN-11: un fijo pendiente cambia su estimado y cuenta el nuevo', () => {
      const f = nuevoFijo(10_000);
      f.cambiarEstimado(pesos(12_000));
      expect(f.estimado.centavos).toBe(1_200_000);
      expect(f.comoTerminos()).toEqual({
        tipo: 'pendiente',
        estimado: 1_200_000,
        fechaAlta: fecha('2026-11-01'),
      });
    });

    it('RN-11: el estimado puede pasar a cero', () => {
      const f = nuevoFijo(10_000);
      f.cambiarEstimado(pesos(0));
      expect(f.estimado.centavos).toBe(0);
    });

    it('RN-11: rechaza un estimado negativo y deja el anterior', () => {
      const f = nuevoFijo(10_000);
      expect(() => f.cambiarEstimado(pesos(-1))).toThrowRegla('RN-11');
      expect(() => f.cambiarEstimado(pesos(-1))).toThrow(
        'Ingresá un monto estimado válido (puede ser cero).',
      );
      expect(f.estimado.centavos).toBe(1_000_000);
    });

    it('RN-10: en un fijo pagado cambia el estimado y conserva el pago', () => {
      const f = unFijo().estimado(10_000).pagado(8_000, '2026-11-03').build();
      f.cambiarEstimado(pesos(9_000));
      expect(f.estimado.centavos).toBe(900_000);
      expect(f.estado).toEqual({
        tipo: 'pagado',
        real: pesos(8_000),
        fechaPago: fecha('2026-11-03'),
      });
    });

    it('RN-09: un fijo omitido también cambia su estimado y sigue omitido', () => {
      const f = unFijo().omitido().build();
      f.cambiarEstimado(pesos(500));
      expect(f.estimado.centavos).toBe(50_000);
      expect(f.estado).toEqual({ tipo: 'omitido' });
    });
  });

  describe('RN-09: todas las transiciones', () => {
    type Accion = 'pagar' | 'omitir' | 'revertir';
    const crear = {
      pendiente: () => unFijo().build(),
      pagado: () => unFijo().pagado(8_000, '2026-11-03').build(),
      omitido: () => unFijo().omitido().build(),
    };
    const hacer = (f: GastoFijo, accion: Accion) =>
      accion === 'pagar' ? f.pagar(fecha('2026-11-05'), pesos(9_000)) : f[accion]();

    it.each`
      desde          | accion        | hacia
      ${'pendiente'} | ${'pagar'}    | ${'pagado'}
      ${'pendiente'} | ${'omitir'}   | ${'omitido'}
      ${'pagado'}    | ${'revertir'} | ${'pendiente'}
      ${'omitido'}   | ${'revertir'} | ${'pendiente'}
    `('válida: $desde → $accion → $hacia', ({ desde, accion, hacia }) => {
      const f = crear[desde as keyof typeof crear]();
      hacer(f, accion as Accion);
      expect(f.estado.tipo).toBe(hacia);
    });

    it.each`
      desde          | accion
      ${'pendiente'} | ${'revertir'}
      ${'pagado'}    | ${'pagar'}
      ${'pagado'}    | ${'omitir'}
      ${'omitido'}   | ${'pagar'}
      ${'omitido'}   | ${'omitir'}
    `('inválida: $desde → $accion, sin cambiar el estado', ({ desde, accion }) => {
      const f = crear[desde as keyof typeof crear]();
      expect(() => hacer(f, accion as Accion)).toThrowRegla('RN-09');
      expect(f.estado.tipo).toBe(desde);
    });
  });

  describe('pagar', () => {
    it('RN-10: sin monto real, se paga por el estimado', () => {
      const f = nuevoFijo(10_000);
      f.pagar(fecha('2026-11-05'));
      expect(f.estado).toEqual({
        tipo: 'pagado',
        real: pesos(10_000),
        fechaPago: fecha('2026-11-05'),
      });
    });

    it('RN-10: se registran el monto real y la fecha de pago', () => {
      const f = nuevoFijo(10_000);
      f.pagar(fecha('2026-11-03'), pesos(8_000));
      expect(f.estado).toEqual({
        tipo: 'pagado',
        real: pesos(8_000),
        fechaPago: fecha('2026-11-03'),
      });
    });

    it('RN-11: el monto real tiene que ser mayor a cero', () => {
      expect(() => nuevoFijo(10_000).pagar(fecha('2026-11-03'), pesos(0))).toThrowRegla('RN-11');
      expect(() => nuevoFijo(10_000).pagar(fecha('2026-11-03'), pesos(-5))).toThrowRegla('RN-11');
    });

    it('RN-11: un fijo estimado en cero necesita un monto real', () => {
      expect(() => nuevoFijo(0).pagar(fecha('2026-11-03'))).toThrowRegla('RN-11');
    });

    it('RN-09: no se puede pagar un fijo ya pagado', () => {
      const f = unFijo().pagado(8_000, '2026-11-03').build();
      expect(() => f.pagar(fecha('2026-11-05'))).toThrowRegla('RN-09');
    });

    it('RN-09: no se puede pagar un fijo omitido', () => {
      const f = unFijo().omitido().build();
      expect(() => f.pagar(fecha('2026-11-05'), pesos(1))).toThrowRegla('RN-09');
    });
  });

  describe('omitir', () => {
    it('RN-09: un fijo pendiente se puede omitir', () => {
      const f = nuevoFijo(10_000);
      f.omitir();
      expect(f.estado).toEqual({ tipo: 'omitido' });
    });

    it('RN-09: no se puede omitir un fijo pagado ni uno omitido', () => {
      expect(() => unFijo().pagado(8_000, '2026-11-03').build().omitir()).toThrowRegla('RN-09');
      expect(() => unFijo().omitido().build().omitir()).toThrowRegla('RN-09');
    });
  });

  describe('revertir', () => {
    it('RN-10: al revertir un pago, el fijo queda pendiente sin real ni fecha de pago', () => {
      const f = unFijo().pagado(8_000, '2026-11-03').build();
      f.revertir();
      expect(f.estado).toEqual({ tipo: 'pendiente' });
      expect(f.comoTerminos()).toEqual({
        tipo: 'pendiente',
        estimado: 1_000_000,
        fechaAlta: fecha('2026-11-01'),
      });
    });

    it('RN-09: un fijo omitido vuelve a pendiente', () => {
      const f = unFijo().omitido().build();
      f.revertir();
      expect(f.estado).toEqual({ tipo: 'pendiente' });
    });

    it('RN-09: no se puede revertir un fijo pendiente', () => {
      expect(() => nuevoFijo(10_000).revertir()).toThrowRegla('RN-09');
    });
  });

  describe('términos para las fórmulas', () => {
    it('un fijo pagado lleva el real y la fecha de pago, en centavos', () => {
      const f = unFijo().estimado(10_000).pagado(8_000, '2026-11-03').build();
      expect(f.comoTerminos()).toEqual({
        tipo: 'pagado',
        estimado: 1_000_000,
        fechaAlta: fecha('2026-11-01'),
        real: 800_000,
        fechaPago: fecha('2026-11-03'),
      });
    });

    it('un fijo omitido no lleva real ni fecha de pago', () => {
      expect(unFijo().omitido().build().comoTerminos()).toEqual({
        tipo: 'omitido',
        estimado: 1_000_000,
        fechaAlta: fecha('2026-11-01'),
      });
    });
  });
});
