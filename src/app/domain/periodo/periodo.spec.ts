import { unFijo } from '../../../testing/builders/fijo.builder';
import { unPeriodo } from '../../../testing/builders/periodo.builder';
import { fecha, pesos } from '../../../testing/fechas';
import { DatosCierre, Periodo } from './periodo';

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

    it('RN-07: un período iniciado con fijos de la plantilla los trae, en su orden', () => {
      const fijos = [
        unFijo().id('a').concepto('Alquiler').desde('2026-12-01').build(),
        unFijo().id('b').concepto('Luz').desde('2026-12-01').build(),
      ];
      const p = Periodo.iniciar({
        id: 'p-2',
        inicio: fecha('2026-12-01'),
        finEstimado: fecha('2026-12-31'),
        arrastre: pesos(0),
        fijos,
      });
      expect(p.fijos.map((f) => f.id)).toEqual(['a', 'b']);
      expect(p.tieneFijos()).toBe(true);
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

  describe('cambiar el fin estimado (H5.1, P12)', () => {
    const HOY_3 = fecha('2026-11-03');
    const MENSAJE = 'Elegí una fecha desde hoy, 03/11, en adelante.';
    const periodo = () => unPeriodo().desde('2026-11-01').hasta('2026-11-30').build();

    it('RN-42: cambia la fecha hasta la que se reparte el presupuesto', () => {
      const p = periodo();
      p.cambiarFinEstimado(fecha('2026-12-10'), HOY_3);
      expect(p.finEstimado.iso).toBe('2026-12-10');
    });

    it('RN-42: acepta la fecha de hoy', () => {
      const p = periodo();
      p.cambiarFinEstimado(HOY_3, HOY_3);
      expect(p.finEstimado.iso).toBe('2026-11-03');
    });

    it('RN-42: rechaza una fecha anterior a hoy y no cambia nada', () => {
      const p = periodo();
      const cambiar = () => p.cambiarFinEstimado(fecha('2026-11-02'), HOY_3);
      expect(cambiar).toThrowRegla('RN-42');
      expect(cambiar).toThrow(MENSAJE);
      expect(p.finEstimado.iso).toBe('2026-11-30');
    });

    it('RN-42: rechaza la fecha vacía o incompleta con el mismo mensaje', () => {
      const p = periodo();
      const cambiar = () => p.cambiarFinEstimado(null, HOY_3);
      expect(cambiar).toThrowRegla('RN-42');
      expect(cambiar).toThrow(MENSAJE);
      expect(p.finEstimado.iso).toBe('2026-11-30');
    });

    it('RN-42 (N7): acepta la misma fecha y una muy lejana', () => {
      const p = periodo();
      p.cambiarFinEstimado(fecha('2026-11-30'), HOY_3);
      expect(p.finEstimado.iso).toBe('2026-11-30');
      p.cambiarFinEstimado(fecha('2030-01-01'), HOY_3);
      expect(p.finEstimado.iso).toBe('2030-01-01');
    });

    it('RN-45: el nombre del período pasa a usar la fecha nueva', () => {
      const p = periodo();
      p.cambiarFinEstimado(fecha('2026-12-10'), HOY_3);
      expect(p.nombre()).toBe('Período del 01/11 al 10/12');
    });

    it('RN-05: un período cerrado lo rechaza, aunque la fecha también sea inválida', () => {
      const p = unPeriodo().desde('2026-11-01').hasta('2026-11-30').cerradoEl('2026-11-03').build();
      expect(() => p.cambiarFinEstimado(fecha('2026-12-10'), HOY_3)).toThrowRegla('RN-05');
      expect(() => p.cambiarFinEstimado(null, HOY_3)).toThrowRegla('RN-05');
      expect(p.finEstimado.iso).toBe('2026-11-30');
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

  describe('agregar un fijo (H4.3, P09)', () => {
    const fijo = (
      datos: Partial<{ concepto: string; categoria: string; estimado: number | null }> = {},
    ) => ({
      id: 'fijo-nuevo',
      concepto: datos.concepto ?? 'Internet',
      categoria: datos.categoria ?? 'Hogar',
      estimado:
        datos.estimado === undefined
          ? pesos(9_000)
          : datos.estimado === null
            ? null
            : pesos(datos.estimado),
    });

    it('RN-08: agrega un fijo pendiente con fecha de alta hoy, su categoría y el concepto limpio', () => {
      const p = unPeriodo().build();
      const f = p.agregarFijo(
        fijo({ concepto: '  Internet   fibra ', categoria: 'Educación' }),
        HOY,
      );
      expect(f.id).toBe('fijo-nuevo');
      expect(f.concepto.texto).toBe('Internet fibra');
      expect(f.categoria).toBe('Educación');
      expect(f.estimado.centavos).toBe(900_000);
      expect(f.fechaAlta.iso).toBe('2026-11-14');
      expect(f.estado).toEqual({ tipo: 'pendiente' });
      expect(p.fijos).toEqual([f]);
    });

    it('RN-11: el estimado puede ser cero', () => {
      const p = unPeriodo().build();
      expect(p.agregarFijo(fijo({ estimado: 0 }), HOY).estimado.centavos).toBe(0);
    });

    it('se agrega al final, después de los que ya estaban', () => {
      const p = unPeriodo().conFijo().conFijo().build();
      p.agregarFijo(fijo(), HOY);
      expect(p.fijos.map((f) => f.id)).toEqual(['fijo-1', 'fijo-2', 'fijo-nuevo']);
    });

    it('D-N7: se permiten dos fijos con el mismo concepto', () => {
      const p = unPeriodo().build();
      p.agregarFijo({ ...fijo({ concepto: 'Cuota' }), id: 'a' }, HOY);
      p.agregarFijo({ ...fijo({ concepto: 'cuota' }), id: 'b' }, HOY);
      expect(p.fijos.map((f) => f.concepto.texto)).toEqual(['Cuota', 'cuota']);
    });

    it.each`
      regla      | datos                           | mensaje
      ${'RN-29'} | ${{ concepto: '' }}             | ${'Escribí un concepto para el gasto fijo.'}
      ${'RN-29'} | ${{ concepto: '   ' }}          | ${'Escribí un concepto para el gasto fijo.'}
      ${'RN-39'} | ${{ concepto: 'x'.repeat(41) }} | ${'El concepto puede tener hasta 40 caracteres.'}
      ${'RN-11'} | ${{ estimado: null }}           | ${'Ingresá el monto estimado (puede ser cero).'}
      ${'RN-11'} | ${{ estimado: -1 }}             | ${'Ingresá un monto estimado válido (puede ser cero).'}
      ${'RN-33'} | ${{ categoria: '' }}            | ${'Elegí una categoría.'}
      ${'RN-32'} | ${{ categoria: 'Mascotas' }}    | ${'La categoría «Mascotas» no existe.'}
    `('$regla: rechaza el fijo ($mensaje) y no lo agrega', ({ regla, datos, mensaje }) => {
      const p = unPeriodo().build();
      const agregar = () => p.agregarFijo(fijo(datos), HOY);
      expect(agregar).toThrowRegla(regla);
      expect(agregar).toThrow(mensaje);
      expect(p.fijos).toEqual([]);
      expect(p.tieneFijos()).toBe(false);
    });

    it('valida en el orden del formulario: concepto, estimado y categoría', () => {
      const p = unPeriodo().build();
      const todoMal = { concepto: '', estimado: null, categoria: '' };
      expect(() => p.agregarFijo(fijo(todoMal), HOY)).toThrowRegla('RN-29');
      expect(() => p.agregarFijo(fijo({ ...todoMal, concepto: 'Luz' }), HOY)).toThrowRegla('RN-11');
      expect(() =>
        p.agregarFijo(fijo({ ...todoMal, concepto: 'Luz', estimado: 1 }), HOY),
      ).toThrowRegla('RN-33');
    });

    it('RN-41: con el primer fijo, el período ya tiene fijos', () => {
      const p = unPeriodo().build();
      expect(p.tieneFijos()).toBe(false);
      p.agregarFijo(fijo(), HOY);
      expect(p.tieneFijos()).toBe(true);
    });

    it('RN-05: un período cerrado rechaza los cambios', () => {
      const p = unPeriodo().cerradoEl('2026-11-10').build();
      expect(() => p.agregarFijo(fijo(), HOY)).toThrowRegla('RN-05');
    });
  });

  describe('editar un fijo: pagar, corregir y revertir (H4.4, P08)', () => {
    /** fijo-1 Luz pendiente · fijo-2 Alquiler pagado el 05/11 · fijo-3 Gimnasio omitido. */
    const conFijos = () =>
      unPeriodo()
        .conFijo((f) => f.concepto('Luz').estimado(10_000))
        .conFijo((f) => f.concepto('Alquiler').estimado(140_000).pagado(140_000, '2026-11-05'))
        .conFijo((f) => f.concepto('Gimnasio').estimado(9_000).omitido())
        .build();
    const pago = (real: number, iso = '2026-11-14') => ({ real: pesos(real), fecha: fecha(iso) });
    const fijoDe = (p: Periodo, id: string) => p.fijos.find((f) => f.id === id);

    it('RN-10: cargar el monto real de un fijo pendiente lo paga en la fecha indicada', () => {
      const p = conFijos();
      const f = p.editarFijo('fijo-1', { estimado: pesos(10_000), pago: pago(8_000) }, HOY);
      expect(f.id).toBe('fijo-1');
      expect(f.estado).toEqual({ tipo: 'pagado', real: pesos(8_000), fechaPago: HOY });
      expect(fijoDe(p, 'fijo-1')?.estado.tipo).toBe('pagado');
    });

    it('RN-10: corregir el monto real o la fecha de un fijo ya pagado', () => {
      const p = conFijos();
      p.editarFijo('fijo-2', { estimado: pesos(140_000), pago: pago(130_000, '2026-11-10') }, HOY);
      expect(fijoDe(p, 'fijo-2')?.estado).toEqual({
        tipo: 'pagado',
        real: pesos(130_000),
        fechaPago: fecha('2026-11-10'),
      });
    });

    it('RN-10: borrar el monto real vuelve el fijo a pendiente', () => {
      const p = conFijos();
      p.editarFijo('fijo-2', { estimado: pesos(140_000), pago: null }, HOY);
      expect(fijoDe(p, 'fijo-2')?.estado).toEqual({ tipo: 'pendiente' });
    });

    it('RN-11: cambia el estimado de un fijo pendiente, que sigue pendiente', () => {
      const p = conFijos();
      p.editarFijo('fijo-1', { estimado: pesos(12_000), pago: null }, HOY);
      expect(fijoDe(p, 'fijo-1')?.estimado.centavos).toBe(1_200_000);
      expect(fijoDe(p, 'fijo-1')?.estado).toEqual({ tipo: 'pendiente' });
    });

    it('RN-11: cambia el estimado y el pago en la misma operación', () => {
      const p = conFijos();
      p.editarFijo('fijo-1', { estimado: pesos(0), pago: pago(500) }, HOY);
      expect(fijoDe(p, 'fijo-1')?.estimado.centavos).toBe(0);
      expect(fijoDe(p, 'fijo-1')?.estado.tipo).toBe('pagado');
    });

    it('RN-09: un fijo omitido cambia su estimado y sigue omitido', () => {
      const p = conFijos();
      p.editarFijo('fijo-3', { estimado: pesos(1_000), pago: null }, HOY);
      expect(fijoDe(p, 'fijo-3')?.estimado.centavos).toBe(100_000);
      expect(fijoDe(p, 'fijo-3')?.estado).toEqual({ tipo: 'omitido' });
    });

    it('RN-09: un fijo omitido no se puede pagar', () => {
      const p = conFijos();
      expect(() =>
        p.editarFijo('fijo-3', { estimado: pesos(9_000), pago: pago(9_000) }, HOY),
      ).toThrowRegla('RN-09');
      expect(fijoDe(p, 'fijo-3')?.estado).toEqual({ tipo: 'omitido' });
    });

    it('D-N6: la fecha de pago puede ser anterior a la fecha de alta, dentro del período', () => {
      const p = unPeriodo()
        .conFijo((f) => f.desde('2026-11-10'))
        .build();
      p.editarFijo('fijo-1', { estimado: pesos(10_000), pago: pago(10_000, '2026-11-05') }, HOY);
      expect(fijoDe(p, 'fijo-1')?.estado.tipo).toBe('pagado');
    });

    it('RN-03: acepta como fecha de pago el inicio del período y hoy', () => {
      const p = conFijos();
      p.editarFijo('fijo-1', { estimado: pesos(10_000), pago: pago(1, '2026-11-01') }, HOY);
      p.editarFijo('fijo-2', { estimado: pesos(140_000), pago: pago(1, '2026-11-14') }, HOY);
      expect(p.fijos.map((f) => f.estado.tipo)).toEqual(['pagado', 'pagado', 'omitido']);
    });

    it.each`
      regla      | estimado  | real    | fechaPago       | mensaje
      ${'RN-11'} | ${null}   | ${null} | ${null}         | ${'Ingresá el monto estimado (puede ser cero).'}
      ${'RN-11'} | ${-1}     | ${null} | ${null}         | ${'Ingresá un monto estimado válido (puede ser cero).'}
      ${'RN-11'} | ${12_000} | ${0}    | ${'2026-11-14'} | ${'El monto real tiene que ser mayor a cero.'}
      ${'RN-03'} | ${12_000} | ${1}    | ${'2026-10-31'} | ${'La fecha de pago tiene que estar entre el 01/11 y el 14/11.'}
      ${'RN-04'} | ${12_000} | ${1}    | ${'2026-11-15'} | ${'La fecha de pago tiene que estar entre el 01/11 y el 14/11.'}
    `(
      '$regla: rechaza la edición ($mensaje) y no cambia nada',
      ({ regla, estimado, real, fechaPago, mensaje }) => {
        const p = conFijos();
        const cambios = {
          estimado: estimado === null ? null : pesos(estimado),
          pago: real === null ? null : pago(real, fechaPago),
        };
        const editar = () => p.editarFijo('fijo-2', cambios, HOY);
        expect(editar).toThrowRegla(regla);
        expect(editar).toThrow(mensaje);
        expect(fijoDe(p, 'fijo-2')?.estimado.centavos).toBe(14_000_000);
        expect(fijoDe(p, 'fijo-2')?.estado).toEqual({
          tipo: 'pagado',
          real: pesos(140_000),
          fechaPago: fecha('2026-11-05'),
        });
      },
    );

    it('valida en el orden del formulario: estimado, monto real y fecha de pago', () => {
      const p = conFijos();
      const editar = (estimado: number | null, real: number, iso: string) => () =>
        p.editarFijo(
          'fijo-1',
          { estimado: estimado === null ? null : pesos(estimado), pago: pago(real, iso) },
          HOY,
        );
      expect(editar(null, 0, '2026-12-01')).toThrowRegla('RN-11');
      expect(editar(1, 0, '2026-12-01')).toThrow('El monto real tiene que ser mayor a cero.');
      expect(editar(1, 1, '2026-12-01')).toThrowRegla('RN-04');
    });

    it('conserva el lugar del fijo en la lista', () => {
      const p = conFijos();
      p.editarFijo('fijo-2', { estimado: pesos(1), pago: null }, HOY);
      expect(p.fijos.map((f) => f.id)).toEqual(['fijo-1', 'fijo-2', 'fijo-3']);
    });

    it('un fijo que no existe no se puede editar', () => {
      const p = conFijos();
      expect(() => p.editarFijo('no-existe', { estimado: pesos(1), pago: null }, HOY)).toThrow(
        'No existe el fijo no-existe.',
      );
    });

    it('RN-05: un período cerrado no permite editar fijos', () => {
      const p = unPeriodo().conFijo().cerradoEl('2026-11-10').build();
      expect(() => p.editarFijo('fijo-1', { estimado: pesos(1), pago: null }, HOY)).toThrowRegla(
        'RN-05',
      );
    });
  });

  describe('omitir e incluir un fijo (H4.4, P08)', () => {
    const conFijos = () =>
      unPeriodo()
        .conFijo((f) => f.concepto('Alquiler'))
        .conFijo((f) => f.concepto('Luz').pagado(8_000, '2026-11-03'))
        .conFijo((f) => f.concepto('Gimnasio').omitido())
        .build();

    it('RN-09: «Omitir este mes» deja de contar un fijo pendiente', () => {
      const p = conFijos();
      const f = p.omitirFijo('fijo-1');
      expect(f.id).toBe('fijo-1');
      expect(p.fijos[0]?.estado).toEqual({ tipo: 'omitido' });
    });

    it('RN-09, D-N1: un fijo con monto real cargado no se puede omitir', () => {
      const p = conFijos();
      expect(() => p.omitirFijo('fijo-2')).toThrowRegla('RN-09');
      expect(p.fijos[1]?.estado.tipo).toBe('pagado');
    });

    it('RN-09: «Incluir este mes» vuelve a pendiente un fijo omitido', () => {
      const p = conFijos();
      const f = p.revertirFijo('fijo-3');
      expect(f.estado).toEqual({ tipo: 'pendiente' });
      expect(p.fijos[2]?.estado).toEqual({ tipo: 'pendiente' });
    });

    it('RN-09: «Deshacer» el omitir: omitir y revertir deja el fijo como estaba', () => {
      const p = conFijos();
      p.omitirFijo('fijo-1');
      p.revertirFijo('fijo-1');
      expect(p.fijos[0]?.estado).toEqual({ tipo: 'pendiente' });
    });

    it('RN-09: incluir o «Deshacer» no borra el pago de un fijo con monto real cargado', () => {
      const p = conFijos();
      const pago = p.fijos[1]?.estado;
      expect(() => p.revertirFijo('fijo-2')).toThrowRegla('RN-09');
      expect(pago?.tipo).toBe('pagado');
      expect(p.fijos[1]?.estado).toEqual(pago);
    });

    it('RN-09: revertir un fijo pendiente no es válido', () => {
      expect(() => conFijos().revertirFijo('fijo-1')).toThrowRegla('RN-09');
    });

    it('RN-41: un período con un solo fijo, omitido, igual tiene fijos', () => {
      const p = unPeriodo().conFijo().build();
      p.omitirFijo('fijo-1');
      expect(p.tieneFijos()).toBe(true);
    });

    it('un fijo que no existe no se puede omitir ni revertir', () => {
      const p = conFijos();
      expect(() => p.omitirFijo('no-existe')).toThrow('No existe el fijo no-existe.');
      expect(() => p.revertirFijo('no-existe')).toThrow('No existe el fijo no-existe.');
    });

    it('RN-05: un período cerrado no permite omitir ni revertir', () => {
      const p = unPeriodo()
        .conFijo()
        .conFijo((f) => f.omitido())
        .cerradoEl('2026-11-10')
        .build();
      expect(() => p.omitirFijo('fijo-1')).toThrowRegla('RN-05');
      expect(() => p.revertirFijo('fijo-2')).toThrowRegla('RN-05');
    });
  });

  describe('cerrar (H6.1, P13)', () => {
    const datos = (cambios: Partial<DatosCierre> = {}): DatosCierre => ({
      fecha: HOY,
      resultado: pesos(141_000),
      decision: 'arrastrar',
      orden: 1,
      fijosAlEstimado: false,
      confirmado: true,
      ...cambios,
    });
    /** Con dos fijos sin monto real, uno pagado y uno omitido. */
    const conFijosSinReal = () =>
      unPeriodo()
        .conIngreso('2026-11-01', 300_000)
        .conFijo((f) => f.concepto('Alquiler').estimado(140_000))
        .conFijo((f) => f.concepto('Luz').estimado(10_000).pagado(8_000, '2026-11-03'))
        .conFijo((f) => f.concepto('Gimnasio').omitido())
        .conFijo((f) => f.concepto('Regalo').estimado(0))
        .conGasto('2026-11-02', 4_000)
        .build();
    const RN_27 = 'Cargá el monto real de esos fijos o confirmá que se cierren con el estimado.';

    it('RN-26, RN-28: queda cerrado con la fecha, el resultado, la decisión y el orden', () => {
      const p = unPeriodo().desde('2026-11-01').hasta('2026-11-30').build();
      p.cerrar(datos({ resultado: pesos(-55_000), decision: 'descartar', orden: 3 }));
      expect(p.estado).toEqual({
        tipo: 'cerrado',
        fechaCierre: HOY,
        resultado: pesos(-55_000),
        decision: 'descartar',
        orden: 3,
      });
      expect(p.estaAbierto()).toBe(false);
      expect(p.nombre()).toBe('Período del 01/11 al 14/11');
    });

    it('RN-26: se puede cerrar el mismo día en que empezó', () => {
      const p = unPeriodo().desde('2026-11-14').hasta('2026-12-13').build();
      p.cerrar(datos());
      expect(p.nombre()).toBe('Período del 14/11 al 14/11');
    });

    it('RN-26: sin la confirmación no se cierra', () => {
      const p = unPeriodo().build();
      const cerrar = () => p.cerrar(datos({ confirmado: false }));
      expect(cerrar).toThrowRegla('RN-26');
      expect(cerrar).toThrow('Marcá la confirmación para cerrar el período.');
      expect(p.estado).toEqual({ tipo: 'abierto' });
    });

    it('RN-27: con fijos sin monto real, hay que confirmar que se cierran al estimado', () => {
      const p = conFijosSinReal();
      const cerrar = () => p.cerrar(datos());
      expect(cerrar).toThrowRegla('RN-27');
      expect(cerrar).toThrow(RN_27);
      expect(p.estado).toEqual({ tipo: 'abierto' });
    });

    it('RN-27 (N13): con un solo fijo sin monto real, el mensaje va en singular', () => {
      const p = unPeriodo().conFijo().build();
      const cerrar = () => p.cerrar(datos());
      expect(cerrar).toThrowRegla('RN-27');
      expect(cerrar).toThrow(
        'Cargá el monto real de ese fijo o confirmá que se cierre con el estimado.',
      );
    });

    it('RN-27: un fijo con estimado cero también cuenta', () => {
      const p = unPeriodo()
        .conFijo((f) => f.estimado(0))
        .build();
      expect(() => p.cerrar(datos())).toThrowRegla('RN-27');
    });

    it('RN-27: los fijos pagados u omitidos no piden confirmación', () => {
      const p = unPeriodo()
        .conFijo((f) => f.pagado(8_000, '2026-11-03'))
        .conFijo((f) => f.omitido())
        .build();
      p.cerrar(datos());
      expect(p.estaAbierto()).toBe(false);
    });

    it('valida en el orden de la hoja: ya cerrado, fijos y confirmación', () => {
      const p = conFijosSinReal();
      const nada = datos({ fijosAlEstimado: false, confirmado: false });
      expect(() => p.cerrar(nada)).toThrowRegla('RN-27');
      expect(() => p.cerrar({ ...nada, fijosAlEstimado: true })).toThrowRegla('RN-26');
      p.cerrar(datos({ fijosAlEstimado: true }));
      expect(() => p.cerrar(nada)).toThrowRegla('RN-06');
    });

    it('RN-06: un período cerrado no se cierra de nuevo ni cambia su cierre', () => {
      const p = unPeriodo()
        .cerradoEl('2026-11-10', { resultado: 500, decision: 'arrastrar', orden: 2 })
        .build();
      const cerrar = () => p.cerrar(datos());
      expect(cerrar).toThrowRegla('RN-06');
      expect(cerrar).toThrow('El período ya está cerrado.');
      expect(p.estado).toMatchObject({ fechaCierre: fecha('2026-11-10'), orden: 2 });
    });

    it('N4: los fijos siguen pendientes, y no cambian los movimientos ni el fin estimado', () => {
      const p = conFijosSinReal();
      p.cerrar(datos({ fijosAlEstimado: true }));
      expect(p.fijos.map((f) => [f.estado.tipo, f.estimado.pesos])).toEqual([
        ['pendiente', 140_000],
        ['pagado', 10_000],
        ['omitido', 10_000],
        ['pendiente', 0],
      ]);
      expect(p.ingresos.map((i) => i.id)).toEqual(['ingreso-1']);
      expect(p.gastos.map((g) => g.id)).toEqual(['gasto-1']);
      expect(p.finEstimado.iso).toBe('2026-11-30');
    });

    it('RN-05: después de cerrar no se pueden cargar movimientos', () => {
      const p = unPeriodo().build();
      p.cerrar(datos());
      const registrar = () => p.registrarIngreso(ingreso(), HOY);
      expect(registrar).toThrowRegla('RN-05');
      expect(registrar).toThrow('El período está cerrado: no se pueden cargar movimientos.');
      expect(p.ingresos).toEqual([]);
    });

    it('RN-05 (N11): el fin estimado de un período cerrado tiene su propio mensaje', () => {
      const p = unPeriodo().cerradoEl('2026-11-10').build();
      const cambiar = () => p.cambiarFinEstimado(fecha('2026-12-10'), HOY);
      expect(cambiar).toThrowRegla('RN-05');
      expect(cambiar).toThrow('El período está cerrado: no se puede cambiar el fin estimado.');
    });

    it('RN-27: informa los fijos sin monto real, también con estimado cero', () => {
      expect(
        conFijosSinReal()
          .fijosSinReal()
          .map((f) => f.concepto.texto),
      ).toEqual(['Alquiler', 'Regalo']);
      expect(unPeriodo().build().fijosSinReal()).toEqual([]);
    });
  });

  describe('reiniciar (H6.2, P14)', () => {
    it('RN-44: vuelve a abierto y borra la fecha, el resultado, la decisión y el orden', () => {
      const p = unPeriodo()
        .hasta('2026-11-30')
        .conFijo()
        .conGasto('2026-11-02', 100)
        .cerradoEl('2026-11-10', { resultado: 500, decision: 'arrastrar', orden: 2 })
        .build();
      p.reiniciar();
      expect(p.estado).toEqual({ tipo: 'abierto' });
      expect(p.nombre()).toBe('Período del 01/11 al 30/11');
      expect([p.fijos.length, p.gastos.length]).toEqual([1, 1]);
    });

    it('RN-44: reiniciado, se pueden volver a cargar movimientos', () => {
      const p = unPeriodo().cerradoEl('2026-11-10').build();
      p.reiniciar();
      p.registrarIngreso(ingreso(), HOY);
      expect(p.ingresos).toHaveLength(1);
    });

    it('RN-06: un período abierto no se puede reiniciar', () => {
      const p = unPeriodo().build();
      const reiniciar = () => p.reiniciar();
      expect(reiniciar).toThrowRegla('RN-06');
      expect(reiniciar).toThrow('El período ya está abierto.');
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

    it('RN-41: sabe si tiene fijos, en cualquier estado (H4.2)', () => {
      expect(unPeriodo().build().tieneFijos()).toBe(false);
      expect(unPeriodo().conFijo().build().tieneFijos()).toBe(true);
      expect(
        unPeriodo()
          .conFijo((f) => f.omitido())
          .build()
          .tieneFijos(),
      ).toBe(true);
    });
  });

  it('las listas que expone no permiten modificar el período por fuera', () => {
    const p = unPeriodo().conIngreso('2026-11-01', 100).build();
    expect(Object.isFrozen(p.ingresos)).toBe(true);
    expect(Object.isFrozen(p.fijos)).toBe(true);
    expect(Object.isFrozen(p.gastos)).toBe(true);
  });
});
