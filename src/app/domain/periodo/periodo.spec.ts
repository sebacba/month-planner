import { unPeriodo } from '../../../testing/builders/periodo.builder';
import { fecha, pesos } from '../../../testing/fechas';
import { Periodo } from './periodo';

const HOY = fecha('2026-11-14');

const ingreso = (datos: Partial<{ fecha: string; monto: number; concepto: string }> = {}) => ({
  id: 'ingreso-nuevo',
  fecha: fecha(datos.fecha ?? '2026-11-14'),
  monto: pesos(datos.monto ?? 300_000),
  concepto: datos.concepto ?? 'Sueldo',
});

describe('Periodo', () => {
  describe('inicio', () => {
    it('RN-01: un período iniciado queda abierto, sin movimientos', () => {
      const p = Periodo.iniciar({
        id: 'p-1',
        inicio: fecha('2026-11-01'),
        finEstimado: fecha('2026-11-30'),
        arrastre: pesos(0),
      });
      expect(p.id).toBe('p-1');
      expect(p.inicio.iso).toBe('2026-11-01');
      expect(p.finEstimado.iso).toBe('2026-11-30');
      expect(p.arrastre.centavos).toBe(0);
      expect(p.estado).toEqual({ tipo: 'abierto' });
      expect(p.estaAbierto()).toBe(true);
      expect([p.ingresos, p.fijos, p.gastos]).toEqual([[], [], []]);
    });
  });

  describe('RN-45: nombre', () => {
    it('abierto: "Período del <inicio> al <fin estimado>"', () => {
      const p = unPeriodo().desde('2026-11-01').hasta('2026-11-30').build();
      expect(p.nombre()).toBe('Período del 01/11 al 30/11');
    });

    it('cerrado: usa la fecha de cierre', () => {
      const p = unPeriodo().desde('2026-11-01').hasta('2026-11-30').cerradoEl('2026-11-03').build();
      expect(p.nombre()).toBe('Período del 01/11 al 03/11');
      expect(p.estaAbierto()).toBe(false);
    });
  });

  describe('registrar un ingreso', () => {
    it('RN-14: agrega el ingreso con el concepto limpio', () => {
      const p = unPeriodo().build();
      const i = p.registrarIngreso(ingreso({ concepto: '  Sueldo   noviembre ' }), HOY);
      expect(i.concepto.texto).toBe('Sueldo noviembre');
      expect(p.ingresos).toEqual([i]);
    });

    it('RN-03: acepta la fecha de inicio y la de hoy', () => {
      const p = unPeriodo().build();
      p.registrarIngreso({ ...ingreso({ fecha: '2026-11-01' }), id: 'a' }, HOY);
      p.registrarIngreso({ ...ingreso({ fecha: '2026-11-14' }), id: 'b' }, HOY);
      expect(p.ingresos.map((i) => i.id)).toEqual(['a', 'b']);
    });

    it('RN-03: rechaza una fecha anterior al inicio del período', () => {
      const p = unPeriodo().build();
      const registrar = () => p.registrarIngreso(ingreso({ fecha: '2026-10-31' }), HOY);
      expect(registrar).toThrowRegla('RN-03');
      expect(registrar).toThrow('La fecha tiene que estar entre el 01/11 y el 14/11.');
    });

    it('RN-04: rechaza una fecha posterior a hoy', () => {
      const p = unPeriodo().build();
      const registrar = () => p.registrarIngreso(ingreso({ fecha: '2026-11-15' }), HOY);
      expect(registrar).toThrowRegla('RN-04');
      expect(registrar).toThrow('La fecha tiene que estar entre el 01/11 y el 14/11.');
    });

    it('RN-14: rechaza un monto que no es mayor a cero', () => {
      const p = unPeriodo().build();
      expect(() => p.registrarIngreso(ingreso({ monto: 0 }), HOY)).toThrowRegla('RN-14');
      expect(p.ingresos).toEqual([]);
    });

    it('RN-29: el concepto de un ingreso es obligatorio', () => {
      const p = unPeriodo().build();
      const registrar = () => p.registrarIngreso(ingreso({ concepto: '   ' }), HOY);
      expect(registrar).toThrowRegla('RN-29');
      expect(registrar).toThrow('Escribí un concepto, por ejemplo «Sueldo».');
    });

    it('RN-39: el concepto tiene hasta 40 caracteres', () => {
      const p = unPeriodo().build();
      expect(() => p.registrarIngreso(ingreso({ concepto: 'x'.repeat(41) }), HOY)).toThrowRegla(
        'RN-39',
      );
    });

    it('valida en el orden del formulario: monto, concepto y fecha', () => {
      const p = unPeriodo().build();
      const todoMal = { ...ingreso({ monto: 0, concepto: '', fecha: '2026-12-01' }) };
      expect(() => p.registrarIngreso(todoMal, HOY)).toThrowRegla('RN-14');
      expect(() => p.registrarIngreso({ ...todoMal, monto: pesos(1) }, HOY)).toThrowRegla('RN-29');
    });

    it('RN-05: un período cerrado rechaza los cambios', () => {
      const p = unPeriodo().cerradoEl('2026-11-10').build();
      const registrar = () => p.registrarIngreso(ingreso(), HOY);
      expect(registrar).toThrowRegla('RN-05');
      expect(registrar).toThrow('El período está cerrado: no se pueden cargar movimientos.');
    });
  });

  describe('selección de movimientos para el cálculo', () => {
    const p = unPeriodo()
      .conIngreso('2026-11-01', 100)
      .conIngreso('2026-11-03', 200)
      .conGasto('2026-11-01', 10)
      .conGasto('2026-11-02', 20)
      .conGasto('2026-11-02', 30)
      .conGasto('2026-11-03', 40)
      .build();

    it('ingresos con fecha ≤ D', () => {
      expect(p.ingresosHasta(fecha('2026-11-02')).map((i) => i.id)).toEqual(['ingreso-1']);
      expect(p.ingresosHasta(fecha('2026-11-03'))).toHaveLength(2);
    });

    it('gastos con fecha < D', () => {
      expect(p.gastosAntesDe(fecha('2026-11-02')).map((g) => g.id)).toEqual(['gasto-1']);
    });

    it('gastos del día D', () => {
      expect(p.gastosDel(fecha('2026-11-02')).map((g) => g.id)).toEqual(['gasto-2', 'gasto-3']);
    });

    it('RN-41: sabe si tiene ingresos', () => {
      expect(p.tieneIngresos()).toBe(true);
      expect(unPeriodo().build().tieneIngresos()).toBe(false);
    });
  });

  it('las listas que expone no permiten modificar el período por fuera', () => {
    const p = unPeriodo().conIngreso('2026-11-01', 100).build();
    expect(Object.isFrozen(p.ingresos)).toBe(true);
    expect(Object.isFrozen(p.fijos)).toBe(true);
    expect(Object.isFrozen(p.gastos)).toBe(true);
  });
});
