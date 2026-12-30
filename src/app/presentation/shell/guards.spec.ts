import { TestBed } from '@angular/core/testing';
import { CanMatchFn, provideRouter } from '@angular/router';
import { PeriodoBuilder, unPeriodo } from '../../../testing/builders/periodo.builder';
import { puertosEnMemoria } from '../../../testing/puertos-en-memoria';
import { proveerPuertos } from '../state/puertos';
import { conPeriodoAbierto, recienCerrado, sinPeriodos } from './guards';

/** Los períodos guardados en cada estado de la app. */
const PERIODOS: Readonly<Record<string, () => PeriodoBuilder[]>> = {
  'sin períodos': () => [],
  'con uno abierto': () => [unPeriodo()],
  'recién cerrado': () => [unPeriodo().cerradoEl('2026-11-14')],
};

/** `entra`, o la dirección a la que redirige. */
const correr = async (guard: CanMatchFn, estado: string): Promise<string> => {
  const puertos = puertosEnMemoria('2026-11-14');
  for (const p of PERIODOS[estado]?.() ?? []) await puertos.periodos.guardar(p.build());
  TestBed.configureTestingModule({ providers: [provideRouter([]), ...proveerPuertos(puertos)] });
  const respuesta = await TestBed.runInInjectionContext(() =>
    guard({}, [], {} as Parameters<CanMatchFn>[2]),
  );
  return respuesta === true ? 'entra' : String(respuesta);
};

// H6.2 — Cada estado de la app tiene una sola pantalla de entrada (RN-43, RN-44).
describe('guards por estado (RN-43, RN-44)', () => {
  it.each`
    guard                  | funcion              | estado               | esperado
    ${'sinPeriodos'}       | ${sinPeriodos}       | ${'sin períodos'}    | ${'entra'}
    ${'sinPeriodos'}       | ${sinPeriodos}       | ${'con uno abierto'} | ${'/hoy'}
    ${'sinPeriodos'}       | ${sinPeriodos}       | ${'recién cerrado'}  | ${'/cierre'}
    ${'conPeriodoAbierto'} | ${conPeriodoAbierto} | ${'sin períodos'}    | ${'/inicio'}
    ${'conPeriodoAbierto'} | ${conPeriodoAbierto} | ${'con uno abierto'} | ${'entra'}
    ${'conPeriodoAbierto'} | ${conPeriodoAbierto} | ${'recién cerrado'}  | ${'/cierre'}
    ${'recienCerrado'}     | ${recienCerrado}     | ${'sin períodos'}    | ${'/inicio'}
    ${'recienCerrado'}     | ${recienCerrado}     | ${'con uno abierto'} | ${'/hoy'}
    ${'recienCerrado'}     | ${recienCerrado}     | ${'recién cerrado'}  | ${'entra'}
  `('$guard, $estado: $esperado', async ({ funcion, estado, esperado }) => {
    expect(await correr(funcion, estado)).toBe(esperado);
  });
});
