# Month Planner

App mobile (Android) que convierte "lo que entra menos lo que ya está comprometido" en un número simple: **cuánto podés gastar hoy**.

La documentación del producto está en [`docs/`](./):

- [Visión, alcance del MVP y reglas de negocio](vision-y-alcance-mvp.md)
- [Diseño funcional](diseno-funcional.md)
- [Arquitectura](arquitectura.md)
- [Plan de construcción](plan-construccion.md)

## Requisitos

- Node.js 24 LTS (ver `.nvmrc`)
- Ionic CLI (`npm i -g @ionic/cli`)

## Comandos

| Comando                   | Qué hace                                                                  |
| ------------------------- | ------------------------------------------------------------------------- |
| `npm install`             | Instala las dependencias                                                  |
| `ionic serve`             | Levanta la app en `http://localhost:8100` con recarga en vivo (prueba M1) |
| `npm run lint`            | ESLint, incluida la regla de capas (`eslint-plugin-boundaries`)           |
| `npm test`                | Tests unitarios y de componentes (Vitest)                                 |
| `npm run test:coverage`   | Tests con cobertura; el dominio exige el 100 %                            |
| `npm run e2e`             | Tests de punta a punta (Playwright, perfiles Pixel 7 y 360 × 640)         |
| `npm run build`           | Build web de producción en `dist/month-planner/browser`                   |
| `npm run verificar:build` | El build de producción no incluye la fecha simulada (`?hoy=`)             |
| `npm run format`          | Formatea el código con Prettier                                           |

La primera vez que se corren los e2e hay que instalar el navegador: `npx playwright install chromium`.

`npm run verificar:build` (después de `npm run build`) comprueba que el build de producción no incluya la fecha simulada.

## Fecha simulada (solo en desarrollo)

Con `ionic serve`, agregá `?hoy=AAAA-MM-DD` a la dirección para simular otro día, por ejemplo `http://localhost:8100/?hoy=2026-11-15`. La fecha se recuerda en esa pestaña mientras navegás y recargás; `?hoy=` vacío vuelve a la fecha real. El build de producción no tiene esta opción.

Los datos se guardan en IndexedDB del navegador. Para empezar de cero: DevTools → Application → Storage → **Clear site data**.

---

© 2026 Rodolfo Sebastián Barrionuevo. Todos los derechos reservados.
El código se publica solo para consulta. No se permite copiarlo, modificarlo, distribuirlo ni usarlo, total o parcialmente, sin autorización escrita del autor.
