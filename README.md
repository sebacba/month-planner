# Month Planner

App mobile (Android) que convierte "lo que entra menos lo que ya está comprometido" en un número simple: **cuánto podés gastar hoy**.

La documentación del producto está en [`docs/`](docs/):

- [Visión, alcance del MVP y reglas de negocio](docs/vision-y-alcance-mvp.md)
- [Diseño funcional](docs/diseno-funcional.md)
- [Arquitectura](docs/arquitectura.md)
- [Plan de construcción](docs/plan-construccion.md)

## Requisitos

- Node.js 24 LTS (ver `.nvmrc`)
- Ionic CLI (`npm i -g @ionic/cli`)

## Comandos

| Comando                 | Qué hace                                                                  |
| ----------------------- | ------------------------------------------------------------------------- |
| `npm install`           | Instala las dependencias                                                  |
| `ionic serve`           | Levanta la app en `http://localhost:8100` con recarga en vivo (prueba M1) |
| `npm run lint`          | ESLint, incluida la regla de capas (`eslint-plugin-boundaries`)           |
| `npm test`              | Tests unitarios y de componentes (Vitest)                                 |
| `npm run test:coverage` | Tests con cobertura; el dominio exige el 100 %                            |
| `npm run e2e`           | Tests de punta a punta (Playwright, perfiles Pixel 7 y 360 × 640)         |
| `npm run build`         | Build web de producción en `dist/month-planner/browser`                   |
| `npm run format`        | Formatea el código con Prettier                                           |

La primera vez que se corren los e2e hay que instalar el navegador: `npx playwright install chromium`.
