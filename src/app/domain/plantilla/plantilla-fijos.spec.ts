import { itemsDe, unaPlantilla, unItem } from '../../../testing/builders/plantilla.builder';
import { fecha } from '../../../testing/fechas';
import { PlantillaFijos } from './plantilla-fijos';

const idsSecuenciales = () => {
  let n = 0;
  return () => `fijo-${++n}`;
};

// H4.1 — Plantilla de fijos (F02, RN-07). Decisiones D-N3 (sin duplicados) y D-T6 (ids por función).
describe('PlantillaFijos', () => {
  it('una plantilla vacía no tiene elementos', () => {
    expect(PlantillaFijos.vacia().items).toEqual([]);
  });

  it('reconstituida, conserva los elementos en su orden', () => {
    const p = unaPlantilla().con('Alquiler', 140_000).con('Luz', 10_000).build();
    expect(itemsDe(p)).toEqual([
      ['item-1', 'Alquiler', 'Hogar', 14_000_000],
      ['item-2', 'Luz', 'Hogar', 1_000_000],
    ]);
  });

  it('la lista que expone no permite modificar la plantilla por fuera', () => {
    expect(Object.isFrozen(unaPlantilla().con('Luz', 1).build().items)).toBe(true);
  });

  describe('agregar (H4.3, casilla de P09)', () => {
    it('F02: agrega el elemento al final', () => {
      const p = unaPlantilla().con('Alquiler', 140_000).build();
      p.agregar(unItem('Internet', 9_000, 'Hogar', 'item-internet'));
      expect(itemsDe(p)).toEqual([
        ['item-1', 'Alquiler', 'Hogar', 14_000_000],
        ['item-internet', 'Internet', 'Hogar', 900_000],
      ]);
    });

    it('D-N3, RN-34: un concepto equivalente no se duplica: actualiza estimado y categoría', () => {
      const p = unaPlantilla().con('Alquiler', 140_000).con('Luz', 10_000).build();
      p.agregar(unItem('  LUZ ', 12_000, 'Salud', 'item-otro'));
      expect(itemsDe(p)).toEqual([
        ['item-1', 'Alquiler', 'Hogar', 14_000_000],
        // Conserva su id, su lugar y su escritura.
        ['item-2', 'Luz', 'Salud', 1_200_000],
      ]);
    });

    it('RN-34: las variantes con otra escritura son conceptos distintos', () => {
      const p = unaPlantilla().con('Luz', 10_000).build();
      p.agregar(unItem('Lus', 1_000, 'Hogar', 'item-lus'));
      expect(p.items.map((i) => i.concepto.texto)).toEqual(['Luz', 'Lus']);
    });
  });

  describe('generarFijos (RN-07)', () => {
    const plantilla = () =>
      unaPlantilla()
        .con('Alquiler', 140_000, 'Hogar')
        .con('Gimnasio', 0, 'Salud')
        .con('Colegio', 80_000, 'Educación')
        .build();

    it('RN-07: cada elemento genera un fijo pendiente con fecha de alta igual al inicio', () => {
      const fijos = plantilla().generarFijos(fecha('2026-12-01'), idsSecuenciales());
      expect(fijos.map((f) => f.estado)).toEqual([
        { tipo: 'pendiente' },
        { tipo: 'pendiente' },
        { tipo: 'pendiente' },
      ]);
      expect(fijos.map((f) => f.fechaAlta.iso)).toEqual(['2026-12-01', '2026-12-01', '2026-12-01']);
    });

    it('RN-07, RN-33: con el concepto, la categoría y el estimado de la plantilla, en su orden', () => {
      const fijos = plantilla().generarFijos(fecha('2026-12-01'), idsSecuenciales());
      expect(fijos.map((f) => [f.concepto.texto, f.categoria, f.estimado.centavos])).toEqual([
        ['Alquiler', 'Hogar', 14_000_000],
        ['Gimnasio', 'Salud', 0],
        ['Colegio', 'Educación', 8_000_000],
      ]);
    });

    it('D-T6: cada fijo tiene un id nuevo, distinto del id del elemento', () => {
      const fijos = plantilla().generarFijos(fecha('2026-12-01'), idsSecuenciales());
      expect(fijos.map((f) => f.id)).toEqual(['fijo-1', 'fijo-2', 'fijo-3']);
    });

    it('RN-07: generar no cambia la plantilla y se puede repetir en otro período', () => {
      const p = plantilla();
      p.generarFijos(fecha('2026-12-01'), idsSecuenciales());
      const otros = p.generarFijos(fecha('2027-01-01'), idsSecuenciales());
      expect(otros.map((f) => f.fechaAlta.iso)).toEqual(['2027-01-01', '2027-01-01', '2027-01-01']);
      expect(p.items).toHaveLength(3);
    });

    it('RN-07: una plantilla vacía no genera fijos', () => {
      expect(PlantillaFijos.vacia().generarFijos(fecha('2026-12-01'), idsSecuenciales())).toEqual(
        [],
      );
    });
  });
});
