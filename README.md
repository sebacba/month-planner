# Month Planner

**¿Cuánto puedo gastar hoy?** Month Planner es una app mobile (Android) que convierte "lo que entra menos lo que ya está comprometido" en un único número diario, y lo recalcula con cada gasto que cargás.

> **Estado:** en desarrollo. Iteraciones 0 a 5 terminadas de un plan de 8 (0 a 7), y la 6 construida, probada a mano y en revisión. Hoy funciona en el navegador con emulación mobile; la versión nativa para Android es la iteración final.

<p align="center">
  <img src="docs/media/hoy.png" alt="Pantalla Hoy: cuánto podés gastar hoy, lo gastado contra el presupuesto del día y el disponible del período" width="240">
  <img src="docs/media/cargar-gasto.png" alt="Carga de un gasto con monto, concepto nuevo, categoría y fecha" width="240">
  <img src="docs/media/movimientos.png" alt="Movimientos: gastos del período agrupados por día" width="240">
</p>
<p align="center">
  <img src="docs/media/inicio.png" alt="Primer uso: inicio del primer período" width="240">
  <img src="docs/media/hoy-vacio.png" alt="Pantalla Hoy recién iniciado el período, con los avisos para cargar los ingresos y los gastos fijos" width="240">
  <img src="docs/media/nuevo-ingreso.png" alt="Carga de un ingreso con monto, concepto y fecha" width="240">
</p>

## Qué hace hoy

- Iniciar un período mensual y cargar ingresos.
- Ver **"Hoy podés gastar"**, con un semáforo, el desglose de la cuenta paso a paso y los últimos 7 días.
- Cargar gastos por categoría; editarlos y eliminarlos con **Deshacer**.
- Cambiar el **fin estimado** (hasta qué día tiene que alcanzar la plata), con un aviso cuando esa fecha ya pasó.
- **Historial día por día** del período: presupuesto, gasto y saldo de cada día, recalculados con cada corrección.
- **Cerrar el período** con un resumen de ingresos, gastos fijos y gastos por categoría, y elegir si lo que sobró o faltó pasa al período siguiente o se descarta.
- Empezar un **período nuevo** con los fijos de la plantilla, o **reiniciar** el último si se cerró por error.
- Consultar los **períodos cerrados**, con su resultado y su detalle día por día.
- Alerta cuando el disponible del período queda en negativo.
- **Gastos fijos** del mes con monto estimado y real: pagarlos, omitirlos y guardarlos en una plantilla para los próximos períodos.
- Conceptos con **autocompletado** y **categoría sugerida** según lo que ya cargaste.
- Los datos se guardan en el dispositivo y sobreviven al cerrar la app.

**Próxima iteración:** la app nativa en el teléfono, con SQLite.

## Stack

Angular 22 · Ionic 9 · Capacitor 8 (Android) · TypeScript · Dexie (IndexedDB) · Vitest · Playwright · ESLint con reglas de capas · GitHub Actions

## Cómo se construyó

Lo desarrollé con **Claude Code** como equipo de desarrollo, con la misma disciplina que un proyecto profesional:

1. **Documentación antes que código:** visión y alcance del MVP, diseño funcional, arquitectura y plan de construcción, todos versionados y aprobados (en [`docs/`](docs/)).
2. **Iteraciones como cortes verticales:** cada una termina con una versión que se puede usar y probar a mano, en su propia rama y con su propio PR.
3. **Modo orquestado:** una sesión de IA coordina y no programa. Abre una sesión por tarea (plan, infraestructura, tests, código, verificación y prueba manual), revisa lo que cada una entrega y me lo presenta. Yo apruebo cada paso, tomo las decisiones de negocio y hago el merge.
4. **Test first, sin excepciones:** rojo → verde → refactor con la suite completa en cada paso. Más de 1.200 tests unitarios y de componentes, cobertura del dominio al 100 % y 75 escenarios e2e en dos perfiles de celular.
5. **Arquitectura protegida por herramientas:** el lint impide que una capa importe a otra que no corresponde, y todas las fórmulas del dominio viven en un solo lugar.

Mi rol: definir el producto y las reglas de negocio, aprobar la arquitectura, revisar lo que genera la IA, probar cada versión y decidir.

## Documentación

- [Visión, alcance del MVP y reglas de negocio](docs/vision-y-alcance-mvp.md)
- [Diseño funcional](docs/diseno-funcional.md)
- [Arquitectura](docs/arquitectura.md)
- [Plan de construcción](docs/plan-construccion.md)
- [Guía de desarrollo: requisitos, comandos y pruebas](docs/DESARROLLO.md)

## Autor

**Rodolfo Sebastián Barrionuevo**, Senior Full Stack Developer (.NET / Angular).
[LinkedIn](https://www.linkedin.com/in/sebastian-barrionuevo)

---

© 2026 Rodolfo Sebastián Barrionuevo. Todos los derechos reservados.
El código se publica solo para consulta. No se permite copiarlo, modificarlo, distribuirlo ni usarlo, total o parcialmente, sin autorización escrita del autor.
