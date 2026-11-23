// @ts-check
import angular from 'angular-eslint';
import boundaries from 'eslint-plugin-boundaries';
import prettier from 'eslint-config-prettier';
import tseslint from 'typescript-eslint';

/**
 * Capas y reglas de dependencia (arquitectura, sección 4.2).
 * - domain: solo TypeScript estándar, sin paquetes externos.
 * - application: domain, sin paquetes externos.
 * - infrastructure: application (puertos), domain y paquetes externos.
 * - presentation: application, domain y paquetes externos (Angular, Ionic).
 * - app (app.config.ts, app.routes.ts, app.ts, main.ts): raíz de composición, arma los providers.
 * - testing: utilidades de test (builders, fakes, contratos).
 */
const capas = [
  { type: 'domain', pattern: 'src/app/domain' },
  { type: 'application', pattern: 'src/app/application' },
  { type: 'infrastructure', pattern: 'src/app/infrastructure' },
  { type: 'presentation', pattern: 'src/app/presentation' },
  { type: 'testing', pattern: 'src/testing' },
  // Raíz de composición: el resto de `src/` (app.ts, app.config.ts, app.routes.ts, main.ts, test-setup.ts).
  { type: 'app', pattern: 'src' },
];

const local = (/** @type {string[]} */ ...types) => ({ to: { element: { types } } });
const externo = { to: { module: { origin: ['external', 'core'] } } };

/**
 * Políticas de dependencia entre capas. Con `conTesting`, cada capa puede usar además las utilidades
 * de `src/testing/` (builders, fakes y contratos): solo se aplica a los `*.spec.ts`.
 */
const politicas = (conTesting = false) => {
  const extra = conTesting ? ['testing'] : [];
  return [
    { from: { element: { type: 'domain' } }, allow: local('domain', ...extra) },
    {
      from: { element: { type: 'application' } },
      allow: local('domain', 'application', ...extra),
    },
    {
      from: { element: { type: 'infrastructure' } },
      allow: [local('domain', 'application', 'infrastructure', ...extra), externo],
    },
    {
      from: { element: { type: 'presentation' } },
      allow: [local('domain', 'application', 'presentation', ...extra), externo],
    },
    {
      from: { element: { type: 'testing' } },
      allow: [local('domain', 'application', 'infrastructure', 'testing'), externo],
    },
    {
      from: { element: { type: 'app' } },
      allow: [
        local('domain', 'application', 'infrastructure', 'presentation', 'testing', 'app'),
        externo,
      ],
    },
  ];
};

const reglaDeCapas = (conTesting = false) => [
  'error',
  {
    default: 'disallow',
    checkAllOrigins: true,
    message:
      'Regla de capas (arquitectura §4.2): "{{ from.element.types.[0] }}" no puede depender de {{ to.module.source }}{{ to.element.types.[0] }}.',
    policies: politicas(conTesting),
  },
];

export default tseslint.config(
  {
    ignores: [
      'dist/',
      'www/',
      'android/',
      'coverage/',
      '.angular/',
      'playwright-report/',
      'test-results/',
    ],
  },
  {
    files: ['**/*.ts'],
    extends: [
      ...tseslint.configs.recommended,
      ...tseslint.configs.stylistic,
      ...angular.configs.tsRecommended,
    ],
    processor: angular.processInlineTemplates,
    rules: {
      '@angular-eslint/directive-selector': [
        'error',
        { type: 'attribute', prefix: 'app', style: 'camelCase' },
      ],
      '@angular-eslint/component-selector': [
        'error',
        { type: 'element', prefix: 'app', style: 'kebab-case' },
      ],
    },
  },
  {
    files: ['**/*.html'],
    extends: [...angular.configs.templateRecommended, ...angular.configs.templateAccessibility],
    rules: {},
  },
  {
    files: ['src/**/*.ts'],
    plugins: { boundaries },
    settings: {
      'boundaries/elements': capas,
      'import/resolver': { typescript: { project: './tsconfig.json' } },
    },
    rules: {
      'boundaries/no-unknown-files': 'error',
      'boundaries/dependencies': reglaDeCapas(),
    },
  },
  {
    // Los specs de cualquier capa pueden usar src/testing/ (arquitectura §9.4).
    files: ['src/**/*.spec.ts'],
    rules: { 'boundaries/dependencies': reglaDeCapas(true) },
  },
  prettier,
);
