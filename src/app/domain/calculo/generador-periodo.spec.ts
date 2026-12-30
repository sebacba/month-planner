import { unaPlantilla } from '../../../testing/builders/plantilla.builder';
import { fecha, pesos } from '../../../testing/fechas';
import { PlantillaFijos } from '../plantilla/plantilla-fijos';
import { GeneradorPeriodo } from './generador-periodo';

const idsSecuenciales = () => {
  let n = 0;
  return () => `fijo-${++n}`;
};

const iniciar = (hoy: string, plantilla = PlantillaFijos.vacia()) =>
  GeneradorPeriodo.iniciar('p-1', fecha(hoy), plantilla, idsSecuenciales());

describe('GeneradorPeriodo', () => {
  it('RN-42: propone como fin estimado el día anterior al mismo día del mes siguiente', () => {
    expect(GeneradorPeriodo.finEstimadoPorDefecto(fecha('2026-11-01')).iso).toBe('2026-11-30');
    expect(GeneradorPeriodo.finEstimadoPorDefecto(fecha('2027-01-31')).iso).toBe('2027-02-27');
  });

  it('RN-01: el período empieza hoy, abierto y con el fin estimado por defecto', () => {
    const p = iniciar('2026-11-14');
    expect(p.id).toBe('p-1');
    expect(p.inicio.iso).toBe('2026-11-14');
    expect(p.finEstimado.iso).toBe('2026-12-13');
    expect(p.estaAbierto()).toBe(true);
    expect(p.nombre()).toBe('Período del 14/11 al 13/12');
  });

  it('RN-25: el primer período arranca sin arrastre', () => {
    expect(iniciar('2026-11-14').arrastre.centavos).toBe(0);
  });

  it.each([141_000, -55_000])('RN-25: arranca con el arrastre recibido (%s)', (arrastre) => {
    const p = GeneradorPeriodo.iniciar(
      'p-2',
      fecha('2026-11-14'),
      PlantillaFijos.vacia(),
      idsSecuenciales(),
      pesos(arrastre),
    );
    expect(p.arrastre.centavos).toBeCloseToPesos(arrastre);
  });

  it('RN-07: con la plantilla vacía, el período arranca sin movimientos ni fijos', () => {
    const p = iniciar('2026-11-14');
    expect([p.ingresos, p.fijos, p.gastos]).toEqual([[], [], []]);
  });

  describe('H4.1: copia la plantilla de fijos (RN-07)', () => {
    const plantilla = () =>
      unaPlantilla().con('Alquiler', 140_000, 'Hogar').con('Gimnasio', 9_000, 'Salud').build();

    it('RN-07: cada elemento de la plantilla genera un fijo pendiente con alta igual al inicio', () => {
      const p = iniciar('2026-12-01', plantilla());
      expect(
        p.fijos.map((f) => [
          f.id,
          f.concepto.texto,
          f.categoria,
          f.estimado.centavos,
          f.fechaAlta.iso,
          f.estado.tipo,
        ]),
      ).toEqual([
        ['fijo-1', 'Alquiler', 'Hogar', 14_000_000, '2026-12-01', 'pendiente'],
        ['fijo-2', 'Gimnasio', 'Salud', 900_000, '2026-12-01', 'pendiente'],
      ]);
    });

    it('RN-07: los fijos copiados no traen ingresos ni gastos', () => {
      const p = iniciar('2026-12-01', plantilla());
      expect([p.ingresos, p.gastos]).toEqual([[], []]);
    });

    it('RN-41: un período que arranca con fijos de la plantilla ya tiene fijos', () => {
      expect(iniciar('2026-12-01', plantilla()).tieneFijos()).toBe(true);
    });
  });
});
