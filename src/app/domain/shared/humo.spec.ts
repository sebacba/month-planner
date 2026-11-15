// Test de humo del dominio (iteración 0).
// Verifica que un spec de `domain/` compila y corre en Vitest sin importar Angular.
// La regla de capas (ESLint boundaries) impide que el dominio dependa de Angular.
describe('Dominio — humo', () => {
  it('compila y corre sin Angular', () => {
    const fechaIso = '2026-11-14';
    expect(fechaIso.split('-').map(Number)).toEqual([2026, 11, 14]);
  });
});
