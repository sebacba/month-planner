import { fecha } from '../../../testing/fechas';
import { FechaPipe } from './fecha.pipe';

describe('FechaPipe (diseño funcional §2.5)', () => {
  const pipe = new FechaPipe();

  it('fecha corta: dd/mm', () => {
    expect(pipe.transform(fecha('2026-11-01'))).toBe('01/11');
  });

  it.each`
    iso             | esperado
    ${'2026-11-01'} | ${'dom 01/11'}
    ${'2026-11-02'} | ${'lun 02/11'}
    ${'2026-11-03'} | ${'mar 03/11'}
    ${'2026-11-04'} | ${'mié 04/11'}
    ${'2026-11-12'} | ${'jue 12/11'}
    ${'2026-11-13'} | ${'vie 13/11'}
    ${'2026-11-14'} | ${'sáb 14/11'}
  `('fecha con día: $iso → $esperado', ({ iso, esperado }) => {
    expect(pipe.transform(fecha(iso), 'con-dia')).toBe(esperado);
  });

  it('fecha con el día completo, para los textos', () => {
    expect(pipe.transform(fecha('2026-11-01'), 'con-dia-largo')).toBe('domingo 01/11');
    expect(pipe.transform(fecha('2026-11-04'), 'con-dia-largo')).toBe('miércoles 04/11');
  });
});
