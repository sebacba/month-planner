import { unFijo } from '../../../testing/builders/fijo.builder';
import { fecha, pesos } from '../../../testing/fechas';
import { Concepto } from '../catalogo/concepto';
import { GastoFijo } from './gasto-fijo';

const nuevoFijo = (estimado: number) =>
  GastoFijo.crear({
    id: 'luz',
    concepto: Concepto.crear('Luz'),
    estimado: pesos(estimado),
    fechaAlta: fecha('2026-11-01'),
  });

describe('GastoFijo', () => {
  describe('alta', () => {
    it('RN-09: un fijo nuevo empieza pendiente', () => {
      const f = nuevoFijo(10_000);
      expect(f.id).toBe('luz');
      expect(f.concepto.texto).toBe('Luz');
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
