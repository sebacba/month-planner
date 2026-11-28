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

  describe('registrar un gasto', () => {
    const gasto = (
      datos: Partial<{
        fecha: string;
        monto: number;
        concepto: string | null;
        categoria: string;
      }> = {},
    ) => ({
      id: 'gasto-nuevo',
      fecha: fecha(datos.fecha ?? '2026-11-14'),
      monto: pesos(datos.monto ?? 4_000),
      concepto: datos.concepto === undefined ? 'Uber' : datos.concepto,
      categoria: datos.categoria ?? 'Transporte',
      creadoEn: 7,
    });

    it('RN-15: agrega el gasto con su categoría y el concepto limpio', () => {
      const p = unPeriodo().build();
      const g = p.registrarGasto(gasto({ concepto: '  Uber   al centro ' }), HOY);
      expect(g.id).toBe('gasto-nuevo');
      expect(g.concepto?.texto).toBe('Uber al centro');
      expect(g.categoria).toBe('Transporte');
      expect(g.monto.centavos).toBe(400_000);
      expect(g.creadoEn).toBe(7);
      expect(p.gastos).toEqual([g]);
    });

    it.each([null, '', '   '])('RN-29: el concepto es opcional (%j)', (concepto) => {
      const p = unPeriodo().build();
      expect(p.registrarGasto(gasto({ concepto }), HOY).concepto).toBeNull();
    });

    it('RN-03: acepta la fecha de inicio y la de hoy', () => {
      const p = unPeriodo().build();
      p.registrarGasto({ ...gasto({ fecha: '2026-11-01' }), id: 'a' }, HOY);
      p.registrarGasto({ ...gasto({ fecha: '2026-11-14' }), id: 'b' }, HOY);
      expect(p.gastos.map((g) => g.id)).toEqual(['a', 'b']);
    });

    it.each`
      regla      | datos                           | mensaje
      ${'RN-15'} | ${{ monto: 0 }}                 | ${'Ingresá un monto mayor a cero.'}
      ${'RN-39'} | ${{ concepto: 'x'.repeat(41) }} | ${'El concepto puede tener hasta 40 caracteres.'}
      ${'RN-33'} | ${{ categoria: '' }}            | ${'Elegí una categoría.'}
      ${'RN-32'} | ${{ categoria: 'Mascotas' }}    | ${'La categoría «Mascotas» no existe.'}
      ${'RN-03'} | ${{ fecha: '2026-10-31' }}      | ${'La fecha tiene que estar entre el 01/11 y el 14/11.'}
      ${'RN-04'} | ${{ fecha: '2026-11-15' }}      | ${'La fecha tiene que estar entre el 01/11 y el 14/11.'}
    `('$regla: rechaza el gasto y no lo agrega', ({ regla, datos, mensaje }) => {
      const p = unPeriodo().build();
      const registrar = () => p.registrarGasto(gasto(datos), HOY);
      expect(registrar).toThrowRegla(regla);
      expect(registrar).toThrow(mensaje);
      expect(p.gastos).toEqual([]);
    });

    it('valida en el orden del formulario: monto, concepto, categoría y fecha', () => {
      const p = unPeriodo().build();
      const todoMal = { monto: 0, concepto: 'x'.repeat(41), categoria: '', fecha: '2026-12-01' };
      expect(() => p.registrarGasto(gasto(todoMal), HOY)).toThrowRegla('RN-15');
      expect(() => p.registrarGasto(gasto({ ...todoMal, monto: 1 }), HOY)).toThrowRegla('RN-39');
      expect(() =>
        p.registrarGasto(gasto({ ...todoMal, monto: 1, concepto: null }), HOY),
      ).toThrowRegla('RN-33');
    });

    it('RN-05: un período cerrado rechaza los cambios', () => {
      const p = unPeriodo().cerradoEl('2026-11-10').build();
      expect(() => p.registrarGasto(gasto(), HOY)).toThrowRegla('RN-05');
    });
  });

  describe('editar, eliminar y restaurar gastos (H2.4)', () => {
    const conGastos = () =>
      unPeriodo()
        .conGasto('2026-11-02', 1_000, 'Uber', 'Transporte')
        .conGasto('2026-11-03', 2_000, 'Farmacia', 'Salud')
        .conGasto('2026-11-04', 3_000)
        .build();
    const cambios = (
      datos: Partial<{
        fecha: string;
        monto: number;
        concepto: string | null;
        categoria: string;
      }> = {},
    ) => ({
      fecha: fecha(datos.fecha ?? '2026-11-05'),
      monto: pesos(datos.monto ?? 5_000),
      concepto: datos.concepto === undefined ? 'Taxi' : datos.concepto,
      categoria: datos.categoria ?? 'Transporte',
    });

    it('RN-17: editar cambia los datos y conserva el id, el momento de carga y el lugar', () => {
      const p = conGastos();
      const editado = p.editarGasto('gasto-2', cambios(), HOY);
      expect(editado.id).toBe('gasto-2');
      expect(editado.creadoEn).toBe(2);
      expect(editado.fecha.iso).toBe('2026-11-05');
      expect(editado.monto.centavos).toBe(500_000);
      expect(editado.concepto?.texto).toBe('Taxi');
      expect(editado.categoria).toBe('Transporte');
      expect(p.gastos.map((g) => g.id)).toEqual(['gasto-1', 'gasto-2', 'gasto-3']);
      expect(p.gastos[1]).toBe(editado);
    });

    it('RN-29: al editar, el concepto se puede quitar', () => {
      const p = conGastos();
      expect(p.editarGasto('gasto-1', cambios({ concepto: ' ' }), HOY).concepto).toBeNull();
    });

    it.each`
      regla      | datos
      ${'RN-15'} | ${{ monto: 0 }}
      ${'RN-39'} | ${{ concepto: 'x'.repeat(41) }}
      ${'RN-32'} | ${{ categoria: 'Mascotas' }}
      ${'RN-03'} | ${{ fecha: '2026-10-31' }}
      ${'RN-04'} | ${{ fecha: '2026-11-15' }}
    `('$regla: una edición inválida no cambia el gasto', ({ regla, datos }) => {
      const p = conGastos();
      expect(() => p.editarGasto('gasto-2', cambios(datos), HOY)).toThrowRegla(regla);
      expect(p.gastos[1]?.monto.centavos).toBe(200_000);
    });

    it('eliminar saca el gasto y devuelve lo necesario para deshacer', () => {
      const p = conGastos();
      const eliminado = p.eliminarGasto('gasto-2');
      expect(eliminado.movimiento.id).toBe('gasto-2');
      expect(eliminado.posicion).toBe(1);
      expect(p.gastos.map((g) => g.id)).toEqual(['gasto-1', 'gasto-3']);
    });

    it('RN-31: restaurar devuelve el gasto a su lugar', () => {
      const p = conGastos();
      p.restaurarGasto(p.eliminarGasto('gasto-2'));
      expect(p.gastos.map((g) => g.id)).toEqual(['gasto-1', 'gasto-2', 'gasto-3']);
    });

    it('RN-31: restaurar no duplica un gasto que ya está', () => {
      const p = conGastos();
      const eliminado = p.eliminarGasto('gasto-1');
      p.restaurarGasto(eliminado);
      expect(() => p.restaurarGasto(eliminado)).toThrow('El gasto gasto-1 ya está en el período.');
      expect(p.gastos).toHaveLength(3);
    });

    it('un gasto que no existe no se puede editar ni eliminar', () => {
      const p = conGastos();
      expect(() => p.editarGasto('no-existe', cambios(), HOY)).toThrow(
        'No existe el gasto no-existe.',
      );
      expect(() => p.eliminarGasto('no-existe')).toThrow('No existe el gasto no-existe.');
    });

    it('RN-05: un período cerrado no permite editar, eliminar ni restaurar', () => {
      const abierto = conGastos();
      const eliminado = abierto.eliminarGasto('gasto-1');
      const p = unPeriodo().conGasto('2026-11-02', 1_000).cerradoEl('2026-11-10').build();
      expect(() => p.editarGasto('gasto-1', cambios(), HOY)).toThrowRegla('RN-05');
      expect(() => p.eliminarGasto('gasto-1')).toThrowRegla('RN-05');
      expect(() => p.restaurarGasto(eliminado)).toThrowRegla('RN-05');
      expect(p.gastos).toHaveLength(1);
    });
  });

  describe('editar, eliminar y restaurar ingresos (H2.4)', () => {
    const conIngresos = () =>
      unPeriodo()
        .conIngreso('2026-11-01', 300_000, 'Sueldo')
        .conIngreso('2026-11-05', 20_000, 'Venta')
        .build();
    const cambios = (datos: Partial<{ fecha: string; monto: number; concepto: string }> = {}) => ({
      fecha: fecha(datos.fecha ?? '2026-11-02'),
      monto: pesos(datos.monto ?? 310_000),
      concepto: datos.concepto ?? ' Sueldo  ajustado ',
    });

    it('RN-17: editar cambia los datos y conserva el id y el lugar', () => {
      const p = conIngresos();
      const editado = p.editarIngreso('ingreso-1', cambios(), HOY);
      expect(editado.id).toBe('ingreso-1');
      expect(editado.fecha.iso).toBe('2026-11-02');
      expect(editado.monto.centavos).toBe(31_000_000);
      expect(editado.concepto.texto).toBe('Sueldo ajustado');
      expect(p.ingresos.map((i) => i.id)).toEqual(['ingreso-1', 'ingreso-2']);
    });

    it.each`
      regla      | datos
      ${'RN-14'} | ${{ monto: 0 }}
      ${'RN-29'} | ${{ concepto: '  ' }}
      ${'RN-39'} | ${{ concepto: 'x'.repeat(41) }}
      ${'RN-03'} | ${{ fecha: '2026-10-31' }}
      ${'RN-04'} | ${{ fecha: '2026-11-15' }}
    `('$regla: una edición inválida no cambia el ingreso', ({ regla, datos }) => {
      const p = conIngresos();
      expect(() => p.editarIngreso('ingreso-1', cambios(datos), HOY)).toThrowRegla(regla);
      expect(p.ingresos[0]?.monto.centavos).toBe(30_000_000);
    });

    it('RN-31: eliminar y restaurar devuelve el ingreso a su lugar', () => {
      const p = conIngresos();
      const eliminado = p.eliminarIngreso('ingreso-1');
      expect(eliminado.posicion).toBe(0);
      expect(p.ingresos.map((i) => i.id)).toEqual(['ingreso-2']);
      expect(p.tieneIngresos()).toBe(true);
      p.restaurarIngreso(eliminado);
      expect(p.ingresos.map((i) => i.id)).toEqual(['ingreso-1', 'ingreso-2']);
      expect(() => p.restaurarIngreso(eliminado)).toThrow(
        'El ingreso ingreso-1 ya está en el período.',
      );
    });

    it('RN-41: si se eliminan todos los ingresos, el período vuelve a no tener ingresos', () => {
      const p = unPeriodo().conIngreso('2026-11-01', 100).build();
      p.eliminarIngreso('ingreso-1');
      expect(p.tieneIngresos()).toBe(false);
    });

    it('un ingreso que no existe no se puede editar ni eliminar', () => {
      const p = conIngresos();
      expect(() => p.editarIngreso('x', cambios(), HOY)).toThrow('No existe el ingreso x.');
      expect(() => p.eliminarIngreso('x')).toThrow('No existe el ingreso x.');
    });

    it('RN-05: un período cerrado no permite editar, eliminar ni restaurar', () => {
      const eliminado = conIngresos().eliminarIngreso('ingreso-1');
      const p = unPeriodo().conIngreso('2026-11-01', 100).cerradoEl('2026-11-10').build();
      expect(() => p.editarIngreso('ingreso-1', cambios(), HOY)).toThrowRegla('RN-05');
      expect(() => p.eliminarIngreso('ingreso-1')).toThrowRegla('RN-05');
      expect(() => p.restaurarIngreso(eliminado)).toThrowRegla('RN-05');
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
