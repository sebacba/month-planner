import { RelojFijo } from './reloj-fijo';
import { RelojSistema } from './reloj-sistema';
import { UuidGenerator } from './uuid-generator';

describe('RelojSistema', () => {
  afterEach(() => {
    vi.useRealTimers();
  });

  it('usa la fecha local del dispositivo, no la UTC', () => {
    vi.useFakeTimers();
    // 23:30 hora local del 14/11: en Argentina (UTC−3) ya es 15/11 en UTC.
    vi.setSystemTime(new Date(2026, 10, 14, 23, 30));
    expect(new RelojSistema().hoy().iso).toBe('2026-11-14');
  });

  it('a las 00:05 locales ya es el día siguiente', () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date(2026, 10, 15, 0, 5));
    expect(new RelojSistema().hoy().iso).toBe('2026-11-15');
  });

  it('ahora() es el instante actual en milisegundos', () => {
    vi.useFakeTimers();
    const instante = new Date(2026, 10, 14, 12, 0);
    vi.setSystemTime(instante);
    expect(new RelojSistema().ahora()).toBe(instante.getTime());
  });
});

describe('RelojFijo', () => {
  it('devuelve siempre la fecha indicada', () => {
    const reloj = new RelojFijo('2026-11-12');
    expect(reloj.hoy().iso).toBe('2026-11-12');
    expect(reloj.hoy().iso).toBe('2026-11-12');
  });

  it('avanza días para simular el paso del tiempo', () => {
    const reloj = new RelojFijo('2026-11-12');
    reloj.avanzar(3);
    expect(reloj.hoy().iso).toBe('2026-11-15');
  });

  it('ahora() puede venir de afuera (por ejemplo, la hora real)', () => {
    const reloj = new RelojFijo('2026-11-12', () => 123);
    expect(reloj.ahora()).toBe(123);
  });

  it('ahora() crece en cada llamada, para ordenar las cargas', () => {
    const reloj = new RelojFijo('2026-11-12');
    const a = reloj.ahora();
    const b = reloj.ahora();
    expect(b).toBeGreaterThan(a);
  });
});

describe('UuidGenerator', () => {
  it('genera identificadores únicos con formato UUID', () => {
    const ids = new UuidGenerator();
    const a = ids.nuevo();
    const b = ids.nuevo();
    expect(a).toMatch(/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/);
    expect(a).not.toBe(b);
  });
});
