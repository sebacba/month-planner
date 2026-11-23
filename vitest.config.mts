import { defineConfig } from 'vitest/config';

// Configuración que el builder de Angular (`ng test`) combina con la suya.
// Umbral de cobertura del dominio: 100 % (arquitectura, secciones 9.3 y 9.8).
export default defineConfig({
  test: {
    coverage: {
      provider: 'v8',
      reporter: ['text', 'html', 'lcov', 'json-summary'],
      thresholds: {
        'src/app/domain/**': {
          lines: 100,
          branches: 100,
          functions: 100,
          statements: 100,
        },
      },
    },
  },
});
