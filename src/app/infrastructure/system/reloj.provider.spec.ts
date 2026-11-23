import { CLAVE_FECHA_SIMULADA, crearRelojDeDesarrollo } from './reloj.provider';
import { RelojFijo } from './reloj-fijo';
import { RelojSistema } from './reloj-sistema';

/** Almacenamiento de sesión en memoria, como `sessionStorage`. */
const almacen = (inicial: Record<string, string> = {}) => {
  const datos = new Map(Object.entries(inicial));
  return {
    getItem: (clave: string) => datos.get(clave) ?? null,
    setItem: (clave: string, valor: string) => void datos.set(clave, valor),
    removeItem: (clave: string) => void datos.delete(clave),
    datos,
  };
};

describe('Reloj de los builds de desarrollo (DT-7, ADR-13)', () => {
  it('sin ?hoy= se usa el reloj del sistema', () => {
    expect(crearRelojDeDesarrollo('', almacen())).toBeInstanceOf(RelojSistema);
  });

  it('con ?hoy=AAAA-MM-DD se usa un reloj fijo en esa fecha', () => {
    const reloj = crearRelojDeDesarrollo('?hoy=2026-11-20', almacen());
    expect(reloj).toBeInstanceOf(RelojFijo);
    expect(reloj.hoy().iso).toBe('2026-11-20');
  });

  it('la fecha simulada se recuerda en la pestaña, para navegar y recargar sin el parámetro', () => {
    const sesion = almacen();
    crearRelojDeDesarrollo('?hoy=2026-11-20', sesion);
    expect(sesion.datos.get(CLAVE_FECHA_SIMULADA)).toBe('2026-11-20');
    expect(crearRelojDeDesarrollo('', sesion).hoy().iso).toBe('2026-11-20');
  });

  it('?hoy= vacío vuelve a la fecha real', () => {
    const sesion = almacen({ [CLAVE_FECHA_SIMULADA]: '2026-11-20' });
    expect(crearRelojDeDesarrollo('?hoy=', sesion)).toBeInstanceOf(RelojSistema);
    expect(sesion.datos.has(CLAVE_FECHA_SIMULADA)).toBe(false);
  });

  it('una fecha inválida se ignora y se usa el reloj del sistema', () => {
    const sesion = almacen();
    expect(crearRelojDeDesarrollo('?hoy=2026-02-30', sesion)).toBeInstanceOf(RelojSistema);
    expect(sesion.datos.has(CLAVE_FECHA_SIMULADA)).toBe(false);
  });

  it('funciona sin almacenamiento de sesión', () => {
    expect(crearRelojDeDesarrollo('?hoy=2026-11-20', null).hoy().iso).toBe('2026-11-20');
    expect(crearRelojDeDesarrollo('', null)).toBeInstanceOf(RelojSistema);
  });

  it('con la fecha simulada, ahora() usa la hora real para ordenar las cargas entre recargas', () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date(2026, 10, 22, 10, 0));
    try {
      expect(crearRelojDeDesarrollo('?hoy=2026-11-20', null).ahora()).toBe(
        new Date(2026, 10, 22, 10, 0).getTime(),
      );
    } finally {
      vi.useRealTimers();
    }
  });
});
