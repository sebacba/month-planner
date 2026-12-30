import { PeriodoRepository } from '../../app/application/ports/periodo.repository';
import { Periodo } from '../../app/domain/periodo/periodo';
import { unPeriodo } from '../builders/periodo.builder';
import { fecha, pesos } from '../fechas';

/** Foto comparable del agregado completo, sin depender de la identidad de los objetos. */
export const instantanea = (p: Periodo) => ({
  id: p.id,
  inicio: p.inicio.iso,
  finEstimado: p.finEstimado.iso,
  arrastre: p.arrastre.centavos,
  estado:
    p.estado.tipo === 'cerrado'
      ? {
          fechaCierre: p.estado.fechaCierre.iso,
          resultado: p.estado.resultado.centavos,
          decision: p.estado.decision,
          orden: p.estado.orden,
        }
      : 'abierto',
  ingresos: p.ingresos.map((i) => [i.id, i.fecha.iso, i.concepto.texto, i.monto.centavos]),
  fijos: p.fijos.map((f) => [
    f.id,
    f.concepto.texto,
    f.categoria,
    f.fechaAlta.iso,
    f.comoTerminos(),
  ]),
  gastos: p.gastos.map((g) => [
    g.id,
    g.fecha.iso,
    g.concepto?.texto ?? null,
    g.categoria,
    g.monto.centavos,
    g.creadoEn,
  ]),
});

const builderCompleto = () =>
  unPeriodo()
    .id('completo')
    .desde('2026-11-01')
    .hasta('2026-11-30')
    .conArrastre(-1_234.56)
    .conIngreso('2026-11-01', 300_000, 'Sueldo')
    .conIngreso('2026-11-10', 12_500.5, 'Venta')
    .conFijo((f) => f.concepto('Alquiler').estimado(140_000))
    .conFijo((f) => f.concepto('Luz').estimado(10_000).pagado(8_000, '2026-11-03'))
    .conFijo((f) => f.concepto('Gimnasio').categoria('Salud').estimado(0).omitido())
    .conGasto('2026-11-01', 4_000, 'Uber', 'Transporte')
    .conGasto('2026-11-02', 7_000, null, 'Educación');

const periodoCompleto = () => builderCompleto().build();

/**
 * Suite de contrato del puerto `PeriodoRepository` (arquitectura §9.3 y §9.4).
 * Corre contra cada implementación: en memoria y Dexie (y SQLite en la iteración 7).
 */
export const describeContratoPeriodoRepository = (
  nombre: string,
  crear: () => Promise<PeriodoRepository>,
): void => {
  describe(`Contrato de PeriodoRepository — ${nombre}`, () => {
    let repo: PeriodoRepository;

    beforeEach(async () => {
      repo = await crear();
    });

    it('sin períodos, no hay uno abierto ni se encuentra ninguno por id', async () => {
      expect(await repo.abierto()).toBeNull();
      expect(await repo.porId('no-existe')).toBeNull();
    });

    it('guarda y recupera el agregado completo', async () => {
      const original = periodoCompleto();
      await repo.guardar(original);
      const abierto = await repo.abierto();
      const porId = await repo.porId('completo');
      expect(abierto).not.toBeNull();
      expect(porId).not.toBeNull();
      expect(instantanea(abierto as Periodo)).toEqual(instantanea(original));
      expect(instantanea(porId as Periodo)).toEqual(instantanea(original));
    });

    it('guardar de nuevo el mismo período lo actualiza', async () => {
      const p = unPeriodo().id('p').build();
      await repo.guardar(p);
      p.registrarIngreso(
        { id: 'nuevo', fecha: fecha('2026-11-05'), monto: pesos(1_000), concepto: 'Extra' },
        fecha('2026-11-05'),
      );
      await repo.guardar(p);
      const recuperado = await repo.porId('p');
      expect(recuperado?.ingresos.map((i) => i.id)).toEqual(['nuevo']);
    });

    it('RN-42: cambiar el fin estimado se guarda y conserva los movimientos', async () => {
      const original = periodoCompleto();
      await repo.guardar(original);
      const recuperado = (await repo.abierto()) as Periodo;
      recuperado.cambiarFinEstimado(fecha('2026-12-10'), fecha('2026-11-14'));
      await repo.guardar(recuperado);
      const esperado = { ...instantanea(original), finEstimado: '2026-12-10' };
      expect(instantanea((await repo.abierto()) as Periodo)).toEqual(esperado);
      expect(instantanea((await repo.porId('completo')) as Periodo)).toEqual(esperado);
    });

    it('lo recuperado es una copia: cambiarlo sin guardar no modifica lo guardado', async () => {
      await repo.guardar(unPeriodo().id('p').build());
      const copia = await repo.porId('p');
      copia?.registrarIngreso(
        { id: 'sin-guardar', fecha: fecha('2026-11-05'), monto: pesos(1), concepto: 'X' },
        fecha('2026-11-05'),
      );
      expect((await repo.porId('p'))?.ingresos).toEqual([]);
    });

    it('RN-02: no guarda un segundo período abierto', async () => {
      await repo.guardar(unPeriodo().id('a').build());
      await expect(repo.guardar(unPeriodo().id('b').build())).rejects.toThrow();
      expect((await repo.abierto())?.id).toBe('a');
      expect(await repo.porId('b')).toBeNull();
    });

    it('T2: sin períodos, todos() devuelve una lista vacía', async () => {
      expect(await repo.todos()).toEqual([]);
    });

    it('T2: todos() devuelve los períodos abiertos y cerrados, con sus movimientos', async () => {
      // Sin movimientos en el cerrado: el builder repite los ids (`ingreso-1`…) y en Dexie son globales.
      const viejo = unPeriodo().id('viejo').desde('2026-10-01').cerradoEl('2026-10-31').build();
      const actual = periodoCompleto();
      await repo.guardar(viejo);
      await repo.guardar(actual);
      const todos = await repo.todos();
      const porId = (id: string) => todos.find((p) => p.id === id);
      expect(todos.map((p) => p.id).sort()).toEqual(['completo', 'viejo']);
      expect(instantanea(porId('viejo') as Periodo)).toEqual(instantanea(viejo));
      expect(instantanea(porId('completo') as Periodo)).toEqual(instantanea(actual));
    });

    it('un período cerrado se guarda pero no cuenta como abierto', async () => {
      await repo.guardar(
        unPeriodo()
          .id('viejo')
          .cerradoEl('2026-11-20', { resultado: -1_500, decision: 'arrastrar', orden: 2 })
          .build(),
      );
      expect(await repo.abierto()).toBeNull();
      const viejo = await repo.porId('viejo');
      expect(viejo?.estado).toEqual({
        tipo: 'cerrado',
        fechaCierre: fecha('2026-11-20'),
        resultado: pesos(-1_500),
        decision: 'arrastrar',
        orden: 2,
      });
      await repo.guardar(unPeriodo().id('nuevo').desde('2026-11-20').build());
      expect((await repo.abierto())?.id).toBe('nuevo');
    });

    describe('cerrados() (H6.1, H6.3)', () => {
      it('sin períodos cerrados, devuelve una lista vacía', async () => {
        expect(await repo.cerrados()).toEqual([]);
        await repo.guardar(unPeriodo().id('abierto').build());
        expect(await repo.cerrados()).toEqual([]);
      });

      it('no incluye el período abierto', async () => {
        await repo.guardar(unPeriodo().id('viejo').cerradoEl('2026-11-10').build());
        await repo.guardar(unPeriodo().id('actual').desde('2026-11-10').build());
        expect((await repo.cerrados()).map((p) => p.id)).toEqual(['viejo']);
      });

      it('N9: del último cerrado al primero, por orden de cierre y no por fecha ni por guardado', async () => {
        // "b" y "c" se cerraron el mismo día; "a" tiene la fecha más alta, pero se cerró primero.
        for (const [id, cierre, orden] of [
          ['c', '2026-11-10', 3],
          ['a', '2026-11-20', 1],
          ['d', '2026-11-12', 10],
          ['b', '2026-11-10', 2],
        ] as const) {
          await repo.guardar(unPeriodo().id(id).cerradoEl(cierre, { orden }).build());
        }
        expect((await repo.cerrados()).map((p) => p.id)).toEqual(['d', 'c', 'b', 'a']);
      });

      it('devuelve el agregado completo, con los datos del cierre', async () => {
        const original = builderCompleto()
          .cerradoEl('2026-11-20', { resultado: -1_234.56, decision: 'arrastrar', orden: 4 })
          .build();
        await repo.guardar(original);
        expect((await repo.cerrados()).map(instantanea)).toEqual([instantanea(original)]);
      });

      it('lo recuperado es una copia: reiniciarlo sin guardar no lo reabre', async () => {
        await repo.guardar(unPeriodo().id('p').cerradoEl('2026-11-10').build());
        const [copia] = await repo.cerrados();
        copia?.reiniciar();
        expect(copia?.estaAbierto()).toBe(true);
        expect((await repo.cerrados()).map((p) => p.id)).toEqual(['p']);
        expect(await repo.abierto()).toBeNull();
      });

      it('RN-44: reiniciar y guardar lo devuelve como abierto, con todo y sin los datos del cierre', async () => {
        const original = builderCompleto()
          .cerradoEl('2026-11-20', { resultado: 700, decision: 'arrastrar', orden: 1 })
          .build();
        await repo.guardar(original);
        const [recuperado] = await repo.cerrados();
        recuperado?.reiniciar();
        await repo.guardar(recuperado as Periodo);
        expect(instantanea((await repo.abierto()) as Periodo)).toEqual(
          instantanea(periodoCompleto()),
        );
        expect(await repo.cerrados()).toEqual([]);
      });
    });
  });
};
