# Month Planner — Plan de construcción del MVP

| | |
|---|---|
| **Documento** | Plan de construcción del MVP: iteraciones, historias, tests y checklists |
| **Versión** | 1.17 |
| **Fecha** | 30/12/2026 |
| **Estado** | ✅ Aprobado (14/11/2026), con los cambios de las v1.1 a v1.17 |
| **Base funcional** | [`vision-y-alcance-mvp.md`](vision-y-alcance-mvp.md) v1.12 (aprobado) · [`diseno-funcional.md`](diseno-funcional.md) v1.8 (aprobado) |
| **Base técnica** | [`arquitectura.md`](arquitectura.md) v1.13 (aprobado) |

---

## 0. Prompt para iniciar cada iteración (modo orquestado)

Copiá este prompt en una sesión nueva y reemplazá `{N}` por el número de la iteración. Esa sesión es el **orquestador**: no construye, sino que abre una sesión por tarea, revisa lo que cada una entrega y te lo presenta. Se probó en la iteración 3 y se adoptó para el resto del plan (v1.10).

````markdown
# Iteración {N} — Month Planner (modo orquestado)

Actuá como un equipo formado por un desarrollador Angular y mobile senior, un analista de sistemas, un technical leader y un arquitecto senior. Vas a ejecutar la **iteración {N}** del plan de construcción del MVP de Month Planner. La iteración se divide en **6 tareas**, y cada tarea corre en **su propia sesión**.

## 1. Tu rol: orquestador
- Esta sesión no construye. Abre las sesiones de las tareas en orden, una por vez, en esta misma carpeta y sobre la rama de la iteración (sin worktree propio).
- A cada sesión le pasa un **brief completo**: el objetivo de la tarea, el estado en el que arranca, las decisiones aprobadas hasta ese momento y las reglas comunes (sección 3).
- Cada sesión le reporta al orquestador cuando termina. El orquestador **verifica el resultado** (archivos, diff, rama, salida de los comandos) y no se queda solo con el reporte. Después me presenta un resumen y **espera mi ok antes de abrir la sesión siguiente**.
- Si una sesión necesita una decisión, se la pregunta al orquestador y el orquestador me la trae. Las de negocio me las pregunta. Las técnicas me las propone con una recomendación.
- Las correcciones y los pedidos de seguimiento se le mandan a la sesión que tiene el contexto, no a una nueva.
- Si algo falla o queda incompleto, no se pasa a la tarea siguiente. Se decide conmigo si se corrige en la misma sesión o en una nueva.
- Si una sesión avanza sobre una tarea que no le corresponde, el orquestador la frena, revisa lo que dejó y me lo presenta antes de seguir.

## 2. Tareas

**Tarea 1 — Presentación del plan** (solo lectura, no modifica archivos)
- Lee completos `vision-y-alcance-mvp.md`, `diseno-funcional.md`, `arquitectura.md` y `plan-construccion.md`. Si un documento contradice al de visión, manda el de visión. Cualquier diferencia que encuentre se avisa y se decide conmigo.
- Revisa el código y el estado de git: rama, últimos commits y si la iteración anterior ya está mergeada en `main` y cerrada en el plan. Si no lo está, lo avisa.
- Reporta:
  - el objetivo y qué voy a poder probar a mano al terminar;
  - la rama;
  - los tests por historia, con su RN;
  - los archivos que se van a crear o modificar;
  - los cambios en la documentación;
  - la infraestructura o las dependencias que hagan falta;
  - las contradicciones entre documentos, los riesgos, las dudas y las decisiones pendientes, cada una con su recomendación.

**Tarea 2 — Rama, infraestructura y dependencias**
- Crea la rama de la iteración desde `main` actualizado.
- Instala o ajusta dependencias, configuración y scripts. Hace solo lo que se aprobó en la tarea 1. Si no hace falta nada, lo dice y solo crea la rama. Los cambios de esquema que son código de producción con su test van en las tareas 3 y 4.
- Verifica la línea base en la rama nueva con los mismos pasos que el CI: lint (incluido el de capas), formato, unitarios con cobertura, build, `verificar:build` y e2e. Si algo falla, lo reporta sin arreglarlo.

**Tarea 3 — Tests primero (spec first)**
- Escribe todos los tests del paquete: unitarios, de contrato, de componentes, de migración y los e2e.
- Para que compile, crea solo stubs mínimos, sin lógica.
- Corre la **suite completa**. Los tests nuevos y los que cambian de expectativa tienen que **fallar** (rojo) por la razón correcta, no por errores de compilación o de configuración. Los demás tienen que seguir en verde. Lint y formato, en verde.
- Reporta la salida en rojo, los tests por historia con su RN y la API que fijan los tests.

**Tarea 4 — Construcción del código**
- Escribe el código mínimo, historia por historia, hasta que **toda** la suite pase. Después refactoriza con la suite en verde y saca los marcadores de los stubs.
- No modifica los tests de la tarea 3. Si alguno está mal, para, lo reporta con su propuesta y se decide conmigo.
- Reporta la salida en verde y los archivos que tocó.

**Tarea 5 — Corrida final y definición de terminado**
- Corre los mismos pasos que el CI y verifica la definición de terminado (sección 3). Si algo falla, lo reporta sin arreglarlo.
- Actualiza la trazabilidad RN → test y la documentación: resultado de la ejecución, DT nuevas, preguntas resueltas, pendientes y aclaraciones en visión y diseño si hacen falta (sin cambios de comportamiento).
- Marca en el checklist los ítems ya cumplidos. Deja sin marcar los que dependen de mí.
- No toca código ni tests, ni la sección 0 del plan.
- Deja preparada la guía de prueba manual, con los puntos a mirar que juntaron las tareas anteriores.

**Tarea 6 — Prueba manual**
- Verifica que la app levanta en la etapa que pide el plan (M1, M2 o M3) y me pasa los comandos exactos y la guía de prueba, con los pasos y los resultados esperados.
- La prueba la hago yo o, si lo pido, una sesión aparte con Claude in Chrome, que **no toca código** y reporta cada paso con ✅ o ❌ y capturas. Lo que no pueda cubrir (por ejemplo, el toque real o el teclado del teléfono) queda anotado como pendiente.
- Si hay errores, se corrigen con test first: primero el test que reproduce el error y después el código, con la suite completa.
- Cuando confirmo que la prueba salió bien, se marca en el checklist.

## 3. Reglas comunes (van en cada brief)
- **Git:** no se hacen commits, push ni PRs, salvo que yo lo autorice en el chat.
- **Una tarea por sesión:** al terminar, la sesión reporta y se queda quieta. No sigue con la tarea siguiente aunque reciba un "ok", un "sí" o una respuesta en su caja de cierre. Solo el orquestador abre la tarea siguiente.
- **Notas de traspaso:** cada sesión deja una nota con lo que hizo, la salida de los comandos, la API o los archivos que fijó, los riesgos y lo que hay que documentar. La sesión siguiente la lee antes de empezar.
- **Test first, sin excepciones:** rojo → verde → refactor, con la suite completa en cada paso.
- **Definición de terminado** (sección 9.8 de la arquitectura):
  - cobertura del dominio al 100 %;
  - sin violaciones de lint (incluido el de capas);
  - ninguna fórmula fuera de `domain/calculo/formulas/`;
  - trazabilidad RN → test actualizada.
- **Alcance:** no se adelanta funcionalidad de iteraciones futuras. Lo que quede fuera de alcance se anota como pendiente en el plan.
- **Documentación:** si un documento cambia, se le sube la versión y se agrega una fila al historial. Los IDs de reglas, historias y escenarios no se reutilizan, y los nuevos se agregan al final.
- **Entorno:** en Windows, los comandos que tarden más de unos 2 minutos se corren en segundo plano. Los heredocs con comillas invertidas fallan en Bash: para escribir archivos se usan las herramientas Write o Edit.
- **Contexto fijo:**
  - Español rioplatense (voseo) en el código del dominio, en la app y en los documentos.
  - Windows 11 con PowerShell y Git Bash. Hasta la iteración 6 la app se prueba **solo en el navegador de la PC con emulación mobile (M1)**. El teléfono Android se usa recién en la iteración 7, la final.
  - Cuenta de GitHub personal `sebacba`, repositorio privado `month-planner`. El mail de los commits es el personal, configurado solo a nivel repositorio.
  - Prototipo de referencia (comportamiento y UI, no es código reutilizable): artefacto "Month Planner", versión 9, https://claude.ai/artifact/2BA3a5V9pGGLzxRY7z4fbm. La fecha simulada, la etiqueta "Prueba" y "Borrar todo" son del prototipo y no van al MVP.
- **Reporte final de cada sesión:** qué hizo, qué archivos tocó, la salida de los comandos, qué quedó pendiente y qué decisiones necesita.

## 4. Cierre de la iteración
1. Con la prueba manual aprobada, el commit, el push y el PR los hago yo o los autorizo en el chat. El CI tiene que estar en verde.
2. Después del merge, el orquestador actualiza `main`, cierra la iteración en el plan (estado "Terminada" y los ítems del usuario en el checklist, con el PR y el commit del merge) y espera mi ok para commitearlo.

La iteración termina cuando el merge está hecho y el plan, cerrado.
````

---

## 1. Objetivo y reglas del plan

Construir el MVP en **iteraciones cortas, cada una con una versión funcional** de la app que se puede usar y probar a mano con todo lo construido hasta ese momento.

| Regla | Detalle |
|---|---|
| Un paquete por iteración | Cada iteración la lleva una **sesión orquestadora** nueva, iniciada con el prompt de la sección 0, que abre una sesión por tarea (plan, infraestructura, tests, código, corrida final y prueba manual). Entre una tarea y la siguiente, el usuario da el ok. |
| Una rama y un PR por iteración | Rama `iteracion-N-<nombre>` (sección 3). La iteración 0 se trabaja en `main`. |
| Sin commits del asistente | El asistente deja los cambios en la rama. El usuario revisa y hace el commit, el push y el PR, o se los autoriza al asistente en el chat. El merge lo hace siempre el usuario. |
| Test first | Rojo → verde → refactor, con la suite completa en cada paso (arquitectura, sección 9). |
| Versión funcional al cierre | Al terminar cada iteración, la app abre, persiste los datos y ofrece todo lo construido hasta ahí. |
| Fin de la iteración | Cuando el usuario prueba a mano la versión lograda y da el ok. |

### 1.1 Ciclo de una iteración

```
 1. Sesión orquestadora nueva con el prompt (sección 0)
 2. Tarea 1 — plan: lectura de la documentación y del repositorio ──► ok del usuario
 3. Tarea 2 — rama, infraestructura y línea base en verde      ──► ok del usuario
 4. Tarea 3 — tests de todas las historias, suite en rojo        ──► ok del usuario
 5. Tarea 4 — código mínimo y refactor, suite en verde           ──► ok del usuario
 6. Tarea 5 — DoD, trazabilidad, documentación y checklist      ──► ok del usuario
 7. Tarea 6 — prueba manual (M1 / M2 / M3) ──► correcciones (test first) si hace falta
 8. Commit, push y PR (usuario o autorizado) ──► CI en verde ──► merge a main (usuario)
 9. Iteración terminada: el orquestador cierra el estado en la sección 2 y el checklist

 Cada tarea corre en su propia sesión, reporta al orquestador y se queda quieta.
 El orquestador verifica el resultado antes de presentarlo.
```

---

## 2. Mapa y estado de las iteraciones

| It. | Rama | Versión funcional al terminar | Pruebas manuales | Estado |
|---|---|---|---|---|
| 0 | `main` | Proyecto por defecto con las 4 pestañas vacías, en la PC | M1 | ✅ Terminada |
| 1 | `iteracion-1-hoy-e-ingresos` | Iniciar el período, cargar ingresos y ver "Hoy podés gastar" | M1 | ✅ Terminada |
| 2 | `iteracion-2-gastos-y-movimientos` | Cargar gastos y ver, corregir y eliminar movimientos | M1 | ✅ Terminada |
| 3 | `iteracion-3-conceptos` | Conceptos con autocompletado y categoría sugerida | M1 | ✅ Terminada |
| 4 | `iteracion-4-gastos-fijos` | Listado de fijos con estimado y real, plantilla, pagar y omitir | M1 | ✅ Terminada |
| 5 | `iteracion-5-fin-estimado-e-historial` | Cambiar el fin estimado y ver el historial día por día | M1 | ✅ Terminada |
| 6 | `iteracion-6-cierre-y-nuevo-periodo` | Ciclo completo: cerrar, nuevo período con arrastre, reiniciar y consultar cerrados | M1 | ✅ Terminada |
| 7 | `iteracion-7-android-en-el-telefono` | **MVP completo** instalado en tu teléfono Android, con SQLite | M1 (regresión) · **M3** · M2 (opcional) | ⏳ Pendiente |

Estados: ⏳ Pendiente · 🔨 En curso · 🔍 En revisión del usuario · ✅ Terminada (prueba manual ok y mergeada).

### 2.1 Dependencias

```
0 ─► 1 ─► 2 ─► 3 ─► 4 ─► 5 ─► 6 ─► 7
         │         │              ▲
         │         └─ 4 usa el autocompletado de 3 en los fijos
         └─ 2 usa el dominio de cálculo y la persistencia de 1
                                   └─ 7 reemplaza la persistencia nativa al final
```

El orden respeta lo acordado: primero el dominio de cálculo con el golden test (iteración 1), después la carga y los conceptos (2 y 3), los fijos (4), el historial (5), el ciclo de cierre e inicio (6) y por último la iteración final (7): SQLite, el build nativo y la **primera prueba en el teléfono**. La diferencia con el plan original de la arquitectura es que cada iteración ahora es un **corte vertical** (dominio + aplicación + UI) para que siempre haya una versión funcional (DT-1).

### 2.2 Cobertura del alcance

| Iteración | Funcionalidades | Pantallas | Reglas | Escenarios e2e |
|---|---|---|---|---|
| 0 | — | Estructura de pestañas | — | Humo |
| 1 | F01 (inicio), F04, F07 (parcial), F10 (web) | P01, P02 (parcial), P03, P04 (alta) | RN-01 a RN-05, RN-12, RN-13, RN-14, RN-17 a RN-22 (dominio), RN-24, RN-29, RN-41 (ingresos), RN-42 (fin por defecto), RN-43, RN-45 | E2E-07, E2E-01 (parcial) |
| 2 | F05, F06, F07 | P02, P04 y P05 (alta y edición), P06 | RN-15, RN-17, RN-22 (UI), RN-29 a RN-33 | E2E-06, E2E-10 (Movimientos) |
| 3 | F11 | P04, P05 (autocompletado) | RN-16, RN-34 a RN-39 | E2E-02, E2E-03 |
| 4 | F02, F03 | P07, P08, P09 | RN-07 a RN-13, RN-22 (fijos), RN-41 (fijos) | E2E-04, E2E-01 (completo), E2E-10 (Fijos) |
| 5 | F01 (fin estimado), F08 | P10 (período abierto), P12 | RN-17, RN-18, RN-42, RN-45 | E2E-09, E2E-10 (Historial) |
| 6 | F01 (consulta), F09 | P02, P03 y P06 (arrastre y cierre), P10 (cerrados), P11, P13, P14 | RN-05, RN-06, RN-25 a RN-28, RN-40, RN-44, RN-45 | E2E-05, E2E-08, E2E-10 (P11 y P13), E2E-11, E2E-12, E2E-13, E2E-14 |
| 7 | F10 (nativo) | Todas, en el teléfono | RN-02 (índice en base), todas en regresión | Smoke en emulador (CI) |

---

## 3. Decisiones técnicas del plan

| ID | Decisión | Motivo | Estado |
|---|---|---|---|
| DT-1 | **Ocho iteraciones (0 a 7) como cortes verticales**, en lugar de las seis por capas del plan original de la arquitectura. | Cada iteración tiene que terminar con una versión funcional que se pueda probar a mano. | ✅ Aplicada (arquitectura v1.3, sección 13) |
| DT-2 | **IndexedDB con Dexie como persistencia desde la iteración 1**, en el navegador. SQLite nativo llega en la iteración 7. | Con datos que sobreviven al recargar, cada versión se puede usar varios días seguidos. El puerto de repositorio permite cambiar el adaptador sin tocar el dominio. | ✅ Aplicada |
| DT-3 | ~~Prueba manual en el teléfono (M2) desde la iteración 1.~~ **Reemplazada por DT-8** (v1.1). | — | ❌ Reemplazada |
| DT-4 | **Proyecto creado con `ng new`** (Vitest por defecto) y después Ionic (`ng add @ionic/angular`) y Capacitor (`npx cap init` y `npx cap add android`, que genera el proyecto Android sin compilarlo), en la raíz del repositorio junto a `docs/`. | El *starter* de Ionic trae Karma/Jasmine; `ng new` trae Vitest, que es el que fija la arquitectura. | ✅ Aplicada |
| DT-5 | **Fuentes empaquetadas con la app** (`@fontsource/bricolage-grotesque`, `@fontsource/figtree`), sin Google Fonts. | La app funciona sin conexión (P5, F10). | ✅ Aplicada |
| DT-6 | **Datos de prueba entre iteraciones:** si una iteración cambia el esquema de Dexie, incluye una migración (`version(n).upgrade`). Si no es posible, la guía de prueba avisa que hay que borrar los datos del sitio. | Hasta la iteración 7 los datos son de prueba, pero conviene no perderlos sin aviso. | ✅ Aplicada |
| DT-7 | **Fecha simulada solo en los builds de desarrollo**, con el parámetro `?hoy=AAAA-MM-DD`, que reemplaza el `Reloj` por un `RelojFijo`. No existe en el build de producción (se descarta en la compilación). | Varias reglas dependen del paso de los días (presupuesto, historial, fin estimado, cierre) y no se pueden probar a mano sin esperar días reales. La arquitectura ya prevé el mismo mecanismo para los e2e (sección 9.7). | ✅ Aprobada (arquitectura v1.4, ADR-13) |
| DT-8 | **Hasta la iteración 6, las pruebas manuales son solo en el navegador de la PC con emulación mobile (M1).** El teléfono se usa recién en la iteración 7, que es la final: ahí se instalan las herramientas de Android y se prueba la app nativa (M3). | Decisión del usuario. Las herramientas de Android y el teléfono no hacen falta mientras se construye. Para no descubrir tarde problemas del build de Android, el CI compila el APK de desarrollo desde la iteración 0. | ✅ Aplicada (arquitectura v1.5, sección 9.9) |
| DT-9 | **Versiones del stack y Node.js 24 LTS** (iteración 0): Node 24.22.3, Angular 22.2, Ionic 9.0, Capacitor 8.6, Vitest 5.1, Playwright 1.65, ESLint 9 y eslint-plugin-boundaries 7.4. Solo se instala Chromium para Playwright. El presupuesto de tamaño del bundle inicial sube a 800 kB (aviso) y 1,5 MB (error); en la iteración 2 el aviso pasa a 1 MB, por decisión del usuario. | Angular 22 y Capacitor 8 no soportan Node 20. Node 24 es LTS hasta 2028 y tiene más rodaje que la 26. Los perfiles mobile de Playwright usan Chromium. Ionic ocupa unos 550 kB y la app se carga desde el teléfono, sin red. | ✅ Aplicada (arquitectura v1.6, sección 3) |
| DT-10 | **Persistencia web con Dexie (esquema versión 1):** tablas `periodos`, `ingresos`, `gastosFijos` y `gastosVariables` como en la arquitectura §7.1, con un campo `orden` para recuperar los movimientos en el orden en que se cargaron. Un mismo *mapper* plano (`periodo.registro.ts`) sirve al repositorio en memoria y a Dexie. IndexedDB no tiene índices únicos parciales: RN-02 se verifica dentro de la transacción de `guardar`. | Mismo contrato para todas las implementaciones y un solo lugar donde se arma el agregado (y se rechaza un fijo pagado sin fecha de pago, ADR-12). | ✅ Aplicada (iteración 1) |
| DT-11 | **Detalles de la fecha simulada (DT-7):** `?hoy=` se recuerda en el `sessionStorage` de la pestaña, para navegar y recargar sin repetir el parámetro; `?hoy=` vacío vuelve a la fecha real. Con la fecha simulada, `ahora()` usa la hora real. `npm run verificar:build` (también en el CI) falla si el bundle de producción contiene el reloj simulado. | Sin recordar la fecha, el parámetro se pierde al cambiar de pestaña. La verificación cubre el riesgo de la sección 14. | ✅ Aplicada (iteración 1) |
| DT-12 | **Hojas inferiores con `HojasService` y `provideIonicAngular({ useSetInputAPI: true })`.** Ionic reserva la propiedad `modal` en los componentes que abre como hoja. | Sin `useSetInputAPI`, Ionic pisa los *signal inputs* con valores comunes y la hoja no se abre; lo detectaron los e2e. | ✅ Aplicada (iteración 1) |
| DT-13 | **Los `*.spec.ts` de cualquier capa pueden usar `src/testing/`** (builders, fakes, matchers y contratos). Para el resto del código, la regla de capas no cambia. | La arquitectura (§9.4) pone los builders en `src/testing/`, y sin esta excepción los specs del dominio no podían usarlos. | ✅ Aplicada (arquitectura v1.7, §4.2) |
| DT-14 | **Alcance mínimo de la iteración 1 que anticipa piezas posteriores:** `Concepto` solo limpia espacios y valida el largo (RN-39); la normalización (RN-34) llega en la 3. `GastoVariable` y `GastoFijo` todavía no tienen categoría (iteraciones 2 y 4). P03 muestra todas las líneas del diseño, con el arrastre y los fijos en $ 0 mientras no existan. RN-17 se verifica con dos períodos armados con el builder; `editarGasto` llega en la 2. | No adelantar funcionalidad y que la UI ya tenga la forma definitiva. | ✅ Aplicada (iteración 1) |
| DT-15 | **Categorías como unión de literales con los nombres de F06 tal cual** ("Educación", con tilde), y `aCategoria` para validar los datos que llegan de la UI o de la base (RN-32 si no existe, RN-33 si falta). | Es una lista cerrada que solo cambia con una versión nueva; guardar el nombre visible evita una tabla de traducción. | ✅ Aplicada (iteración 2, arquitectura v1.8) |
| DT-16 | **Dexie, esquema versión 2:** los gastos variables guardan la categoría y la migración pone "Otros" a los que no la tienen. | DT-6: no perder datos de prueba. En la iteración 1 no se podían cargar gastos, así que en la práctica no hay ninguno sin categoría. | ✅ Aplicada (iteración 2) |
| DT-17 | **Confirmación de eliminación con `ion-alert`** (`ConfirmarEliminacionService`): "¿Eliminar este movimiento?", con **Cancelar** y **Eliminar**. | En Android se ve como el diálogo del sistema y no suma dependencias. Si en la iteración 7 hace falta el diálogo nativo, se cambia por `@capacitor/dialog` sin tocar el resto. | ✅ Aplicada (iteración 2) |
| DT-18 | **«Deshacer» con comandos `RestaurarGasto` y `RestaurarIngreso`**, que devuelven el movimiento a su lugar original. El mensaje dura 6 segundos, como en el prototipo, y el store devuelve la función que deshace. | RN-31: deshacer de inmediato, sin perder el orden de carga. | ✅ Aplicada (iteración 2) |
| DT-19 | **"Te pasaste $X" sale de `FormulasDia.excedidoDia`** y los totales de Movimientos, del servicio de dominio `ResumenMovimientos` (con `Formulas.suma`). | DR-7: ninguna cuenta fuera de `formulas/`; los componentes solo muestran. | ✅ Aplicada (iteración 2, arquitectura v1.8) |
| DT-20 | **Los casos de `movimientos.spec.ts` se reparten** en `gasto-variable.spec.ts`, `periodo.spec.ts` y `registrar-gasto.spec.ts`. | La convención es un spec al lado de cada archivo de producción, y no hay un archivo `movimientos.ts`. | ✅ Aplicada (iteración 2, arquitectura v1.8 §9.6) |
| DT-21 | **Una misma hoja para el alta y la edición** (P04 con `ingreso`, P05 con `gasto`) y `formulario-movimiento.ts` con lo común: errores por campo y el flujo confirmar → eliminar → cerrar → «Deshacer». | Menos código repetido entre ingresos y gastos; la iteración 3 cambia el campo Concepto en un solo lugar por hoja. | ✅ Aplicada (iteración 2) |
| DT-22 | **e2e con ayudas comunes** (`e2e/ayudas.ts`) y localizadores dentro de la página activa (`app-movimientos-page`). | Ionic deja las otras pestañas en el DOM, ocultas: sin acotar, un mismo gasto aparece dos veces (lo detectaron los e2e). | ✅ Aplicada (iteración 2) |
| DT-23 | **Mensajes temporales encima de la barra de pestañas y «Deshacer» inmediato.** `MensajesService` ancla el toast a la barra (`positionAnchor`, id `barra-pestanas`) cuando está en pantalla; en P01, sin barra, queda abajo. «Deshacer» responde en el `handler` del botón, sin esperar `onDidDismiss`. | En la prueba en Chrome el toast tapaba las pestañas y el movimiento tardaba unos 1,6 s en volver, porque se esperaba la animación de salida. | ✅ Aplicada (iteración 2, arquitectura v1.8 §6.5) |
| DT-24 | **Las cuentas del autocompletado van a `formulas/conceptos.ts`** (T1): `contarUsos`, `sugerencias` (contiene, primero los que empiezan, usos y alfabético) y `MAXIMO_SUGERENCIAS` = 5, compuestas en la fachada `Formulas`. `CatalogoConceptos` solo selecciona y llama a la fórmula. La normalización (`normalizarTexto`) y la limpieza de espacios (`limpiarTexto`) están en `domain/shared/texto-normalizado.ts`, con `normalize('NFD')` nativo y la ñ conservada. | DoD y DR-7: contar usos y ordenar por usos con un límite producen la cifra y el orden que ve el usuario. Sin dependencias nuevas. | ✅ Aplicada (iteración 3, arquitectura v1.9 §6.3) |
| DT-25 | **Los usos y la última categoría se calculan sobre los movimientos de todos los períodos** (T2), con el método nuevo `PeriodoRepository.todos()` y su caso en la suite de contrato. La tabla de conceptos no guarda usos ni categoría. | RN-17: no se guardan datos derivados. Con `todos()` ahora, la sugerencia no se pierde al empezar un período nuevo y no hay que rehacerlo en la iteración 6 (pregunta resuelta 16). | ✅ Aplicada (iteración 3, arquitectura v1.9 §6.4) |
| DT-26 | **Dexie, esquema versión 3** (T3): tabla `conceptos` con la clave `[tipo+normalizado]` y un índice por `tipo`, sumada a `tablas`. La migración recorre los ingresos (catálogo de ingresos) y, en este orden, los gastos variables y los fijos (catálogo de gastos). En cada tabla sigue el orden de carga (`orden` y, en los gastos variables, `creadoEn`) y deja la escritura del primero; si un gasto variable y un fijo tienen el mismo concepto, **gana el gasto variable**. | DT-6: los conceptos de las iteraciones 1 y 2 aparecen como sugerencias (H3.5). Sin `conceptos` en `tablas`, la unidad de trabajo no abarcaría el catálogo. El empate entre tablas no estaba definido; se eligió el gasto variable porque los fijos todavía no tienen UI. | ✅ Aplicada (iteración 3, arquitectura v1.9 §7.2) |
| DT-27 | **`CatalogoRepository.guardar` solo agrega:** guarda los conceptos nuevos y nunca borra ni cambia la escritura de los que ya están, aunque reciba un catálogo viejo. Lo fija la suite de contrato. | RN-38 (los conceptos no se borran ni se modifican), protegido en la persistencia y no solo en el dominio. Como contrapartida, guardar el catálogo cuando el concepto ya existía es una lectura de más en Dexie, sin efecto. | ✅ Aplicada (iteración 3, arquitectura v1.9 §6.4) |
| DT-28 | **El caso de uso resuelve el concepto con el catálogo** (T4), dentro de la misma unidad de trabajo: si equivale a uno existente, se usa su escritura (`escrituraDelCatalogo`), y después de las validaciones se agrega el nuevo (`agregarAlCatalogo`, en `concepto-del-catalogo.ts`). Vale para registrar y editar, en ingresos y gastos. El autocompletado es **una sola consulta**, `SugerirConceptosQuery`, que devuelve `SugerenciasDto { sugerencias, conceptoNuevo }`, con la categoría en cada sugerencia de gasto, en lugar de un `sugerirCategoria` aparte. | RN-37: el período y el catálogo se guardan juntos o no se guarda nada; si falla la validación, el concepto no se agrega. Una consulta por tecla en lugar de dos. Alinea la arquitectura §6.4 con el diagrama §6.6, que mostraba la categoría como una llamada aparte. | ✅ Aplicada (iteración 3, arquitectura v1.9 §6.4 y §6.6) |
| DT-29 | **Autocompletado propio, `ConceptoAutocomplete`** (T5), porque Ionic no trae uno: campo `combobox` y lista `listbox`/`option`, elección en `pointerdown` con `preventDefault`, debounce de 150 ms con `setTimeout`, descarte de las respuestas viejas y la misma etiqueta "Concepto", placeholder y `maxlength` que antes. Vive en `ui/` e inyecta `PeriodoStore`. | Sin `preventDefault`, el blur del campo cierra la lista antes de que llegue el toque. Mantener la etiqueta evita romper los tests y los e2e de las iteraciones 1 y 2. | ✅ Aplicada (iteración 3, arquitectura v1.9 §6.5) |
| DT-30 | **La lista de sugerencias va en el flujo, debajo del campo**, como en el prototipo: corre hacia abajo las categorías mientras está abierta. | Diseño funcional P05 y prototipo (07). En 360 × 640 se ven las 6 opciones enteras (lo verifica un e2e). Riesgo: si la lista está abierta y se toca un chip, el blur la cierra y el chip se corre entre el `mousedown` y el `mouseup`; se revisa en la prueba manual. | ✅ Aplicada (iteración 3) |
| DT-31 | **La lista no tiene `aria-label`.** El campo es el `combobox` con `aria-expanded` y `aria-controls`, y la lista se asocia por `aria-controls`. | Con `aria-label="Concepto"`, `getByLabel('Concepto')` también encontraba la lista y rompía el modo estricto de Playwright en los e2e de las iteraciones 1 y 2. | ✅ Aplicada (iteración 3, arquitectura v1.9 §6.5) |
| DT-32 | **`SugeridorCategoria` desempata comparando `creadoEn` fuera de `formulas/`.** | Es elegir un gasto por orden de carga, no una cuenta ni una cifra que se muestra, como el orden de `ResumenMovimientos` (arquitectura v1.9 §6.3, "Selección frente a cuenta"). Si se lo interpretara como una comparación numérica, habría que moverlo a `formulas/` con su test. | ✅ Aplicada (iteración 3, arquitectura v1.9 §6.2) |
| DT-33 | **«Guardar» de P08 es un solo caso de uso, `EditarFijo`**, en lugar de `PagarFijo`: en la misma unidad de trabajo cambia el estimado y paga, corrige el pago o vuelve a pendiente. `Periodo.editarFijo` es todo o nada: edita una copia y la reemplaza al final. `OmitirFijo` y `RevertirFijo` quedan aparte. | La hoja tiene un solo botón: con dos casos de uso, si el segundo fallaba quedaba guardado el primero. | ✅ Aplicada (iteración 4, arquitectura v1.10 §6.2 y §6.4) |
| DT-34 | **La categoría propuesta en P09 sale de la misma `SugerirConceptosQuery`**, con un contexto `fijo` (`variable` por defecto), y de `SugeridorCategoria.sugerirParaFijo`, que devuelve `null` sin historial; en ese caso la sugerencia no trae `categoria` y la hoja conserva la que tenía. `TipoConcepto` no cambia. | Una sola consulta por tecla (DT-28) y el mismo catálogo de gastos (RN-35). P05 sigue igual. Preguntas resueltas 25 y 26. | ✅ Aplicada (iteración 4, arquitectura v1.10 §6.4 y §6.5) |
| DT-35 | **Dexie, esquema versión 4:** tabla `plantilla` con clave `id`, sumada a `tablas`, y categoría en los gastos fijos. La migración pone "Otros" a los fijos que no la tienen. | DT-6. Los fijos todavía no tenían UI, así que en la práctica no hay ninguno sin categoría; "Otros" es el mismo criterio que DT-16. Sin `plantilla` en `tablas`, la unidad de trabajo no la abarcaría. | ✅ Aplicada (iteración 4, arquitectura v1.10 §7.2) |
| DT-36 | **H4.1 se prueba con tests unitarios, de casos de uso y de contrato; el e2e llega con E2E-05, en la iteración 6.** | Hasta que se pueda cerrar un período no hay forma de iniciar otro desde la app, así que la copia de la plantilla no se ve en pantalla. | ✅ Aplicada (iteración 4); e2e hecho en la iteración 6 (E2E-05) |
| DT-37 | **La arquitectura se alinea con las firmas del código:** `GastoFijo.pagar(fecha, real = estimado)` y `PlantillaFijos.generarFijos(inicio, nuevoId)`. | El real por defecto (RN-10) pide que sea el último parámetro, y el fin del período no hace falta para generar los fijos. | ✅ Aplicada (iteración 4, arquitectura v1.10 §6.1 y §6.3) |
| DT-38 | **`GeneradorPeriodo` y `PlantillaFijos` reciben `nuevoId: () => string`.** | El dominio no puede importar el puerto `IdGenerator`, que es de la capa de aplicación. | ✅ Aplicada (iteración 4, arquitectura v1.10 §6.2) |
| DT-39 | **Las cifras de los fijos salen de `formulas/fijos.ts`:** los totales de P07 (`totalesFijos`), la diferencia de P08 (`diferenciaPago`) y "Se liberan $X" (`comprometidoFijo` de hoy, antes de omitir). | DR-7: ninguna cuenta fuera de `formulas/`. | ✅ Aplicada (iteración 4, arquitectura v1.10 §6.3) |
| DT-40 | **`Periodo.revertirFijo` acepta solo un fijo omitido** (RN-09). Volver a pendiente un fijo pagado pasa siempre por `EditarFijo`. | Omitir, «Incluir este mes», cargar el real y tocar el «Deshacer» del primer mensaje borraba el pago. Agregado en la Tarea 4, con sus tests, por pedido del usuario (pregunta resuelta 32). | ✅ Aplicada (iteración 4, arquitectura v1.10 §6.2) |
| DT-41 | **`PlantillaRepository.guardar` reemplaza la plantilla completa**, con un campo `orden`, a diferencia del catálogo, que solo agrega (DT-27). | Es una sola lista corta, y actualizar un elemento (pregunta resuelta 27) cambia uno que ya estaba. | ✅ Aplicada (iteración 4, arquitectura v1.10 §6.4) |
| DT-42 | **Detalles de presentación de los fijos:** un solo componente para el aviso de Hoy y de Fijos (`AvisoFijosComponent`); columnas de montos de 92 px y concepto en varias líneas; P08 ubica el error del real por `MENSAJE_REAL_MAYOR_A_CERO`, porque el estimado y el real comparten la RN-11; la nota fija de P08 se oculta con el fijo omitido, como en el prototipo. | Diseño funcional P07 y P08, y §6.2 (cada error debajo de su campo). | ✅ Aplicada (iteración 4, arquitectura v1.10 §6.5) |
| DT-43 | **El mensaje temporal usa colores propios, iguales en claro y en oscuro** (`--mp-mensaje-*`), y el chip elegido usa el color de texto de los botones primarios. Un e2e (`contraste.spec.ts`) exige un contraste de 4,5 en los dos modos. | Los tokens de marca se invierten en oscuro: el mensaje salía gris claro y «Deshacer» casi no se leía (1,59), igual que la categoría elegida (2,45). | ✅ Aplicada (iteración 4, corrección de la Tarea 6; diseño funcional v1.5 §2.2 y §2.4) |
| DT-44 | **La fecha vacía o incompleta de P12 llega al dominio como `null`**, y `Periodo.cambiarFinEstimado` la rechaza con el mismo mensaje que una pasada. La hoja no arma ningún mensaje: su `hoy` solo define el mínimo del selector. | El mensaje usa siempre el día del `Reloj` al guardar (pregunta resuelta 38). Si lo armara la hoja, usaría el día en que se abrió. | ✅ Aplicada (iteración 5, arquitectura v1.11 §6.2 y §6.5) |
| DT-45 | **`pasoFinEstimado` y `contarSemaforos` van a `formulas/`** (`fechas.ts` y `alertas.ts`). La página solo elige entre "excedido" y "excedidos". | DR-7: una regla de fechas y una cantidad que ve el usuario, igual que `contarUsos` (DT-24). | ✅ Aplicada (iteración 5, arquitectura v1.11 §6.3) |
| DT-46 | **La arquitectura se alinea con las firmas del código:** `HistorialQuery` no recibe el id y devuelve `HistorialDto` (encabezado, conteo y filas), y `CambiarFinEstimado` devuelve la fecha guardada. | La página necesita también el encabezado y el conteo, y el mensaje de P12 usa la fecha. El id llega en la iteración 6, con los períodos cerrados. | ✅ Aplicada (iteración 5, arquitectura v1.11 §6.4) |
| DT-47 | **Un solo encabezado para Hoy y para Historial, `EncabezadoPeriodoComponent`**, que avisa con un *output*; cada página abre P12. | Igual que `AvisoFijosComponent` (DT-42): el componente de `ui/` no conoce las hojas. | ✅ Aplicada (iteración 5, arquitectura v1.11 §6.5) |
| DT-48 | **Fondo al 10 % en las píldoras del semáforo (antes, 16 %) y en el aviso de atención.** | Con más fondo, el texto verde y el amarillo no llegaban en claro al contraste de 4,5 (DT-43). Cambia apenas el aspecto de Hoy. Lo exige `contraste.spec.ts`. | ✅ Aplicada (iteración 5, diseño funcional v1.6 §2.4) |
| DT-49 | **e2e con el mismo `data-testid` en dos pestañas:** después de cambiar de pestaña, se espera a que la página anterior se oculte antes de usarlo. | Complementa DT-22. Durante la transición de Ionic las dos páginas están visibles: el test de los montos de 8 cifras tomaba el botón «Fin estimado» de Hoy, que se ocultaba enseguida, y se quedaba sin tiempo. | ✅ Aplicada (iteración 5, `e2e/historial.spec.ts`) |
| DT-50 | **El período cerrado guarda su resultado, su decisión y un número de orden de cierre (`ordenCierre`).** El último cerrado es el de número mayor. | Puede haber dos cierres el mismo día (pregunta resuelta 55), y la hora del teléfono puede retroceder: con ella se podría reiniciar el período equivocado. No es una cifra que salga de los montos, así que RN-17 no aplica. | ✅ Aplicada (iteración 6, arquitectura v1.12 §6.2 y §7.1) |
| DT-51 | **Dexie versión 5:** completa con `null` los datos del cierre que falten, sin tablas ni índices nuevos. El *mapper* rechaza un período cerrado incompleto. | Ninguna versión anterior de la app podía cerrar períodos, así que la migración no inventa datos. | ✅ Aplicada (iteración 6, arquitectura v1.13 §7.2). Probada en Chrome con datos inventados de la versión 4: no se perdió ninguno |
| DT-52 | **`PeriodoRepository.cerrados()` devuelve los períodos completos, y el detalle de P11 tiene su propia consulta, `PeriodoCerradoQuery`.** `HistorialQuery` sigue sin recibir un id (cambia lo previsto en DT-46). | El resumen que preveía la arquitectura no alcanzaba para el arrastre ni para reiniciar, y los datos de P11 son distintos de los de P10. | ✅ Aplicada (iteración 6, arquitectura v1.12 §6.4) |
| DT-53 | **P13 hace todo el recorrido del cierre** (cerrar, sacar el «Deshacer», cerrar la hoja e ir a P14), y toda entrada y salida de P14 reemplaza la página en el historial del navegador (`replaceUrl`). | P13 se abre desde Hoy y desde Historial: así el recorrido está una sola vez. Con `replaceUrl`, Atrás no saca de P14 (RN-44). | ✅ Aplicada (iteración 6, arquitectura v1.12 §6.5) |
| DT-54 | **Un guard por estado de la app** (`sinPeriodos`, `conPeriodoAbierto` y `recienCerrado`). | Con tres estados ya no alcanza con preguntar si hay un período abierto. Cada pantalla de entrada se ve solo en su estado. | ✅ Aplicada (iteración 6, arquitectura v1.12 §6.5) |
| DT-55 | **Un «Deshacer» de antes del cierre no sirve después:** `MensajesService.descartar` cierra todos los que estén a la vista, y el store cuenta los cierres para ignorar uno viejo. | Pregunta resuelta 53. Sin la cuenta, después de reiniciar el período un «Deshacer» viejo podría cambiarlo. | ✅ Aplicada (iteración 6, arquitectura v1.12 §6.5) |
| DT-56 | **El contenido de P11 y de P13 lleva la clase `ion-content-scroll-host`, y P11 tiene un margen lateral de 16 px.** | Sin la clase, deslizar el contenido movía la hoja en lugar de desplazarlo. Con 20 px, la tabla no entraba en 360 px con montos de 8 cifras. Comprobado en Chromium. | ✅ Aplicada (iteración 6, diseño funcional v1.7 §2.1 y P11) |
| DT-57 | **Las píldoras y la tabla del Historial pasan a `ui/`** (`ConteoSemaforoComponent` y `TablaHistorialComponent`), y las filas salen de una sola función, `aHistorial`. | P10 y P11 muestran lo mismo de dos períodos distintos. | ✅ Aplicada (iteración 6, arquitectura v1.12 §6.5) |
| DT-58 | **Estilos compartidos en `cuenta.scss` (P03 y P13) y `casilla.scss` (P09 y P13).** | Son la misma cuenta y la misma casilla en dos hojas. | ✅ Aplicada (iteración 6, arquitectura v1.12 §6.5) |
| DT-59 | **`CalculadoraCierre` agrupa también por concepto dentro de cada categoría, aunque ninguna pantalla lo muestre.** | Lo piden RN-40 y la tabla de tests de esta iteración. P13 muestra solo las categorías, como el diseño. | ✅ Aplicada (iteración 6, arquitectura v1.12 §6.2) |
| DT-60 | **`HojasService` admite una sola hoja a la vez:** mientras hay una abierta o abriéndose, otra apertura se descarta y devuelve `false`. Una hoja no puede abrir otra. | Un doble clic abría dos hojas, una sobre otra (L1 de la prueba manual). Corregirlo ahí cubre todas las hojas sin tocar las pantallas. Hoy ninguna hoja abre otra; si hiciera falta, se saca el registro de `HojasService`. | ✅ Aplicada (iteración 6, corrección 1; arquitectura v1.13 §6.5) |

---

## 4. Iteración 0 — Herramientas, repositorio y proyecto por defecto

| | |
|---|---|
| **Rama** | `main` (el repositorio todavía no tiene commits) |
| **Objetivo** | Dejar el repositorio inicializado con el proyecto y la documentación, y el proyecto por defecto corriendo en la PC. |
| **Versión funcional** | App vacía con las cuatro pestañas (Hoy · Movimientos · Fijos · Historial), con la paleta y las fuentes del diseño, en modo claro y oscuro. |
| **Pruebas manuales** | M1 |

### Historias

**H0.1 — Herramientas instaladas**
- Verificar Node.js (ya instalado, 20.19.5) y su compatibilidad con la versión de Angular elegida; actualizarlo si hace falta. *Resultado:* se actualizó a Node 24.22.3 LTS con nvm-windows (DT-9).
- Instalar Ionic CLI (`npm i -g @ionic/cli`) y los navegadores de Playwright (`npx playwright install`).
- Git y GitHub CLI ya están instalados y autenticados.
- Las herramientas de Android (JDK, Android Studio y SDK) **no se instalan acá**: pasan a la iteración 7 (DT-8).
- Las instalaciones se proponen con el comando y se ejecutan con tu ok, o las hacés vos.
- *Criterio de aceptación:* `node --version`, `ionic --version` y `npx playwright --version` responden sin errores.

**H0.2 — Repositorio git**
- `git init` en la raíz del proyecto, con la rama principal `main`.
- Identidad solo para este repositorio: `git config user.name` y `git config user.email` con el mail personal (sin `--global`).
- `.gitignore` según la sección 8 de la arquitectura.
- Confirmar con vos si se versiona `docs/Gasto Diario.xlsx`.
- *Criterio de aceptación:* `git status` muestra el proyecto y `docs/` listos para el commit inicial, y `git config user.email` devuelve el mail personal.

**H0.3 — Proyecto por defecto**
- Angular (versión estable vigente) con `ng new`, standalone, *strict* y Vitest (DT-4).
- Ionic con pestañas: Hoy, Movimientos, Fijos e Historial, cada una con su página vacía.
- Capacitor con la plataforma Android generada (`npx cap add android`), sin compilarla en la PC. El `appId` se define en esta iteración, por ejemplo `ar.monthplanner.app`.
- Estructura de carpetas de la sección 5 de la arquitectura, con las carpetas de capa creadas.
- Tema: los tokens de color de la sección 2.2 del diseño funcional, en claro y oscuro, y las fuentes empaquetadas (DT-5).
- *Criterio de aceptación:* `ionic serve` muestra las cuatro pestañas con la paleta y las fuentes, y el modo oscuro sigue la configuración del sistema.

**H0.4 — Calidad y tests**
- ESLint con angular-eslint, Prettier y `eslint-plugin-boundaries` con las reglas de la sección 4.2 de la arquitectura.
- Vitest con un umbral de cobertura del 100 % para `src/app/domain/**`.
- Playwright con el perfil `Pixel 7` y uno de pantalla baja (360 × 640).
- Scripts de `package.json`: `lint`, `test`, `test:coverage`, `e2e`, `build`.
- *Criterio de aceptación:* una importación prohibida, por ejemplo de `domain` hacia Angular, hace fallar `npm run lint`.

**H0.5 — CI**
- Workflow de GitHub Actions: lint → tests unitarios → cobertura → e2e → build web.
- Job aparte que compila el **APK de desarrollo** (`cap sync` + `assembleDebug`) en el runner de GitHub, que ya trae el JDK y el SDK de Android. Así el build de Android se valida en cada push, aunque no se instale nada en la PC (DT-8).
- *Criterio de aceptación:* el workflow queda listo. Corre en verde después de tu primer push, incluido el APK de desarrollo como artefacto.

**H0.6 — Esqueleto en el teléfono** · *Movida a la iteración 7 (H7.6) en la v1.1 (DT-8). El ID no se reutiliza.*

### Tests (test first donde aplique)
| Test | Tipo | Qué verifica |
|---|---|---|
| `domain/shared/humo.spec.ts` | Vitest | El dominio compila y corre sin Angular. |
| `app.spec.ts` | Vitest + Testing Library | La app arranca y muestra las cuatro pestañas. |
| `e2e/humo.spec.ts` | Playwright (Pixel 7) | Se navega entre las cuatro pestañas. |
| Regla de capas | ESLint | Un archivo de prueba con una importación prohibida falla el lint (se elimina después de verificarlo). |

### Guía de prueba manual
1. **M1:** `ionic serve` → DevTools → modo dispositivo Pixel 7 → navegar por las cuatro pestañas → cambiar el sistema a modo oscuro y ver el cambio de paleta.
2. Repetir con el perfil de pantalla baja (360 × 640).

### Al terminar (lo hacés vos)
1. Commit inicial en `main`.
2. `gh repo create month-planner --private --source . --remote origin --push`.
3. Ver el CI en verde en GitHub, con el APK de desarrollo generado como artefacto.

### Checklist de la iteración 0
- [x] H0.1 Herramientas instaladas (Node, Ionic CLI, navegadores de Playwright)
- [x] H0.2 `git init`, identidad local y `.gitignore`
- [x] H0.3 Proyecto por defecto con las cuatro pestañas, la paleta y las fuentes
- [x] H0.4 Lint de capas, Vitest con umbral de cobertura y Playwright con perfil mobile
- [x] H0.5 Workflow de CI creado, con el job del APK de desarrollo
- [x] Suite completa en verde (`npm run lint`, `npm test`, `npm run e2e`)
- [x] Documentación actualizada (si cambió algo)
- [x] Revisión del usuario: ok
- [x] Prueba manual M1: ok
- [x] Commit inicial y push a `main` (usuario)
- [x] CI en verde en GitHub (incluido el APK de desarrollo)

---

## 5. Iteración 1 — Inicio del período, ingresos y "Hoy podés gastar"

| | |
|---|---|
| **Rama** | `iteracion-1-hoy-e-ingresos` |
| **Objetivo** | Construir el **dominio de cálculo completo** con el golden test y la primera versión usable: iniciar el período, cargar ingresos y ver cuánto se puede gastar hoy. |
| **Versión funcional** | Primer uso con "Iniciar período", panel Hoy con el monto del día, su desglose y la carga de ingresos. Los datos sobreviven al recargar. |
| **Pruebas manuales** | M1 |

### Historias

**H1.1 — Dominio de cálculo y golden test**
- *Reglas:* RN-12, RN-13, RN-17 a RN-22, RN-24, RN-42 (fin por defecto).
- *Alcance:*
  - value objects `FechaLocal` y `Monto`, y `ReglaNegocioError`;
  - módulos de `formulas/`: `comunes`, `fijos`, `dia`, `alertas` y `fechas`;
  - `EstadoFijo` (unión discriminada) y `GastoFijo`, solo en el dominio, porque el golden test incluye fijos;
  - `Periodo` (base), `Ingreso`, `GastoVariable` (sin UI todavía) y `CalculadoraPresupuesto` (`calcularDia` y `calcularRango`).
- *Criterios de aceptación:*
  - El ejemplo de la sección 7 del documento funcional da exactamente los valores de los días 01/11, 02/11 y 03/11.
  - Corregir el gasto del 02/11 recalcula los días siguientes (RN-17).
  - El fin estimado por defecto cumple 01/11 → 30/11, 15/11 → 14/12 y 31/01 → 27/02.
  - Cobertura del dominio al 100 %.

**H1.2 — Iniciar el período (P01)**
- *Reglas:* RN-01, RN-02, RN-42, RN-43, RN-45.
- *Alcance:* `GeneradorPeriodo` (con plantilla vacía), `IniciarPeriodo`, `EstadoAppQuery` (`sin-periodos` o `abierto`) y la pantalla P01, sin pestañas.
- *Criterios de aceptación:*
  - En la primera apertura solo se ve P01, sin barra de pestañas ni otra forma de navegar.
  - El texto informa el fin estimado propuesto.
  - "Iniciar período" crea el período con inicio hoy y lleva a Hoy, con el mensaje "Período del dd/mm al dd/mm iniciado.".
  - Al recargar, la app abre directo en Hoy.
  - No se puede iniciar un segundo período abierto (RN-02).

**H1.3 — Cargar un ingreso (P04, alta)**
- *Reglas:* RN-03, RN-04, RN-14, RN-29, RN-39 (largo del concepto).
- *Alcance:*
  - `RegistrarIngreso` y la hoja P04 con monto, concepto (texto libre, sin autocompletado hasta la iteración 3) y fecha;
  - componente `MontoInput` en formato es-AR, que acepta `2.800.000`, `2800000` y `12500,50` y **formatea mientras se escribe** (O2).
- *Criterios de aceptación:*
  - Guardar muestra "Ingreso de $X guardado" y actualiza Hoy al instante.
  - Se validan los mensajes de la sección 6.2 del diseño funcional: monto vacío o ≤ 0, ingreso sin concepto y fecha fuera de rango.
  - La fecha por defecto es hoy, y solo se aceptan fechas entre el inicio del período y hoy.

**H1.4 — Panel Hoy y desglose (P02 parcial, P03)**
- *Reglas:* RN-18 a RN-21, RN-24, RN-41 (aviso de ingresos), RN-45.
- *Alcance:*
  - `PanelHoyQuery`, `PeriodoStore`, `MontoPipe`, `SemaforoPill` y la hoja P03;
  - en P02: encabezado (nombre, "Día N" y fin estimado, todavía sin editar), "+ Ingreso", aviso "Cargá tus ingresos del mes", tarjeta principal con semáforo y barra, disponible del período y días restantes.
- *Criterios de aceptación:*
  - Sin ingresos se ve el aviso, y al tocarlo se abre P04.
  - Al cargar el primer ingreso, el aviso desaparece y "Hoy podés gastar" vale ingresos ÷ días restantes.
  - Los montos se muestran sin decimales, con separador de miles y nunca como "-$ 0".
  - P03 muestra la cuenta paso a paso con los valores reales.
  - Sin ingresos, la tarjeta principal **no se muestra**; aparece con el primer ingreso (O3).

**H1.5 — Persistencia local y reloj**
- *Alcance:*
  - puertos (`PeriodoRepository`, `Reloj`, `IdGenerator`, `UnitOfWork`), repositorios en memoria y con Dexie, y suite de contrato para los dos (DT-2);
  - `RelojSistema` y la fecha simulada `?hoy=AAAA-MM-DD`, que existe solo en los builds de test y de desarrollo (DT-7, ADR-13).
- *Criterios de aceptación:*
  - Los datos sobreviven al recargar y al cerrar el navegador.
  - La suite de contrato pasa con InMemory y con Dexie (`fake-indexeddb`).
  - En desarrollo, `?hoy=` cambia la fecha de hoy. El build de producción no incluye el `RelojFijo`.

### Tests que se escriben primero
| Archivo | Casos principales |
|---|---|
| `formulas/comunes.spec.ts` | `suma` vacía, con un valor y con varios |
| `formulas/fijos.spec.ts` | RN-12 (pendiente, pagado antes y después del pago, omitido, alta posterior) y RN-13 (suma) |
| `formulas/dia.spec.ts` | RN-18 (en el fin estimado y después de él), RN-19 y RN-20 con tablas de casos |
| `formulas/alertas.spec.ts` | RN-21 (bordes 0 %, 20 %, negativos, presupuesto ≤ 0) y RN-22 (las dos causas, y sin causa si el disponible es ≥ 0) |
| `formulas/fechas.spec.ts` | RN-42 (01/11, 15/11, 31/01) |
| `fecha-local.spec.ts`, `monto.spec.ts` | Aritmética de días, comparación, formato ISO; centavos, `NaN` rechazado |
| `gasto-fijo.spec.ts` | RN-09 a RN-11: transiciones, valores por defecto del pago, validaciones; revertir deja el estado sin real ni fecha |
| `periodo.spec.ts` | RN-03, RN-04 (fechas), RN-05 (cerrado rechaza cambios), RN-45 (nombre) |
| `calculadora-presupuesto.spec.ts` | **Golden §7** y RN-17 (recálculo tras editar) |
| `generador-periodo.spec.ts`, `iniciar-periodo.spec.ts`, `estado-app.query.spec.ts` | RN-01, RN-02, RN-42, RN-43 |
| `registrar-ingreso.spec.ts`, `panel-hoy.query.spec.ts` | RN-14, RN-29, RN-41 (aviso de ingresos) |
| `contracts/periodo-repository.contract.ts` | Guardar y recuperar el agregado completo; un solo período abierto |
| `reloj.provider.spec.ts` | Con `?hoy=` en desarrollo se usa `RelojFijo`; sin el parámetro, `RelojSistema` |
| `monto-input.spec.ts`, `monto.pipe.spec.ts` | Parseo es-AR, formato mientras se escribe (O2), RN-24 (sin "-$ 0") |
| `e2e/primer-uso.spec.ts` | **E2E-07** y **E2E-01 (parcial)**: iniciar → aviso de ingresos → cargar el sueldo → el aviso desaparece y se ve "Hoy podés gastar" |

### Fuera de alcance
Gastos variables en la UI, fijos en la UI, autocompletado, aviso de fijos (llega en la iteración 4, junto con la forma de cargarlos), edición del fin estimado y cierre.

### Guía de prueba manual
1. **M1 (PC):**
   1. Borrar los datos del sitio y abrir la app: solo se ve P01, sin pestañas.
   2. Tocar "Iniciar período": se ven el mensaje, el encabezado con el nombre del período y el aviso de ingresos, **sin** la tarjeta principal (O3).
   3. Cargar un sueldo escribiendo `2800000`: el campo muestra `2.800.000` mientras se escribe (O2).
   4. Ver que el aviso desaparece, que aparece la tarjeta principal y que "Hoy podés gastar" vale sueldo ÷ días restantes. Abrir "Ver cómo se calcula" y revisar la cuenta.
   5. Probar las validaciones de monto, concepto y fecha.
   6. Recargar la página: los datos siguen ahí.
2. **Pantalla angosta:** con el perfil de 360 × 640, revisar cómo se ve el título largo del período (O4).
3. **Fecha simulada:** abrir con `?hoy=` un día posterior y ver que bajan los días restantes y cambia el presupuesto.

### Resultado de la ejecución (22/11/2026)
- **Tests:** 346 unitarios y de componentes (36 archivos) y 6 escenarios e2e en los dos perfiles (12 ejecuciones). Cobertura: dominio 100 %, aplicación 100 %, infraestructura 100 % de líneas, presentación 94 %.
- **Decisiones:** preguntas resueltas 9 a 12 y DT-10 a DT-14.
- **Fuera de lo previsto:** `MontoPipe` se adelantó de H1.4 a H1.3 (el mensaje "Ingreso de $X guardado" lo necesita); `RelojSistema`, `RelojFijo`, `UuidGenerator` y el repositorio en memoria se hicieron en H1.2 porque la app los necesita para funcionar. "Gastaste $X" y "+ Gasto" quedan para la iteración 2, como dice H2.2.
- **Errores que encontraron los e2e:** Ionic pisaba los *signal inputs* de las hojas y reserva la propiedad `modal` (DT-12).

### Checklist de la iteración 1
- [x] Rama `iteracion-1-hoy-e-ingresos` creada desde `main`
- [x] Tests de cada historia escritos y vistos en rojo
- [x] H1.1 Dominio de cálculo y golden test en verde
- [x] H1.2 Iniciar el período (P01)
- [x] H1.3 Cargar un ingreso (P04, con O2)
- [x] H1.4 Panel Hoy y desglose (P02 parcial, P03, con la decisión de O3)
- [x] H1.5 Persistencia con Dexie y suite de contrato
- [x] Suite completa en verde, cobertura del dominio al 100 % y lint sin violaciones
- [x] Trazabilidad RN → test y documentación actualizadas
- [x] Revisión del usuario: ok
- [x] Prueba manual M1: ok (23/11/2026)
- [x] Commit, push y PR (usuario) con el CI en verde (PR #1)
- [x] Merge a `main` (usuario) (commit `c44f917`)

---

## 6. Iteración 2 — Gastos variables y movimientos

| | |
|---|---|
| **Rama** | `iteracion-2-gastos-y-movimientos` |
| **Objetivo** | Completar el uso diario: cargar gastos, verlos en Hoy y consultar, corregir y eliminar movimientos. |
| **Versión funcional** | Con ingresos y gastos, el panel Hoy refleja el ritmo de gasto; Movimientos permite editar y eliminar con "Deshacer". |
| **Pruebas manuales** | M1 |

### Historias

**H2.1 — Cargar un gasto (P05, alta)**
- *Reglas:* RN-03, RN-04, RN-15, RN-29, RN-32, RN-33.
- *Alcance:* `Categoria` (lista cerrada de 8), `RegistrarGasto`, `CategoriaChips` y la hoja P05 con monto (foco automático), concepto opcional (texto libre), categoría ("Otros" por defecto) y fecha.
- *Criterios de aceptación:*
  - "+ Gasto" abre P05.
  - Guardar muestra "Gasto de $X guardado" y el panel se recalcula al instante.
  - No hay forma de crear categorías.
  - Si el gasto no tiene concepto, en las listas se muestra la categoría.

**H2.2 — Gastos de hoy y últimos días en Hoy (P02)**
- *Reglas:* RN-19 a RN-21.
- *Alcance:*
  - en la tarjeta: "Gastaste $X" o "Te pasaste $X", y "Presupuesto de hoy";
  - la lista de gastos de hoy, con su estado vacío;
  - hasta 7 cuadrados de "Últimos días" con el color del semáforo y el de hoy con borde.
- *Criterios de aceptación:*
  - Si el gasto supera el presupuesto del día, el monto se pone en rojo y el presupuesto de mañana baja (verificable con la fecha simulada).
  - Tocar un gasto de hoy abre P05 en modo edición.

**H2.3 — Alerta de disponible negativo (P02)**
- *Reglas:* RN-22 (visión v1.8; causa "ritmo de gasto"; la causa por fijos se ve en la iteración 4) y RN-41 (la alerta reemplaza al aviso de ingresos).
- *Criterio de aceptación:* con ingresos cargados, apenas el disponible del período queda por debajo de 0 (con el gasto de hoy incluido), se muestra "Disponible negativo. Superaste el ritmo de gasto del período." y el monto negativo, en ese mismo momento.

**H2.4 — Movimientos, edición y eliminación (P06, P04 y P05 en edición)**
- *Reglas:* RN-17, RN-29 a RN-31.
- *Alcance:*
  - `EditarGasto`, `EliminarGasto` y la edición y eliminación de ingresos;
  - P06 con el selector Gastos / Ingresos, los gastos agrupados por día con su total, el total del período y los estados vacíos;
  - en las hojas: "Guardar cambios" y "Eliminar", con un **diálogo nativo de confirmación** ("¿Eliminar este movimiento?", con **Cancelar** y **Eliminar**) y "Deshacer" en el mensaje.
- *Criterios de aceptación:*
  - Editar un gasto de un día anterior recalcula el panel y los días siguientes.
  - "Gasto eliminado [Deshacer]" restaura el gasto.
  - Los mensajes coinciden con el catálogo del diseño funcional.

**H2.5 — Listas largas (O1)**
- *Criterio de aceptación:* en una pantalla de 360 × 640 con más gastos de los que entran, la lista de Movimientos se desplaza y ningún elemento queda comprimido ni cortado.

### Tests que se escriben primero
| Archivo | Casos principales |
|---|---|
| `categoria.spec.ts` | RN-32, RN-33: lista cerrada; categoría obligatoria en gastos y prohibida en ingresos |
| ~~`movimientos.spec.ts`~~ → `gasto-variable.spec.ts`, `periodo.spec.ts`, `registrar-gasto.spec.ts` (DT-20) | RN-15 (fecha por defecto hoy, monto > 0), RN-29 (concepto opcional en gastos) |
| `periodo.spec.ts` (amplía) | Editar y eliminar movimientos; restaurar lo eliminado; período cerrado rechaza los cambios |
| `registrar-gasto.spec.ts`, `editar-gasto.spec.ts`, `eliminar-gasto.spec.ts` | Orquestación con repositorios en memoria; RN-17 |
| `panel-hoy.query.spec.ts` (amplía) | Gastos de hoy, últimos 7 días, alerta RN-22 por ritmo de gasto |
| `periodo.store.spec.ts` | Deshacer eliminación (RN-31) |
| `confirmar-eliminacion.spec.ts` | El diálogo aparece antes de eliminar; "Cancelar" no elimina |
| `gasto-form.spec.ts`, `categoria-chips.spec.ts` | Valores por defecto, validaciones visibles, "Otros" por defecto |
| `e2e/eliminar-deshacer.spec.ts` | **E2E-06** |
| `e2e/listas-largas.spec.ts` | **E2E-10** (Movimientos, pantalla de 360 × 640) |

### Fuera de alcance
Autocompletado de conceptos y categoría sugerida (iteración 3), fijos (iteración 4) y la nota de arrastre en Ingresos (iteración 6).

### Guía de prueba manual
1. **M1:**
   1. Cargar tres gastos con y sin concepto y en categorías distintas.
   2. Ver la lista de hoy, la barra y "Gastaste".
   3. Superar el presupuesto y ver "Te pasaste" en rojo.
   4. Con la fecha simulada, pasar al día siguiente: el presupuesto bajó y el cuadrado de ayer está rojo.
   5. Gastar más que el disponible y ver la alerta de disponible negativo en ese mismo momento (RN-22, visión v1.8).
2. **Movimientos:**
   1. Editar un gasto de ayer y ver que se recalcula hoy.
   2. Eliminar un gasto, tocar "Deshacer" y ver que vuelve.
   3. Hacer lo mismo con un ingreso.
3. **Listas largas:** cargar unos 20 gastos y ver que la lista se desplaza bien en el perfil de 360 × 640.
4. **Carga rápida:** cargar un gasto en menos de 5 segundos. En el teléfono se vuelve a medir en la iteración 7.

### Resultado de la ejecución (23/11/2026)
- **Tests:** 510 unitarios y de componentes (51 archivos) y 14 escenarios e2e en los dos perfiles (28 ejecuciones). Cobertura: dominio 100 % de líneas y ramas, aplicación 100 %, infraestructura 100 % de líneas, presentación 96,7 % de líneas.
- **Rojo → verde por historia (suite completa):** H2.1: 46 nuevos en rojo, 346 anteriores en verde → 400 en verde. H2.2: 17 en rojo → 418. H2.3: 6 en rojo → 429. H2.4: 69 en rojo → 507. Observaciones de la prueba en Chrome (DT-23): 2 en rojo → 510. Para ver el rojo con los tests anteriores pasando se usaron esqueletos que compilan sin implementar nada (el compilador de Angular frena toda la suite si falta un tipo).
- **Decisiones:** RN-22 cambia en la visión v1.8 (D16, pregunta resuelta 13); Hoy sin ingresos (pregunta resuelta 14); DT-15 a DT-23; el aviso del bundle sube a 1 MB (DT-9).
- **Fuera de lo previsto:**
  - "Tocar un gasto de hoy abre P05 en modo edición" (criterio de H2.2) se hizo en H2.4, junto con la edición.
  - Los e2e de E2E-06 se escribieron después de implementar H2.4. E2E-10 (O1) pasó sin cambios en el código: `ion-content` ya desplaza la lista; queda como test de regresión.
  - El enlace "Historial ›" de "Últimos días" sigue para la iteración 5 (H5.3).
  - El bundle inicial pesa 803,54 kB y superaba el aviso de 800 kB (DT-9). Por decisión del usuario, el aviso sube a 1 MB y el error queda en 1,5 MB.
  - La prueba en Chrome del asistente encontró dos problemas de UX, ya corregidos (DT-23): «Deshacer» tardaba unos 1,6 s y el mensaje tapaba la barra de pestañas. Cada uno tiene su test unitario y su e2e.
- **Errores que encontraron los e2e:** Ionic deja las otras pestañas en el DOM, ocultas, y los localizadores encontraban el mismo gasto dos veces (DT-22).

### Checklist de la iteración 2
- [x] Rama `iteracion-2-gastos-y-movimientos` creada desde `main`
- [x] Tests de cada historia escritos y vistos en rojo
- [x] H2.1 Cargar un gasto (P05)
- [x] H2.2 Gastos de hoy y últimos días
- [x] H2.3 Alerta de disponible negativo
- [x] H2.4 Movimientos, edición y eliminación con "Deshacer"
- [x] H2.5 Listas largas (O1) en Movimientos
- [x] Suite completa en verde, cobertura del dominio al 100 % y lint sin violaciones
- [x] Trazabilidad RN → test y documentación actualizadas
- [x] Revisión del usuario: ok
- [x] Prueba manual M1: ok (28/11/2026)
- [x] Commit, push y PR (usuario) con el CI en verde (PR #2)
- [x] Merge a `main` (usuario) (commit `b75a692`)

---

## 7. Iteración 3 — Conceptos con autocompletado y categoría sugerida

| | |
|---|---|
| **Rama** | `iteracion-3-conceptos` |
| **Objetivo** | Que cargar un gasto sea de verdad rápido: el concepto se autocompleta y la categoría se propone sola. |
| **Versión funcional** | Ingresos y gastos con autocompletado, alta automática de conceptos nuevos y categoría sugerida. |
| **Pruebas manuales** | M1 |

### Historias

**H3.1 — Concepto normalizado**
- *Reglas:* RN-34, RN-39.
- *Alcance:* value object `Concepto`.
- *Criterio de aceptación:* "Uber", " uber " y "ÚBER" son el mismo concepto; "Ubr" es otro.

**H3.2 — Catálogos de conceptos**
- *Reglas:* RN-35 a RN-38.
- *Alcance:* `CatalogoConceptos` (uno para ingresos y otro para gastos), `CatalogoRepository` (InMemory y Dexie, con su suite de contrato) y `SugerirConceptosQuery` con la cantidad de usos.
- *Criterios de aceptación:*
  - Se muestran como máximo 5 sugerencias, primero las que empiezan con el texto y después por usos y orden alfabético.
  - Cada campo sugiere solo de su catálogo.
  - Un concepto se sigue sugiriendo aunque ya no tenga usos.

**H3.3 — Autocompletado en ingresos y gastos (P04, P05)**
- *Reglas:* RN-35 a RN-37.
- *Alcance:* `ConceptoAutocomplete`, con *debounce*, cantidad de usos y la opción "Usar «texto» · concepto nuevo".
- *Criterios de aceptación:*
  - El concepto nuevo se agrega al catálogo **solo al guardar**; si se cancela, no queda.
  - Si el texto coincide con uno existente, se usa ese concepto con su escritura original.

**H3.4 — Categoría sugerida**
- *Reglas:* RN-16.
- *Alcance:* `SugeridorCategoria`.
- *Criterios de aceptación:*
  - Al elegir "Uber", la categoría pasa a la última que se usó con él.
  - Con un concepto nuevo o sin concepto, queda "Otros".
  - El usuario puede cambiar la categoría.

**H3.5 — Migración de los datos de prueba**
- *Alcance:* migración de Dexie que carga en los catálogos los conceptos de los movimientos que ya existen (DT-6).
- *Criterio de aceptación:* después de actualizar, los conceptos que se cargaron en las iteraciones 1 y 2 aparecen como sugerencias.

### Tests que se escriben primero
| Archivo | Casos principales |
|---|---|
| `concepto.spec.ts` | RN-34 (tildes, mayúsculas, espacios), RN-39 (largo 1 a 40) |
| `texto-normalizado.spec.ts` *(agregado)* | RN-34: limpieza, minúsculas, tildes y diéresis; la ñ se conserva |
| `formulas/conceptos.spec.ts` *(agregado, DT-24)* | RN-35, RN-36: contiene, orden, máximo 5, conteo de usos, 0 usos |
| `catalogo-conceptos.spec.ts` | RN-35 a RN-38: contiene, orden, máximo 5, alta sin duplicados, catálogos separados |
| `sugeridor-categoria.spec.ts` | RN-16: el último uso gana, desempate por `creadoEn`, concepto nuevo → Otros |
| `sugerir-conceptos.query.spec.ts` *(agregado)* | Usos en todos los períodos (los fijos cuentan), categoría sugerida, concepto nuevo, sin texto |
| `registrar-gasto.spec.ts`, `registrar-ingreso.spec.ts` (amplían) | Alta implícita al guardar (RN-37) |
| `editar-gasto.spec.ts`, `editar-ingreso.spec.ts` (amplían) *(agregado)* | Alta implícita también al editar (pregunta resuelta 18) |
| `contracts/catalogo-repository.contract.ts` | Clave `(tipo, normalizado)`, sin duplicados equivalentes; guardar solo agrega (DT-27) |
| `contracts/periodo-repository.contract.ts` (amplía) *(agregado)* | `todos()` (DT-25) |
| ~~`concepto-autocomplete.spec.ts`~~ → `concepto-autocomplete.component.spec.ts` | Sugerencias, "Usar «x»", cancelar no agrega |
| `gasto-form.component.spec.ts`, `ingreso-form.component.spec.ts`, `periodo.store.spec.ts` (amplían) *(agregado)* | Uso del autocompletado, categoría sugerida (pregunta resuelta 19), cancelar no agrega |
| ~~`migraciones-dexie.spec.ts`~~ → `dexie-db.spec.ts` (amplía; las migraciones se prueban al lado de `dexie-db.ts`, como en DT-20) | Los conceptos existentes pasan al catálogo |
| `e2e/concepto-existente.spec.ts` | **E2E-02** |
| `e2e/concepto-nuevo.spec.ts` | **E2E-03** |

### Fuera de alcance
Autocompletado en los fijos (iteración 4) y unificación de conceptos (fuera del MVP).

### Guía de prueba manual
1. **M1:**
   1. Cargar un gasto "Uber" en Transporte.
   2. En un gasto nuevo, escribir "ub" y ver la sugerencia "Uber" con su cantidad de usos. Al elegirla, la categoría pasa a Transporte.
   3. Escribir "Pizza", elegir "Usar «Pizza»", cancelar la hoja y ver que "Pizza" no se sugiere.
   4. Repetir y guardar: ahora sí se sugiere.
   5. Escribir " UBER " y ver que se usa "Uber" sin duplicarlo.
   6. En un ingreso, ver que solo se sugieren conceptos de ingresos.
   7. **Migración (H3.5):** sin borrar los datos del sitio, los conceptos que se cargaron en las iteraciones 1 y 2 aparecen como sugerencias.
2. **Pantalla baja:** con el perfil de 360 × 640, la lista de sugerencias se ve completa. Con el teclado del teléfono se revisa en la iteración 7.
3. **Puntos a mirar (DT-30):**
   1. Con la lista abierta, las categorías bajan; al cerrarla, vuelven a su lugar sin saltos raros.
   2. Con la lista abierta, tocar un chip de categoría: tiene que quedar elegido ese chip y no otro (el blur cierra la lista y corre los chips).
   3. En 360 × 640, con la lista abierta, se ven las opciones enteras y se puede llegar al resto de la hoja (categorías, fecha y botón de guardar).

### Resultado de la ejecución (29/11/2026)
- **Modo de trabajo:** la iteración se ejecutó en modo orquestado, con una sesión por tarea: plan, rama e infraestructura, tests en rojo, código en verde, corrida final y documentación, y prueba manual. Por eso los tests se escribieron todos juntos, para las cinco historias, y el rojo y el verde se vieron una vez para toda la iteración, no por historia.
- **Tests:** 692 unitarios y de componentes (59 archivos) y 21 escenarios e2e en los dos perfiles (42 ejecuciones). Cobertura: dominio 100 % (23 archivos: 308/308 líneas, 121/121 ramas, 133/133 funciones, 343/343 sentencias), aplicación 100 %, infraestructura 100 % de líneas (91,2 % de ramas), presentación 97,1 % de líneas. Global: 98,1 % de líneas y 94,1 % de ramas.
- **Rojo → verde (suite completa):** con los esqueletos que compilan, 692 tests: 142 en rojo y 550 en verde, y 14 e2e en rojo (los 7 nuevos en los dos perfiles) con los 28 anteriores en verde. El único test anterior que cambió de expectativa es `dexie-db.spec.ts` › versión 2 (`verno` 2 → 3). Con el dominio, la aplicación y la infraestructura implementados: 664 en verde y 28 en rojo, todos de presentación. Después: 692/692 y 40 e2e en verde, con E2E-03 en rojo en los dos perfiles por una expectativa equivocada (pregunta resuelta 23). Corregida esa línea: 42/42.
- **Corrida final** (los pasos del CI, en orden): lint con capas sin violaciones, formato OK, 692/692, 42/42 e2e (2,4 min), build OK y `verificar:build` sin reloj simulado (29 archivos .js). El bundle inicial pesa 807,95 kB (191,74 kB transferidos), por debajo del aviso de 1 MB. Ninguna fórmula fuera de `formulas/` (revisado a mano: DT-24, DT-32) y ningún `eslint-disable` de los esqueletos.
- **Decisiones:** preguntas resueltas 15 a 23 y DT-24 a DT-32. La visión v1.9 y el diseño funcional v1.4 aclaran las reglas, sin cambios de comportamiento.
- **Fuera de lo previsto:**
  - `PeriodoRepository.todos()` (DT-25), un caso de uso compartido `concepto-del-catalogo.ts`, el builder `catalogo.builder.ts` y `texto-normalizado.spec.ts`, que no estaban en la lista de archivos.
  - La edición también agrega al catálogo (pregunta resuelta 18), así que se ampliaron `editar-gasto.spec.ts` y `editar-ingreso.spec.ts`.
  - Los e2e suman cinco casos al lado de E2E-02 y E2E-03: " UBER " sin duplicar, solo ingresos en P04, la pantalla baja con la lista completa, cancelar no agrega y guardar sin tocar «Usar».
  - El spec de migraciones es `dexie-db.spec.ts` y el del autocompletado, `concepto-autocomplete.component.spec.ts` (se corrigen en la tabla de tests).
  - `catalogo.registro.ts` y `concepto-del-catalogo.ts` no tienen spec propio: quedan cubiertos por las suites de contrato y por los specs de los comandos (pendiente nuevo).
- **Errores que encontraron los tests:**
  - Con `aria-label="Concepto"` en la lista, los e2e de las iteraciones 1 y 2 encontraban dos elementos con `getByLabel('Concepto')` (DT-31).
  - E2E-03 esperaba que "piz" no ofreciera «Usar», cuando la visión dice lo contrario: el test estaba mal y se corrigió (pregunta resuelta 23).
  - La migración no definía qué escritura gana si un gasto variable y un fijo tienen el mismo concepto (DT-26).
- **Prueba manual M1 (29/11/2026):** la hizo el asistente en Chrome, en un iframe del mismo origen de 412 × 915 (tipo Pixel 7) y de 360 × 640, con el mouse. Pasaron los 11 pasos de la guía, sin errores ni advertencias en la consola. No hubo errores que corregir. Observaciones, aceptadas por el usuario:
  - Esc con la lista abierta cierra toda la hoja, no solo la lista. Es coherente con el diseño («Esc cierra hojas») y solo afecta al escritorio.
  - Si se escribe un concepto existente y se guarda sin elegir la sugerencia, la categoría queda en Otros: la categoría se precompleta solo al elegir una sugerencia o «Usar», como dice la RN-16 v1.9.
  - Quedan sin probar el toque real sobre los chips y la pantalla baja con 5 sugerencias (sección 12).

### Checklist de la iteración 3
- [x] Rama `iteracion-3-conceptos` creada desde `main`
- [x] Tests de cada historia escritos y vistos en rojo
- [x] H3.1 Concepto normalizado
- [x] H3.2 Catálogos de conceptos
- [x] H3.3 Autocompletado en ingresos y gastos
- [x] H3.4 Categoría sugerida
- [x] H3.5 Migración de los datos de prueba
- [x] Suite completa en verde, cobertura del dominio al 100 % y lint sin violaciones
- [x] Trazabilidad RN → test y documentación actualizadas
- [x] Revisión del usuario: ok
- [x] Prueba manual M1: ok (29/11/2026)
- [x] Commit, push y PR (autorizado por el usuario) con el CI en verde (PR #3)
- [x] Merge a `main` (usuario) (commit `798c586`)

---

## 8. Iteración 4 — Gastos fijos

| | |
|---|---|
| **Rama** | `iteracion-4-gastos-fijos` |
| **Objetivo** | Administrar los compromisos del período con la lógica de la planilla: estimado, real, omitir y plantilla. |
| **Versión funcional** | Pestaña Fijos completa; el panel Hoy descuenta los fijos comprometidos. |
| **Pruebas manuales** | M1 |

### Historias

**H4.1 — Plantilla de fijos**
- *Reglas:* RN-07, RN-08.
- *Alcance:* `PlantillaFijos`, `ItemPlantilla`, `PlantillaRepository` (InMemory y Dexie, con contrato) y `GeneradorPeriodo`, que copia la plantilla al iniciar un período.
- *Criterio de aceptación:* al iniciar un período, cada elemento de la plantilla genera un fijo pendiente con fecha de alta igual al inicio del período.
- *Prueba:* se verifica con tests unitarios, de casos de uso y de contrato. El e2e es E2E-05, en la iteración 6 (DT-36). A mano también se prueba en la iteración 6, cuando ya se puede iniciar un período nuevo.

**H4.2 — Listado de fijos (P07)**
- *Reglas:* RN-12, RN-13, RN-41 (aviso de fijos).
- *Alcance:*
  - tabla Concepto · Estimado · Real ("—" si no hay real, y estimado tachado con "Omitido");
  - fila de total (`FormulasFijos.totalesFijos`) y la nota "Hoy se descuentan $X del disponible";
  - el aviso "Cargá tus gastos fijos del mes" en Fijos y en Hoy.
- *Criterios de aceptación:*
  - El total suma los estimados de los fijos no omitidos y los reales cargados.
  - El aviso desaparece con el primer fijo, aunque esté omitido.
  - En Hoy, el aviso lleva a Fijos; en Fijos, abre P09.

**H4.3 — Nuevo gasto fijo (P09)**
- *Reglas:* RN-07, RN-08, RN-33.
- *Alcance:* `AgregarFijo`, con concepto autocompletado del catálogo de gastos y categoría propuesta ("Hogar" por defecto; preguntas resueltas 25 y 26), y la casilla "Agregarlo también a la plantilla" tildada por defecto.
- *Criterios de aceptación:*
  - El fijo cuenta desde hoy (fecha de alta hoy).
  - Con la casilla tildada, queda en la plantilla.
  - Se muestra "<Concepto> agregado a los fijos".

**H4.4 — Editar fijo: pagar, revertir y omitir (P08)**
- *Reglas:* RN-09 a RN-12.
- *Alcance:* `EditarFijo` (guarda el estimado y el pago juntos, DT-33), `OmitirFijo` y `RevertirFijo` ("Incluir este mes", para volver a contarlo).
- *Criterios de aceptación:*
  - Cargar el monto real equivale a pagar, con fecha de pago hoy por defecto.
  - Borrar el monto real vuelve el fijo a pendiente.
  - Omitir tiene "Deshacer".
  - Se muestran los mensajes de diferencia ("$X menos de lo estimado…", "$X más de lo estimado.").
  - Los montos se formatean mientras se escriben (O2).

**H4.5 — Los fijos en Hoy y en el desglose**
- *Reglas:* RN-13, RN-22 (causa "fijos superan ingresos").
- *Criterios de aceptación:*
  - El presupuesto descuenta los fijos comprometidos.
  - Pagar un fijo por menos de lo estimado sube el presupuesto desde la fecha de pago.
  - P03 muestra la línea de fijos.
  - Si los fijos superan los ingresos, la alerta muestra esa causa.

**H4.6 — Lista larga de fijos (O1)**
- *Criterio de aceptación:* con más fijos de los que entran en 360 × 640, la tabla se desplaza y el último fijo se ve completo.

### Tests que se escriben primero
| Archivo | Casos principales |
|---|---|
| `plantilla-fijos.spec.ts`, `item-plantilla.spec.ts` | RN-07: generación pendiente con fecha de alta = inicio; sin conceptos equivalentes repetidos (RN-34); validación del elemento (RN-11, RN-33, RN-39) |
| `formulas/fijos.spec.ts` (amplía), `formulas/index.spec.ts` (amplía) | `totalesFijos` (omitidos, reales cargados, vacío) y `diferenciaPago`; fachada |
| `gasto-fijo.spec.ts` (amplía) | RN-09 a RN-11 completos: todas las transiciones válidas e inválidas; categoría |
| `periodo.spec.ts` (amplía) | Agregar, editar (todo o nada), omitir e incluir fijos; RN-05; «Deshacer» tardío (RN-09) |
| `sugeridor-categoria.spec.ts` (amplía), `sugerir-conceptos.query.spec.ts` (amplía) | Categoría propuesta en P09: último fijo, último gasto variable o ninguna |
| `agregar-fijo.spec.ts`, `editar-fijo.spec.ts`, `omitir-fijo.spec.ts`, `revertir-fijo.spec.ts` | Orquestación, plantilla opcional, alta implícita del concepto, diferencia y monto liberado |
| `generador-periodo.spec.ts` (amplía), `iniciar-periodo.spec.ts` (amplía) | El período nuevo copia la plantilla |
| `panel-hoy.query.spec.ts` (amplía), `fijos.query.spec.ts` | RN-41 (aviso de fijos, omitido alcanza), RN-22 (causa por fijos); filas, totales y nota de P07 |
| `contracts/plantilla-repository.contract.ts`, con `in-memory-plantilla.repository.spec.ts` y `dexie-plantilla.repository.spec.ts` | Guardar y recuperar la plantilla con su orden |
| `periodo.registro.spec.ts` (amplía), `dexie-db.spec.ts` (amplía) | Categoría del fijo guardada; migración a la versión 4 (DT-35) |
| `periodo.store.spec.ts` (amplía) | Fijos en el store, recálculo de Hoy y «Deshacer» |
| `concepto-autocomplete.component.spec.ts` (amplía) | Contexto `fijo` |
| `fijos.page.spec.ts`, `fijo-form.component.spec.ts`, `nuevo-fijo.component.spec.ts` | Columnas, total, nota, mensajes de diferencia, errores debajo de su campo, categoría propuesta |
| `hoy.page.spec.ts` (amplía), `desglose-sheet.component.spec.ts` (amplía) | Aviso de fijos, causa de la alerta y línea de fijos |
| `e2e/fijos.spec.ts` | **E2E-04** y **E2E-01 completo** (con el aviso de fijos); borrar el real, omitir e incluir, causa por fijos, validaciones de P09 y pantalla angosta |
| `e2e/listas-largas.spec.ts` (amplía) | **E2E-10** (Fijos) |

### Fuera de alcance
Vencimientos y alertas de vencidos (fuera del MVP), y la resolución de fijos sin monto real al cerrar (iteración 6).

### Guía de prueba manual
1. **M1:**
   1. En Hoy, ver el aviso de fijos y tocarlo para ir a Fijos.
   2. Agregar Alquiler $140.000 y Luz $10.000 con la plantilla tildada: el total es $150.000 y el presupuesto de Hoy bajó.
   3. Pagar la luz por $8.000: aparece el mensaje "$2.000 menos…" y el presupuesto sube.
   4. Borrar el monto real: vuelve a contar el estimado.
   5. Omitir el alquiler, tocar "Deshacer" y después "Incluir este mes".
   6. Cargar fijos mayores a los ingresos y ver la alerta con la causa por fijos.
2. **Listas largas:** cargar unos 15 fijos en el perfil de 360 × 640 y ver que el último se ve completo.
3. **Pantalla angosta:** con el perfil de 360 × 640, la tabla de tres columnas se lee bien.
4. **Errores y pagos:** real en 0, estimado vacío y fecha de pago fuera del período, cada error debajo de su campo; un real mayor al estimado y uno igual; un fijo pagado no ofrece "Omitir este mes".
5. **Categoría propuesta (P09):** un concepto con historial propone su categoría aunque ya se haya elegido otra a mano; sin historial o con «Usar», queda la que estaba.
6. **Datos anteriores:** abrir la app con los datos de las iteraciones anteriores; no se pierde nada (DT-35).

### Resultado de la ejecución (28/12/2026)
- **Modo de trabajo:** modo orquestado (sección 0), con una sesión por tarea. Los tests de todas las historias se escribieron juntos en la Tarea 3 y se vieron en rojo antes del código. El plan, la rama y las decisiones son del 30/11/2026; la rama se actualizó sobre `206ed62`.
- **Tests:** 963 unitarios y de componentes (71 archivos) y 29 escenarios e2e en los dos perfiles (58 ejecuciones). Cobertura: dominio 100 % (25 archivos: 378/378 líneas, 148/148 ramas, 160/160 funciones, 416/416 sentencias), aplicación 100 %, infraestructura 100 % de líneas (91,2 % de ramas), presentación 97,9 % de líneas. Global: 98,6 % de líneas y 94,5 % de ramas.
- **Rojo → verde (suite completa):** línea base de 692 unitarios y 42 e2e. Con los tests nuevos y los esqueletos que compilan, 953 tests: 238 en rojo y 715 en verde, y 16 e2e en rojo con 42 en verde. Por historia, los rojos bajaron de 238 a 191 (H4.1), 150 (H4.2), 83 (H4.3) y 0 (H4.4 y H4.5). Después se agregaron 10 tests: 3 del «Deshacer» tardío, vistos en rojo antes de corregirlo, y 7 de P08 y Fijos sobre código que ya existía, comprobados rompiendo lo que verifican.
- **Corrida final** (los pasos del CI): lint con capas sin violaciones, formato OK, 963/963, 58/58 e2e, build OK y `verificar:build` sin reloj simulado (31 archivos .js). El bundle inicial pesa 815,26 kB (192,96 kB transferidos), por debajo del aviso de 1 MB. Ninguna fórmula nueva fuera de `formulas/` (revisado a mano: DT-39), sin tests salteados y sin `eslint-disable` nuevos.
- **Decisiones:** preguntas resueltas 24 a 33 y DT-33 a DT-43. La visión v1.10 aclara las reglas, sin cambios de comportamiento, y el diseño funcional v1.5 describe P07, P08 y P09 como quedaron.
- **Fuera de lo previsto:**
  - `EditarFijo` en lugar de `PagarFijo` (DT-33), `FijosQuery`, `AvisoFijosComponent`, `orden.ts` y `plantilla.registro.ts`, que no estaban en la lista de archivos. Los dos últimos y el aviso no tienen spec propio (sección 12).
  - `Periodo.fijoPorId` es público, para que `OmitirFijo` calcule lo liberado.
- **Errores que se encontraron:**
  - Un «Deshacer» tardío borraba un pago (DT-40).
  - E2E-10 (Fijos) suponía que la página estaba arriba después de cargar 15 fijos: el test estaba mal y se corrigió (pregunta resuelta 33).
- **Riesgo conocido:** los mensajes temporales tapan parte de la hoja que se abra enseguida (2,5 segundos; 6 con «Deshacer»). Ya pasaba antes de esta iteración.
- **Prueba manual M1 (28/12/2026):** la hizo el asistente en el Chrome del usuario, en un iframe de 412 × 839 y de 360 × 640, con el mouse. Pasaron los 48 pasos de la guía, sin errores ni advertencias de la app en la consola. La base con datos de las iteraciones anteriores pasó a la versión 4 sin pérdidas. Encontró 4 defectos de aspecto:
  - Corregidos, con el test primero (DT-43): «Deshacer» casi no se leía y, en oscuro, tampoco la categoría elegida. Los dos venían de la iteración 2. Se agregaron 12 ejecuciones e2e (8 en rojo antes del cambio) y se volvió a probar en Chrome.
  - Pendientes (sección 12): el número grande de Hoy a 360 px y el contraste de los textos de ejemplo.
  - Con el mouse, la pestaña que está debajo del puntero se ve del color de la elegida. Es un estilo de Ionic, no un error.
- **Suite después de la corrección:** 963 unitarios y 32 escenarios e2e en los dos perfiles (70 ejecuciones), lint, formato, build y `verificar:build` en verde.

### Checklist de la iteración 4
- [x] Rama `iteracion-4-gastos-fijos` creada desde `main`
- [x] Tests de cada historia escritos y vistos en rojo
- [x] H4.1 Plantilla de fijos
- [x] H4.2 Listado de fijos (P07) con aviso y total
- [x] H4.3 Nuevo gasto fijo (P09)
- [x] H4.4 Editar fijo: pagar, revertir y omitir (P08)
- [x] H4.5 Los fijos en Hoy y en el desglose
- [x] H4.6 Lista larga de fijos (O1)
- [x] Suite completa en verde, cobertura del dominio al 100 % y lint sin violaciones
- [x] Trazabilidad RN → test y documentación actualizadas
- [x] Revisión del usuario: ok
- [x] Prueba manual M1: ok (28/12/2026)
- [x] Commit, push y PR (autorizado por el usuario) con el CI en verde (PR #4)
- [x] Merge a `main` (autorizado por el usuario) (commit `331285e`)

---

## 9. Iteración 5 — Fin estimado e historial

| | |
|---|---|
| **Rama** | `iteracion-5-fin-estimado-e-historial` |
| **Objetivo** | Ajustar hasta cuándo se reparte la plata y ver cómo viene el período día por día. |
| **Versión funcional** | Fin estimado editable desde el encabezado, aviso de fin estimado vencido e historial del período abierto. |
| **Pruebas manuales** | M1 (con fecha simulada) |

### Historias

**H5.1 — Cambiar el fin estimado (P12)**
- *Reglas:* RN-17, RN-42, RN-45.
- *Alcance:* `CambiarFinEstimado` y la hoja P12, que se abre desde el enlace "Fin estimado dd/mm ✎" del encabezado.
- *Criterios de aceptación:*
  - Solo se aceptan fechas de hoy en adelante, con el mensaje "Elegí una fecha desde hoy, dd/mm, en adelante.".
  - Al guardar se recalculan el presupuesto y todo el histórico, y cambia el nombre del período.
  - Se muestra "El presupuesto ahora se reparte hasta el dd/mm.".

**H5.2 — Aviso "Pasó el fin estimado"**
- *Reglas:* RN-18, RN-42.
- *Criterios de aceptación:*
  - Si hoy es posterior al fin estimado, aparece el aviso amarillo después de los avisos de carga inicial (orden de F07, pregunta resuelta 9), y al tocarlo se abre P12.
  - Los días restantes valen 1 y todo el disponible queda para hoy.

**H5.3 — Historial del período abierto (P10)**
- *Reglas:* RN-17, RN-19, RN-21.
- *Alcance:* `HistorialQuery` (`calcularRango`), el resumen con tres píldoras (en ritmo, al límite y excedidos), la nota y la tabla Día · Presup. · Gasto · Saldo, con el punto del semáforo; el enlace "Historial ›" de Hoy.
- *Criterios de aceptación:*
  - Hay una fila por día, desde hoy hasta el inicio, incluidos los días sin gastos.
  - Corregir un gasto viejo cambia las filas siguientes.

### Tests que se escriben primero
| Archivo | Casos principales |
|---|---|
| `periodo.spec.ts` (amplía) | RN-42: cambio solo a hoy o después; RN-45: el nombre cambia con el fin estimado |
| `cambiar-fin-estimado.spec.ts` | Orquestación y recálculo del histórico |
| `calculadora-presupuesto.spec.ts` (amplía) | `calcularRango` con días sin gastos; después del fin estimado (÷1) |
| `historial.query.spec.ts` | Filas desde hoy hasta el inicio, conteo de las tres píldoras |
| `panel-hoy.query.spec.ts` (amplía) | Aviso "Pasó el fin estimado" y orden de los avisos |
| `formulas/fechas.spec.ts`, `formulas/alertas.spec.ts`, `formulas/index.spec.ts` (amplían) | `pasoFinEstimado`, `contarSemaforos` y la fachada |
| `contracts/periodo-repository.contract.ts` (amplía) | El fin estimado nuevo se guarda y conserva los movimientos |
| `periodo.store.spec.ts` (amplía) | El historial se recalcula después de cada cambio; una fecha inválida no cambia nada |
| `historial.page.spec.ts`, `fin-estimado.component.spec.ts` | Validación visible, mensaje, tabla |
| `encabezado-periodo.component.spec.ts`, `semaforo-pill.component.spec.ts` (amplía), `hoy.page.spec.ts` (amplía) | Encabezado compartido, píldora con texto propio, aviso y "Historial ›" |
| `e2e/fin-estimado.spec.ts` | **E2E-09**: cambiar el fin estimado recalcula el presupuesto y el historial, y renombra el período; errores, recarga y aviso |
| `e2e/historial.spec.ts` | Corregir un gasto viejo recalcula las filas; montos de 8 cifras a 360 px |
| `e2e/listas-largas.spec.ts`, `e2e/contraste.spec.ts` (amplían) | **E2E-10** (Historial, 60 días); contraste de lo nuevo en claro y en oscuro |

### Fuera de alcance
Períodos cerrados en el Historial y el detalle P11 (iteración 6).

### Guía de prueba manual
Se arranca sin datos (ventana de incógnito, en un puerto que no sea el 8100) y se cambia de día con `?hoy=`. Período iniciado el 01/11/2026, con el ejemplo de la visión (§7): sueldo $300.000, Alquiler $140.000, Luz $10.000 pagada a $8.000 el 03/11, y gastos de $4.000 el 01/11 y $7.000 el 02/11.

1. **M1 (con fecha simulada):**
   1. **Historial:** el 03/11, tocar "Historial ›" en Hoy. Hay tres filas, con el 03/11 sin gastos incluido; saldos de $5.036, -$1.966 y $1.000; "2 en ritmo", "0 al límite" y "1 excedido".
   2. **Errores:** en "Fin estimado 30/11 ✎", guardar el 02/11 y después la fecha vacía. Las dos veces: "Elegí una fecha desde hoy, 03/11, en adelante.".
   3. **Fecha posterior:** guardar el 10/12. Aparece el mensaje, el período pasa a llamarse "Período del 01/11 al 10/12", el presupuesto de hoy baja a $3.711 y las filas se recalculan ("2 excedidos").
   4. **Fecha de hoy:** guardar el 03/11. Se acepta: 1 día restante, $141.000 y ningún aviso. Volver al 30/11 y recargar: el cambio se conserva.
   5. **Corregir un gasto viejo:** pasar el del 02/11 a $5.000. Cambia su saldo ($34, "al límite") y también el presupuesto del 03/11 ($5.107).
   6. **Aviso:** cargar $2.000 el 05/11. El 30/11 no hay aviso; el 02/12 sí, con 1 día restante y $141.000. Al tocarlo se abre P12 con el 30/11; guardar sin cambiarla da el error, y con el 10/12 el aviso desaparece y el presupuesto de hoy es $15.667.
2. **Lista larga:** con el historial de 32 días, la última fila se ve completa.
3. **Pantalla angosta y montos grandes:** en 360 × 640, en claro y en oscuro, la tabla del historial se lee bien con montos de 8 cifras.
4. **Período sin datos:** con el fin estimado vencido, los avisos salen en orden (ingresos, fijos y fin estimado), y el Historial muestra las filas en $0, "al límite".

### Resultado de la ejecución (28/12/2026)
- **Modo de trabajo:** modo orquestado (sección 0), con una sesión por tarea. Los tests de las tres historias se escribieron juntos en la Tarea 3 y se vieron en rojo antes del código.
- **Tests:** 1031 unitarios y de componentes (76 archivos) y 53 escenarios e2e en los dos perfiles (106 ejecuciones). Cobertura: dominio 100 % (25 archivos: 387/387 líneas, 152/152 ramas, 164/164 funciones, 426/426 sentencias), aplicación 100 %, infraestructura 100 % de líneas (91,2 % de ramas), presentación 98,2 % de líneas. Global: 98,7 % de líneas y 94,5 % de ramas.
- **Rojo → verde (suite completa):** línea base de 963 unitarios y 70 e2e. Con los tests nuevos y los esqueletos que compilan, 1031 unitarios (60 en rojo) y 106 e2e (36 en rojo). Por historia, los rojos unitarios bajaron de 60 a 34 (H5.1), 26 (H5.2) y 0 (H5.3). Los 8 unitarios nuevos que ya pasaban se comprobaron rompiendo lo que verifican.
- **Corrida final** (los pasos del CI): lint con capas sin violaciones, formato OK, 1031/1031, 106/106 e2e, build OK y `verificar:build` sin reloj simulado (28 archivos .js). El bundle inicial pesa 815,29 kB (191,53 kB transferidos), por debajo del aviso de 1 MB. Ninguna fórmula nueva fuera de `formulas/` (revisado a mano: DT-45), sin tests salteados y sin `eslint-disable` nuevos.
- **Recorrido con la app real (29/12/2026):** un script siguió la guía de prueba en Chromium, con los resultados calculados antes a mano. Las 42 comprobaciones dieron lo esperado, sin errores ni advertencias en la consola. No reemplaza la prueba manual.
- **Decisiones:** preguntas resueltas 34 a 46 y DT-44 a DT-49. La visión v1.11 aclara RN-42 y el diseño funcional v1.6 describe P02, P10 y P12 como quedaron, los dos sin cambios de comportamiento.
- **Cambio de aspecto fuera de las historias:** las píldoras del semáforo de Hoy tienen el fondo apenas más claro (DT-48).
- **Error que se encontró:** el test de los montos de 8 cifras tenía una carrera y fallaba en los dos perfiles. El test estaba mal: se agregó una espera, sin cambiar lo que mide (DT-49).
- **Prueba manual M1 (29/12/2026):** la hizo el asistente en el Chrome del usuario (Claude in Chrome), en un iframe de 412 × 839 y de 360 × 640, con el mouse. Pasaron los 26 pasos de la guía detallada y el opcional (período sin datos), sin errores de la app. El usuario la aprobó sin pedir cambios.
  - Para corregir en la iteración 6 (sección 12): "Días restantes" confunde con el fin estimado vencido (pregunta resuelta 46).
  - Sin cubrir: la emulación táctil (la app se vio como escritorio, con ancho de teléfono) y la consola antes del paso 18, porque la lectura empezó ahí.

### Checklist de la iteración 5
- [x] Rama `iteracion-5-fin-estimado-e-historial` creada desde `main`
- [x] Tests de cada historia escritos y vistos en rojo
- [x] H5.1 Cambiar el fin estimado (P12)
- [x] H5.2 Aviso "Pasó el fin estimado"
- [x] H5.3 Historial del período abierto (P10)
- [x] Suite completa en verde, cobertura del dominio al 100 % y lint sin violaciones
- [x] Trazabilidad RN → test y documentación actualizadas
- [x] Revisión del usuario: ok
- [x] Prueba manual M1: ok (29/12/2026)
- [x] Commit, push y PR (autorizado por el usuario) con el CI en verde (PR #5)
- [x] Merge a `main` (autorizado por el usuario) (commit `c27e920`)

---

## 10. Iteración 6 — Cierre, nuevo período y reinicio

| | |
|---|---|
| **Rama** | `iteracion-6-cierre-y-nuevo-periodo` |
| **Objetivo** | Cerrar el ciclo del mes: cerrar con advertencia, decidir el saldo, empezar un período nuevo o reiniciar el cerrado, y consultar los períodos anteriores. |
| **Versión funcional** | **Toda la funcionalidad del MVP** sobre la persistencia web. |
| **Pruebas manuales** | M1 |

### Historias

**H6.1 — Cerrar el período (P13)**
- *Reglas:* RN-26 a RN-28, RN-40.
- *Alcance:*
  - `formulas/cierre.ts`, `CalculadoraCierre`, `ResumenCierreQuery` y `CerrarPeriodo`;
  - la hoja P13, que se abre desde Hoy y desde Historial, con: advertencia, resumen, barras por categoría, fijos sin monto real con su casilla y "Resolver en Fijos", la decisión sobre el resultado (arrastrar por defecto) y la casilla de confirmación.
- *Criterios de aceptación:*
  - No se puede cerrar sin la confirmación ni sin resolver los fijos pendientes, con los mensajes del catálogo.
  - El período se cierra con fecha de hoy y guarda el resultado y la decisión.

**H6.2 — Después del cierre (P14)**
- *Reglas:* RN-25, RN-44.
- *Alcance:* `EstadoAppQuery` (`post-cierre`), la pantalla bloqueante P14 sin pestañas, `IniciarPeriodo` con el arrastre y la plantilla, y `ReiniciarPeriodo`.
- *Criterios de aceptación:*
  - "Nuevo período" empieza hoy con los fijos de la plantilla y el arrastre si se eligió (puede ser negativo).
  - "Reiniciar período" reabre el último cerrado con todos sus movimientos, y borra la fecha de cierre, el resultado y la decisión.
  - Solo se puede reiniciar desde P14.

**H6.3 — Períodos cerrados (P10, P11)**
- *Reglas:* RN-05, RN-45.
- *Alcance:* la lista "Períodos cerrados" en el Historial y la hoja P11 de solo lectura.
- *Criterio de aceptación:* cada período cerrado muestra su nombre con la fecha de cierre, si el saldo se arrastró o se descartó, el resultado con su color y la tabla día por día hasta el cierre.

**H6.4 — Arrastre visible**
- *Reglas:* RN-25.
- *Criterio de aceptación:* P03 muestra la línea de arrastre, y Movimientos › Ingresos aclara "Además, este período arrancó con $X de arrastre del período anterior.".

### Tests que se escriben primero
| Archivo | Casos principales |
|---|---|
| `formulas/cierre.spec.ts`, `formulas/index.spec.ts` (amplía) | RN-28: resultado positivo, negativo y cero; RN-25: arrastre con «arrastrar» y con «descartar»; efecto, color, barras y orden de cierre |
| `calculadora-cierre.spec.ts` | RN-40: agrupación categoría → concepto; estimado frente a real |
| `periodo.spec.ts` (amplía) | RN-06: abierto → cerrado → abierto solo con reinicio; RN-27: pendientes al estimado; `reiniciar()` |
| `cerrar-periodo.spec.ts`, `reiniciar-periodo.spec.ts`, `iniciar-periodo.spec.ts` y `generador-periodo.spec.ts` (amplían) | Orquestación; no reiniciar con otro abierto; nuevo período con arrastre y plantilla |
| `estado-app.query.spec.ts` (amplía) | RN-44: «post-cierre» |
| `resumen-cierre.query.spec.ts`, `periodo-cerrado.query.spec.ts`, `historial.query.spec.ts`, `movimientos.query.spec.ts` y `panel-hoy.query.spec.ts` (amplían) | Datos de P13 y de P11, lista de cerrados y arrastre |
| `contracts/periodo-repository.contract.ts` (amplía) | Períodos cerrados, del último al primero; reinicio pone en `null` el cierre |
| `dexie-db.spec.ts`, `periodo.registro.spec.ts`, `dexie-periodo.repository.spec.ts` (amplían) | Migración a la versión 5 y datos del cierre |
| `cierre.component.spec.ts`, `post-cierre.page.spec.ts` | Validaciones visibles, opciones, textos y recorrido |
| `guards.spec.ts`, `app.spec.ts` (amplía) | Qué pantalla se ve en cada estado; bloqueo sin pestañas |
| `periodo-cerrado.component.spec.ts`, `conteo-semaforo.component.spec.ts`, `tabla-historial.component.spec.ts` | P11 de solo lectura y componentes compartidos con P10 |
| `periodo.store.spec.ts`, `mensajes.service.spec.ts` (amplían) | Cerrar, reiniciar y «Deshacer» que caduca al cerrar |
| `hoy.page.spec.ts`, `historial.page.spec.ts`, `movimientos.page.spec.ts`, `desglose-sheet.component.spec.ts` (amplían) | Botón "Cerrar período", lista de cerrados, arrastre y textos con el fin estimado vencido |
| `e2e/cierre.spec.ts` | **E2E-05**, **E2E-11** (bloqueo de P14) y **E2E-12** (arrastre negativo). En la corrección 1: un nombre de fijo largo y sin espacios se parte dentro del aviso de P13 |
| `e2e/reinicio.spec.ts` | **E2E-08** |
| `e2e/periodos-cerrados.spec.ts` | **E2E-13**: varios cierres el mismo día, orden y detalle |
| `e2e/listas-largas.spec.ts`, `e2e/contraste.spec.ts`, `e2e/fin-estimado.spec.ts`, `e2e/historial.spec.ts` (amplían) | **E2E-10** (P11 y P13), contraste de lo nuevo y textos con el fin estimado vencido |
| `hojas.service.spec.ts` (corrección 1) | Una sola hoja a la vez: dos aperturas seguidas, con una ya abierta, abrir otra al cerrarse, cierre durante la apertura y fallas al crearla o mostrarla; opciones y resultado de siempre |
| `e2e/doble-clic.spec.ts` (corrección 1) | **E2E-14**: un doble clic en "Cerrar período" y en "+ Gasto" abre una sola hoja, y al terminar no queda ninguna |

### Fuera de alcance
Reabrir períodos anteriores al último (fuera del MVP) y SQLite nativo (iteración 7).

### Guía de prueba manual
1. **M1, cierre:**
   1. Con un período con ingresos, gastos y un fijo sin monto real, tocar "Cerrar período".
   2. Leer la advertencia e intentar cerrar sin las casillas: aparecen los mensajes de validación.
   3. Resolver el fijo, elegir "Pasarlo al período siguiente", confirmar y cerrar.
2. **Después del cierre:**
   1. P14 bloquea la app sin pestañas. Tocar "Reiniciar período" y ver que vuelve con todos sus datos.
   2. Cerrar de nuevo y tocar "Nuevo período": arranca hoy, con los fijos de la plantilla y el arrastre en el desglose y en Ingresos.
3. **Historial:** el período cerrado aparece con su resultado y su detalle es de solo lectura.
4. **Ciclo completo con fecha simulada:** iniciar, usar varios días, cerrar con resultado negativo y arrastre, y ver que el período nuevo arranca con menos disponible.

### Resultado de la ejecución (29 y 30/12/2026)
- **Modo de trabajo:** modo orquestado (sección 0), con una sesión por tarea. El usuario aceptó al empezar las decisiones 47 a 57. Los tests de las cuatro historias se escribieron juntos en la Tarea 3 y se vieron en rojo antes del código.
- **Tests:** 1260 unitarios y de componentes (89 archivos) y 75 escenarios e2e en los dos perfiles (150 ejecuciones), con la corrección 1 incluida. Cobertura: dominio 100 % (27 archivos: 428/428 líneas, 182/182 ramas, 191/191 funciones, 479/479 sentencias), aplicación 100 % de líneas (98,9 % de ramas), infraestructura 100 % de líneas (90,5 % de ramas), presentación 99,0 % de líneas. Global: 99,1 % de líneas y 95,0 % de ramas.
- **Rojo → verde (suite completa):** línea base de 1031 unitarios y 106 e2e. Con los tests nuevos y los esqueletos que compilan, 1250 unitarios (217 en rojo) y 144 e2e (40 en rojo). Los rojos unitarios bajaron de 217 a 96 (dominio, aplicación y persistencia), 21 (store, P13, P14, P02 y P03) y 0 (P10, P11 y P06). Los 12 unitarios nuevos que ya pasaban se comprobaron rompiendo lo que verifican. La corrección 1 sumó 10 unitarios (3 en rojo) y 3 escenarios e2e (6 ejecuciones, todas en rojo).
- **Corrida final** (los pasos del CI): lint con capas sin violaciones, formato OK, 1260/1260, 150/150 e2e, build OK y `verificar:build` sin reloj simulado (30 archivos .js), con el código definitivo. El bundle inicial pesa 822,54 kB (193,10 kB transferidos), por debajo del aviso de 1 MB. Ninguna fórmula nueva fuera de `formulas/` (revisado a mano), sin tests salteados y sin `eslint-disable` nuevos.
- **Tests existentes que cambiaron:** 11 expectativas que describían lo provisorio de la iteración 5 (el botón que no estaba, el texto del aviso y los días restantes, entre otras).
- **Decisiones:** preguntas resueltas 47 a 63 y DT-50 a DT-60. La visión v1.12 aclara F09, RN-26, RN-27, RN-28 y RN-44, sin cambios de comportamiento, y el diseño funcional v1.8 describe las pantallas como quedaron.
- **Error que se encontró antes de la prueba manual:** a los textos de P14 les quedaba un espacio al principio. Lo detectó un test y se corrigió.
- **Casos conocidos:**
  - Si se atrasa la fecha del teléfono, se puede cerrar un período con una fecha anterior a su inicio.
  - No se midió el rendimiento con muchos períodos cerrados (arquitectura §7.3).
  - Al abrir esta rama, la base de datos del navegador pasa a la versión 5. **Volver a `main` con esa base:** abrirla no pierde nada. Si hay un período cerrado y todavía no se eligió cómo seguir en P14, `main` no conoce ese estado y ofrece empezar el primer período: el arrastre se pierde recién al tocar "Iniciar período" ahí. El período cerrado y sus movimientos no se pierden. **Antes de volver a `main`, hay que elegir una opción en P14.**
- **Prueba manual M1 (29 y 30/12/2026):** la hizo el asistente en el Chrome del usuario (Claude in Chrome), con ancho de teléfono (412 × 839 y 360 × 640), el mouse y datos inventados. El usuario la aprobó el 30/12/2026.
  - **Ronda 1 (29/12), guía entera:** 98 pasos, 98 ✅ y 0 ❌. Incluye la migración de la versión 4 a la 5, sin pérdida de datos, y la vuelta a `main`. La pasada libre, fuera de la guía, encontró cinco hallazgos (L1 a L5); ninguno pierde datos.
  - **Corrección 1 (29/12), con test first:**
    - *L1, un doble clic abría dos hojas, una sobre otra.* Pasaba en todas las hojas, y ya pasaba en `main` (ahí se probó solo "+ Gasto"). En el cierre ocultaba la advertencia de P13 y dejaba una hoja sobre P14. Causa: `HojasService` no registraba que ya había una hoja abriéndose. Cambio: admite una sola a la vez (DT-60). Tests: E2E-14 y 10 unitarios en `hojas.service.spec.ts`.
    - *L2, un nombre de fijo largo y sin espacios se salía del aviso de P13.* Causa: al aviso le faltaba el corte de palabras largas que ya tienen las otras pantallas. Cambio: `overflow-wrap: anywhere` en `cierre.component.scss`. Test: uno más en `e2e/cierre.spec.ts`.
    - L3, L4 y L5 necesitan la app abierta en dos pestañas y no se corrigieron (sección 12).
  - **Ronda 2 (29 y 30/12), guía completa con el código definitivo:** los 96 pasos con resultado esperado, 96 ✅ y 0 ❌. Los otros dos (6.8 y 6.9, la vuelta a `main` y de nuevo a esta rama) no tienen resultado esperado: se anotó lo que se vio, igual que en la ronda 1.
  - **Comprobación de L1 y L2 en la ronda 2:** corregidos en todas las hojas. De 8 puntos, 7 ✅ y 1 ❌: un toque mientras otra hoja termina de bajar se pierde. No contradice ningún documento y queda como observación (sección 12).
  - **Sin explicar:** una vez, la app se vio gris al menos 2 segundos al abrir un fijo, sin dejar de responder. No se repitió ni dejó errores en la consola.
  - **Sin cubrir:**
    - el dedo, el teclado y el botón Atrás de Android (iteración 7);
    - el build de producción a mano: se probó el de desarrollo, que permite simular la fecha;
    - los datos reales del usuario;
    - montos de 9 cifras;
    - 3 mensajes de la consola del paso 6.4 de la ronda 2, que no se llegaron a leer. El contador de errores dio 0 y después no apareció ninguno. En el resto de la ronda 2 no hubo errores de la app.

### Checklist de la iteración 6
- [x] Rama `iteracion-6-cierre-y-nuevo-periodo` creada desde `main`
- [x] Tests de cada historia escritos y vistos en rojo
- [x] H6.1 Cerrar el período (P13)
- [x] H6.2 Después del cierre: nuevo período y reinicio (P14)
- [x] H6.3 Períodos cerrados (P10, P11)
- [x] H6.4 Arrastre visible
- [x] Suite completa en verde, cobertura del dominio al 100 % y lint sin violaciones
- [x] Trazabilidad RN → test y documentación actualizadas
- [x] Revisión del usuario: ok (30/12/2026)
- [x] Prueba manual M1: ok (29 y 30/12/2026), hecha por el asistente en el Chrome del usuario
- [x] Commit, push y PR (autorizado por el usuario) con el CI en verde (PR #6)
- [x] Merge a `main` (autorizado por el usuario) (commit `21d0370`)

---

## 11. Iteración 7 (final) — App Android en el teléfono

| | |
|---|---|
| **Rama** | `iteracion-7-android-en-el-telefono` |
| **Objetivo** | Llevar el MVP terminado al teléfono como app nativa, con SQLite, y validarlo por primera vez en el uso real (DT-8). |
| **Versión funcional** | **MVP completo** instalado en tu teléfono Android, con los datos en SQLite. |
| **Pruebas manuales** | M1 (regresión) · **M3** · M2 (opcional) |

### Historias

Se trabaja en este orden: **H7.6** (herramientas y teléfono), H7.1 a H7.4 y por último H7.5 (validación en el teléfono).

**H7.6 — Herramientas de Android y teléfono** *(movida desde la iteración 0, H0.6)*
- Instalar el JDK que pida la versión de Capacitor, Android Studio con el SDK, la plataforma de Android y las *build tools*.
- Configurar `ANDROID_HOME`, `JAVA_HOME` y `adb` en el PATH.
- Permitir el puerto 8100 en el firewall de Windows para redes privadas, para la recarga en vivo y M2.
- En el teléfono: activar las opciones de desarrollador y la depuración USB.
- Las instalaciones se proponen con el comando (`winget` u otro) y se ejecutan con tu ok, o las hacés vos.
- *Criterios de aceptación:*
  - `java -version`, `adb version` y `npx cap doctor` responden sin errores.
  - `adb devices` muestra tu teléfono.
  - La versión actual de `main` se instala en el teléfono con `npx cap run android` y abre (todavía con Dexie).

**H7.1 — Repositorios SQLite**
- *Reglas:* RN-02 (índice único parcial), RN-17 (no se guardan datos calculados).
- *Alcance:* el esquema de la sección 7.1 de la arquitectura, la migración `001-inicial`, los *mappers* (incluida la unión discriminada de `EstadoFijo`) y los repositorios SQLite.
- *Criterio de aceptación:* la suite de contrato pasa con InMemory, Dexie y SQLite (`sql.js`).

**H7.2 — Adaptador según la plataforma**
- *Alcance:* armado de providers en `app.config.ts`: SQLite en la app nativa y Dexie en la web.
- *Criterio de aceptación:* la misma app usa SQLite en el teléfono y Dexie en `ionic serve`, sin cambios en el dominio ni en la aplicación.

**H7.3 — Comportamiento nativo**
- *Alcance:*
  - nombre, ícono, *splash*, `appId` y versión;
  - teclado numérico nativo para los montos y selector de fecha nativo;
  - el botón Atrás de Android cierra las hojas;
  - barra de estado y áreas seguras;
  - Android Auto Backup configurado (sección 8 de la arquitectura).
- *Criterio de aceptación:* los ítems de la tabla 8.1 del diseño funcional se comportan como dice la columna MVP.

**H7.4 — Build y CI de Android**
- *Alcance:*
  - creación de la clave de firma (*keystore*). La guardás vos, con sus contraseñas, en tu gestor de contraseñas, y nunca entra al repositorio (D15);
  - script de build del **APK de producción firmado**, que se arma en tu PC con la clave;
  - job de CI con `assembleDebug` y un smoke test en el emulador (el CI no tiene la clave).
- *Criterios de aceptación:*
  - El APK de producción firmado se instala en el teléfono.
  - Una versión nueva firmada con la misma clave se instala encima **sin perder los datos**.
  - El APK de desarrollo se genera en el CI y el smoke test pasa en el emulador.

**H7.5 — Validación en el dispositivo**
- *Alcance:* O4 (título largo), carga en menos de 5 segundos, teclado y autocompletado, tablas de Fijos e Historial legibles, datos que sobreviven al cerrar la app y al reiniciar el teléfono, y modo oscuro.
- *Criterio de aceptación:* la guía M3 completa sale bien en tu teléfono.

### Tests que se escriben primero
| Archivo | Casos principales |
|---|---|
| `contracts/*.contract.ts` (con el adaptador SQLite) | Todas las operaciones de los puertos con `sql.js` |
| `sqlite-periodo.repository.spec.ts`, `mappers/*.spec.ts` | Ida y vuelta de cada agregado; `pagado` sin `fecha_pago` se rechaza |
| `migrations/001-inicial.spec.ts` | Crea el esquema y los índices; índice único parcial de período abierto |
| `app.config.spec.ts` | Elige el adaptador según la plataforma |
| Smoke en emulador (CI) | La app abre, inicia un período y carga un gasto |

### Guía de prueba manual
1. **M3, instalación:** instalar el **APK de producción firmado** (habilitando la instalación de apps de origen desconocido la primera vez).
2. **Ciclo completo en el teléfono:**
   1. Iniciar el período y cargar el sueldo, dos fijos y tres gastos.
   2. Pagar un fijo.
   3. Cambiar el fin estimado.
   4. Cerrar con arrastre e iniciar un período nuevo.
3. **Persistencia:** cerrar la app desde recientes y volver a abrir. Reiniciar el teléfono y volver a abrir. Los datos siguen ahí.
4. **Nativo:** teclado numérico en los montos, selector de fecha, el botón Atrás cierra las hojas y el modo oscuro del sistema.
5. **O4 y rendimiento:** el título del período se lee bien, cargar un gasto lleva menos de 5 segundos y el teclado no tapa las sugerencias del autocompletado.
6. **Actualización:** generar una versión nueva firmada, instalarla encima y comprobar que los datos siguen ahí.
7. **Regresión M1:** la versión web sigue funcionando con Dexie.
8. **M2 (opcional):** abrir la versión web en el navegador del teléfono con `ionic serve --external`.

### Checklist de la iteración 7
- [ ] Rama `iteracion-7-android-en-el-telefono` creada desde `main`
- [ ] H7.6 Herramientas de Android instaladas y teléfono conectado
- [ ] Tests de cada historia escritos y vistos en rojo
- [ ] H7.1 Repositorios SQLite y migración inicial
- [ ] H7.2 Adaptador según la plataforma
- [ ] H7.3 Comportamiento nativo
- [ ] H7.4 APK de producción firmado y CI de Android
- [ ] H7.5 Validación en el dispositivo (O4, rendimiento, persistencia)
- [ ] Suite completa en verde, cobertura del dominio al 100 % y lint sin violaciones
- [ ] Trazabilidad RN → test y documentación actualizadas
- [ ] Revisión del usuario: ok
- [ ] Prueba manual M1 (regresión): ok
- [ ] Prueba manual M2 (opcional): ok
- [ ] Prueba manual M3: ok
- [ ] Commit, push y PR (usuario) con el CI en verde
- [ ] Merge a `main` (usuario)
- [ ] **MVP terminado**

---

## 12. Pendientes del diseño y dónde se resuelven

| Pendiente | Iteración | Cómo se resuelve |
|---|---|---|
| O1 — Listas que se comprimían | ✅ Resuelto (iteraciones 2, 4, 5 y 6) | Escenario E2E-10 en pantalla baja (360 × 640). Hecho en la iteración 2 para Movimientos y en la 4 para Fijos, en la 5 para el Historial y en la 6 para P11 y P13. |
| O2 — Formato de montos al escribir | ✅ Resuelto (iteraciones 1, 2 y 4) | `MontoInput` formatea con separador de miles mientras se escribe, en los ingresos, los gastos y los fijos. |
| O3 — Tarjeta principal sin ingresos | ✅ Resuelto (iteración 1) | Se oculta hasta que haya ingresos (diseño funcional v1.1). |
| O4 — Título largo del período | 1 (M1, pantalla angosta) y 7 (M3) | Revisión con el perfil de 360 × 640 y después en el teléfono; si hace falta, se ajusta el tamaño o el corte de línea. En la iteración 1 ocupa dos líneas en 360 px, igual que en el prototipo; aprobado en la prueba manual M1 (23/11/2026). Falta validarlo en el teléfono (M3). |
| Confirmación de eliminación | ✅ Resuelto (iteración 2) | `ion-alert` con "Cancelar" y "Eliminar", y "Deshacer" en el mensaje (DT-17). Se revisa en el teléfono en la iteración 7. |
| Qué documento manda ante contradicciones de comportamiento | ✅ Resuelto (v1.4) | Manda el documento de visión. Se corrigió el prompt de la sección 0 (pregunta resuelta 8). |
| Presupuesto de tamaño del bundle inicial (DT-9) | ✅ Resuelto (iteración 2) | El aviso sube a 1 MB y el error queda en 1,5 MB (decisión del usuario). El bundle inicial pesa 803,54 kB. |
| `npm audit`: 7 vulnerabilidades moderadas en herramientas de desarrollo (`typescript-eslint`, vía `angular-eslint`) | Cuando salga una versión corregida, a más tardar en la 7 | Vienen de la iteración 0 y no llegan a la app: `npm audit --omit=dev` no encuentra ninguna. Se actualizan `angular-eslint` y `typescript-eslint` cuando haya una versión compatible con la corrección, con la suite y el lint en verde. |
| Spec propio de `catalogo.registro.ts` (y de `concepto-del-catalogo.ts`; desde la iteración 4, también de `plantilla.registro.ts`, `orden.ts` y `aviso-fijos.component.ts`; desde la 6, de `ultimo-cerrado.ts` e `historial.dto.ts`), según la convención de un spec al lado de cada archivo (arquitectura §5) | A más tardar en la 7, junto con los *mappers* de SQLite | Hoy se cubren con las suites de contrato de los catálogos y de la plantilla, con los specs de los comandos y de las consultas y con los de Hoy y Fijos, igual que `unidad-de-trabajo-en-memoria.ts`. Se agrega el spec o se deja anotada la excepción, con el ok del usuario. |
| Más de 5 conceptos que empiezan con el texto y el equivalente exacto queda afuera de la lista (iteración 3) | Sin iteración asignada: se decide con el usuario | Con pocos usos, el concepto equivalente puede no entrar entre las 5 sugerencias, y tampoco aparece «Usar «texto»» porque el texto no es nuevo. Guardar igual usa la escritura del catálogo (RN-37), así que no se duplica. Ninguna regla dice si el equivalente exacto tiene que estar siempre en la lista. |
| Toque real sobre los chips de categoría con la lista de sugerencias abierta (DT-30, iteración 3) | 7 (M3) | La prueba manual M1 de la iteración 3 se hizo con el mouse (mousedown y mouseup inmediatos) y en 8 de 8 toques quedó elegido el chip correcto, también en 360 × 640, donde la lista corre los chips. Falta la secuencia táctil del teléfono (touchstart, touchend, blur y click): se repite el paso en el teléfono. |
| Pantalla baja (360 × 640) con 5 sugerencias más «Usar «texto»» (iteración 3) | A más tardar en la 7 | En la prueba manual M1 el catálogo de gastos tenía 3 conceptos, así que la lista más larga fue de 3 filas. El e2e de pantalla baja verifica las 6 opciones enteras, pero falta verlo a mano con un catálogo de al menos 5 conceptos que empiecen igual. |
| Editar o quitar elementos de la plantilla (iteración 4, preguntas resueltas 28 y 47) | Sin iteración asignada: se decide con el usuario | La plantilla solo crece o se actualiza al agregar un fijo con la casilla tildada, y no tiene pantalla propia. Desde la iteración 6, cada período nuevo copia todos sus elementos: un fijo que ya no corresponde vuelve a aparecer y hay que omitirlo cada mes. |
| H4.1 sin e2e (DT-36, iteración 4) | ✅ Resuelto (iteración 6) | E2E-05: un período nuevo empieza con los fijos de la plantilla. |
| El «Deshacer» tardío de un fijo no muestra ningún mensaje (DT-40, iteración 4) | Sin iteración asignada: se decide con el usuario | No borra el pago, pero el toque no tiene respuesta visible. Solo pasa si en 6 segundos se omite, se incluye y se paga el mismo fijo. |
| Montos muy grandes en la tabla de P07 (iteración 4) | A más tardar en la 7 | $ 12.345.678 entra en las columnas de 92 px. $ 123.456.789 se lee entero, pero se sale unos 8 px de su columna y no queda alineado; no se probó con las dos columnas así. |
| Test del error de P09 que no es de ningún campo (iteración 4) | A más tardar en la 7 | El mensaje arriba del botón está implementado y no tiene test; el mismo caso en P08 sí lo tiene. |
| Teclado abierto en P08 y P09, y lista de 15 fijos con el dedo (iteración 4) | 7 (M3) | Hasta la iteración 6 se prueba solo en M1. |
| «Hoy podés gastar» parte el número a 360 px con un negativo de 7 cifras, por ejemplo -$ 4.400.207 (iteración 4), y con 8 cifras también si es positivo, por ejemplo $ 12.862.966 (iteración 6) | 7 (M3) | En el teléfono hay unos 15 px más, así que queda al límite: se mira ahí y se decide. Desde la iteración 5 es más probable: con el fin estimado vencido, todo el disponible pasa a un solo día. |
| «Sin cargar» y los textos de ejemplo de los campos se leen poco: contraste 2,72 en oscuro y 3,83 en claro (iteración 4) | A más tardar en la 7 | Usan el gris del navegador. Mismo criterio que DT-43: 4,5. |
| Toque real y selector de fecha del teléfono en P08 (iteración 4) | 7 (M3) | La prueba M1 se hizo con el mouse. |
| Texto completo del aviso "Pasó el fin estimado" (iteración 5, pregunta resuelta 34) | ✅ Resuelto (iteración 6) | Con el cierre disponible, el aviso dice "Cerrá el período o cambiá la fecha." (diseño funcional §6.1). |
| Botón "Cerrar período" en Hoy y en Historial (iteración 5, pregunta resuelta 35) | ✅ Resuelto (iteración 6) | Está en las dos pantallas y abre P13 (H6.1). |
| Texto de "Días restantes" con el fin estimado vencido (iteración 5, pregunta resuelta 46) | ✅ Resuelto (iteración 6) | Dice "1 (solo hoy)" en Hoy y "Días restantes (solo hoy)" en el desglose (preguntas resueltas 56 y 60; diseño funcional v1.7, P02 y P03). |
| Mensaje de RN-05 al cambiar el fin estimado de un período cerrado (iteración 5) | ✅ Resuelto (iteración 6) | Dice "El período está cerrado: no se puede cambiar el fin estimado." (pregunta resuelta 57). Desde la app no se llega a ese caso, porque P14 la bloquea. |
| Encabezado con el fin estimado en Movimientos y Fijos (iteración 5, pregunta resuelta 36) | Sin iteración asignada: se decide con el usuario | El diseño (§2.1 y §3) lo pone en cualquier pestaña. `EncabezadoPeriodoComponent` ya se puede usar en las otras dos. |
| Montos de 9 cifras en la tabla del Historial (iteración 5, pregunta resuelta 44) | A más tardar en la 7 | A 360 px entran 8 cifras con signo en las tres columnas, sin margen. Mismo caso que la tabla de P07. |
| Contraste del naranja sobre fondo naranja suave en claro: 4,39 calculado (iteraciones 5 y 6) | A más tardar en la 7 | Está en tres lugares: los avisos de carga inicial, la letra del ícono de categoría en Hoy y "Ingresos" elegido en Movimientos. Los dos últimos se midieron en la prueba manual de la 6, pero esos estilos no son de esa iteración. Se resuelven juntos. Mismo criterio que DT-43: 4,5. |
| Toque real, selector de fecha y teclado del teléfono en P12, y desplazamiento del Historial con el dedo (iteración 5) | 7 (M3) | Hasta la iteración 6 se prueba solo en M1. |
| Migración de la base a la versión 5 en un navegador real, y volver a `main` con esa base (DT-51, iteración 6) | ✅ Resuelto (iteración 6) | Probado en Chrome con datos inventados: la migración no pierde nada, y `main` abre la base después. Con un período cerrado, antes de volver hay que elegir una opción en P14 (sección 10, casos conocidos). |
| Deslizar el contenido en las otras hojas largas: P05, P08 y P09 (DT-56, iteración 6) | 7 (M3) | El arreglo se hizo solo en P11 y P13. En las demás, deslizar el contenido puede mover la hoja en lugar de desplazarlo: se mira en el teléfono y, si pasa, se aplica la misma clase. |
| Los mensajes temporales tapan "Cerrar período" y parte de P13 (iteración 6) | Sin iteración asignada: se decide con el usuario. El toque con el dedo se mira en la 7 (M3) | En Hoy tapan la mitad de abajo del botón: tanto los que tienen «Deshacer» (6 segundos) como los comunes, por ejemplo "Ingreso de … guardado" (2,5 segundos). Un toque ahí se pierde, y si cae sobre «Deshacer», podría deshacer. En P13, el de «Deshacer» tapa apenas el borde de la casilla y del botón. No impiden cerrar. |
| El mensaje de «Iniciar período» de P01 tapa las pestañas (iteración 6) | Sin iteración asignada: se decide con el usuario | Confirmado en la prueba manual: tapa las cuatro durante unos 2,5 segundos, y los avisos y los botones de carga quedan libres. Sale antes de que se vea la barra, así que no se ubica encima. En P14 se resolvió mostrándolo después de navegar; en P01 se puede hacer lo mismo. |
| Rendimiento del Historial con muchos períodos cerrados (iteración 6) | 7 (M3) | Lee todos los períodos cerrados con sus movimientos para armar la lista. No se midió. |
| Deslizar P11 y P13 con el dedo y botón Atrás del teléfono en P14 (iteración 6) | 7 (M3) | Los e2e lo prueban en Chromium, y en Chrome se probó con la rueda, el mouse y el Atrás del navegador. |
| Atrás con una hoja abierta (O1 de la prueba manual, iteración 6) | 7 (M3) | En la PC, el Atrás del navegador cambia la pantalla de fondo y deja la hoja abierta; en `main` pasa igual. El diseño (§2.1 y §8.1) pide que el Atrás de Android cierre la hoja: se prueba en el teléfono. |
| Un toque mientras una hoja termina de bajar se pierde (iteración 6) | 7 (M3) | Dura unos 0,2 segundos al cerrar con Escape o tocando afuera, y 0,5 al deslizar la barrita. La hoja de Ionic todavía tapa el botón; un segundo toque funciona. Se mira en el teléfono, donde se cierra deslizando. |
| L3 — "Cerrar período" abre una hoja vacía si el período ya se cerró en otra pestaña del navegador (iteración 6) | Sin iteración asignada: se decide con el usuario | La pantalla se oscurece y no aparece nada. Se sale con Escape o tocando arriba. Ningún documento define el uso con dos pestañas, y en el teléfono hay una sola instancia. |
| L4 — Una hoja de cierre desactualizada cierra otro período que el que muestra (iteración 6) | Sin iteración asignada: se decide con el usuario | Pasa si, con la hoja abierta en una pestaña, en otra se cierra ese período y se inicia uno nuevo: al confirmar, se cierra el nuevo. Se arregla con "Reiniciar período" y no se pierden datos. |
| L5 — En P14, el mensaje de error puede quedar fuera de la pantalla (iteración 6) | Sin iteración asignada: se decide con el usuario | Se vio con dos pestañas, al entrar a P14 cambiando de pestaña de la app: el botón parece no andar. El mensaje se ubica respecto de la barra, que está oculta. Se sale recargando y los datos quedan bien. |
| "Podés cargarlo" en el aviso de P13 con varios fijos (iteración 6, pregunta resuelta 63) | Sin iteración asignada: se decide con el usuario | Mejora de redacción: "Podés cargarlos". Cambia el diseño (§6.1), el HTML y dos tests. |
| En P13, a 360 × 640, el error de los fijos queda lejos del botón (iteración 6) | Sin iteración asignada: se decide con el usuario | Aparece debajo de su casilla, como pide el diseño, y se ve sin desplazar. Pero queda unos 330 px arriba del botón que se acaba de tocar y es fácil no notarlo. |
| El contenido de las hojas pasa por debajo de la barrita gris (iteración 6) | Sin iteración asignada: se decide con el usuario | Se ve al desplazar las hojas largas: el texto se encima con la barrita. Es solo estético. |
| En P09, con la lista de sugerencias abierta, el botón se corre al tocarlo (iteración 6) | Sin iteración asignada: se decide con el usuario | La hoja crece con la lista y, al cerrarse, un clic en el botón puede caer en la casilla de la plantilla. Mismo origen que el de los chips (DT-30). |
| Con el mouse, una pestaña queda pintada como activa junto con la real (iteración 6) | 7 (M3) | Es el color de "puntero encima". Pasa después de tocar el botón de abajo de una hoja. En el teléfono no debería notarse: se mira ahí. |
| "Luz agregado a los fijos" no concuerda en género (iteración 6) | Sin iteración asignada: se decide con el usuario | El texto es fijo para cualquier concepto (diseño funcional, P09). Es solo redacción. |
| La ayuda `cargarReal` de `e2e/ayudas.ts` escribe sin esperar a que la hoja termine de abrirse (iteración 6) | Sin iteración asignada: se decide con el usuario | Los 150 e2e pasan, pero el test podría fallar de a ratos. Se corrige igual que en las otras ayudas, que esperan el foco del campo. |
| Dos diferencias viejas entre la arquitectura y el código (iteración 6) | 7 | §6.4: el puerto dice `porId(id: PeriodoId)` y el código usa `string`. §7.2: nombra `PeriodoMapper.toRow` y `fromRow`, y hoy el *mapper* son funciones de `periodo.registro.ts`. Se revisan con los *mappers* de SQLite. |

---

## 13. Supuestos

- Cada iteración arranca desde `main` con la iteración anterior mergeada.
- Hasta la iteración 7, los datos que se cargan en las pruebas son de prueba (DT-6).
- Las versiones exactas de Angular, Ionic y Capacitor quedaron fijadas en la iteración 0 (DT-9). El JDK se elige en la iteración 7 según la versión de Capacitor; el CI usa JDK 21 para el APK de desarrollo.
- El CI corre después de tu push, en GitHub Actions del repositorio privado, y usa los minutos gratuitos de GitHub. Compila el APK de desarrollo desde la iteración 0 y suma el smoke test en el emulador en la iteración 7.
- La app usa la fecha del teléfono. La fecha simulada solo existe en los builds de test y de desarrollo (DT-7).
- La moneda es ARS, fija y sin pantalla de configuración (D14).

## 14. Riesgos de la construcción

| Riesgo | Impacto | Mitigación |
|---|---|---|
| Las iteraciones 1 (dominio completo, persistencia y primera UI) y 7 (herramientas, SQLite, nativo y teléfono) son las más grandes | Una sesión muy larga | Las historias se cierran en orden (H1.1 a H1.5) y el dominio con el golden test se termina primero. Si hace falta, una iteración se parte en dos sesiones dentro de la misma rama. |
| Diferencias entre IndexedDB (iteraciones 1 a 6) y SQLite (iteración 7) | Bugs que aparecen recién en el teléfono | Suite de contrato común desde la iteración 1; SQLite se agrega a la misma suite en la iteración 7. |
| El build de Android falla tarde | Bloquea la iteración 7 | El CI compila el APK de desarrollo en cada push desde la iteración 0 (DT-8). |
| Problemas que solo aparecen en el teléfono (tacto, teclado, botón Atrás, rendimiento) se descubren recién al final | Más correcciones en la iteración 7 | Los e2e corren con perfil mobile y pantalla baja desde la iteración 0, y la iteración 7 tiene una validación completa en el teléfono (H7.5). Si aparecen muchos problemas, se corrigen en la misma rama antes del cierre del MVP. |
| La fecha simulada llega por error al build de producción | El usuario podría cambiar la fecha de la app | El reloj se elige por *environment* (ADR-13) y un test verifica que el build de producción no incluye `RelojFijo`. |
| Pérdida de la clave de firma del APK | No se puede actualizar la app sin desinstalarla y perder los datos | La clave y sus contraseñas se guardan en el gestor de contraseñas, con una copia de respaldo, y nunca en el repositorio. |
| Cambios de esquema en Dexie entre iteraciones | Se pierden los datos de prueba | DT-6: migraciones de Dexie o aviso de borrado en la guía. |
| Contexto de cada sesión nueva | Se pierden decisiones tomadas en sesiones anteriores | El prompt obliga a releer toda la documentación y el plan; cada decisión nueva se documenta con versión. |
| Herramientas de Android pesadas de instalar (JDK, Android Studio, SDK) | La iteración 7 se demora | Son el primer paso de la iteración 7 (H7.6); se instalan con `winget` y se verifican con `npx cap doctor`. |

---

## 15. Preguntas resueltas

No quedan preguntas abiertas. Las respuestas ya están aplicadas en el plan y en los documentos.

| # | Pregunta | Respuesta | Dónde quedó |
|---|---|---|---|
| 1 | Fecha simulada en los builds de desarrollo (DT-7) | Sí, solo en los builds de test y de desarrollo | Arquitectura v1.4 (ADR-13, sección 9.7); iteración 1 (H1.5) |
| 2 | O3 — Tarjeta principal sin ingresos | Se oculta hasta que haya ingresos | Diseño funcional v1.1 (P02, O3); iteración 1 (H1.4) |
| 3 | Confirmación de eliminación | Diálogo nativo | Diseño funcional v1.1 (P04, P05, tabla 8.1); iteración 2 (H2.4) |
| 4 | Moneda | Fija en ARS, sin pantalla de configuración | Visión v1.6 (D14, sección 3.3); arquitectura v1.4 (sección 7.1) |
| 5 | Distribución en Android | APK de desarrollo hasta la iteración 6; APK de producción firmado en la 7; Google Play fuera del MVP | Visión v1.6 (D15, sección 3.2); arquitectura v1.4 (sección 8); iteración 7 (H7.4) |
| 6 | `appId` de la app (iteración 0) | `ar.monthplanner.app` | `capacitor.config.ts`; iteración 0 (H0.3) |
| 7 | ¿Se versiona `docs/Gasto Diario.xlsx`? (iteración 0) | No, puede tener datos personales; queda en el `.gitignore` | Arquitectura v1.6 (sección 8); iteración 0 (H0.2) |
| 8 | Si el diseño funcional y el documento de visión se contradicen, ¿cuál manda? | El documento de visión. Los documentos tienen que estar alineados: cualquier diferencia que aparezca en una iteración se avisa y se decide con el usuario | Prompt de la sección 0; diseño funcional (sección 1) |
| 9 | Orden de los avisos de Hoy: la visión (F07) pone "Pasó el fin estimado" al final y el diseño (P02) y H5.2, primero (iteración 1) | Manda la visión: ingresos (o la alerta de disponible negativo), fijos y por último el fin estimado | Diseño funcional v1.2 (P02); iteración 5 (H5.2) |
| 10 | RN-24 menciona una "configuración de visualización" que no existe en el MVP (iteración 1) | Los montos se muestran siempre en pesos enteros, sin configuración | Visión v1.7 (RN-24) |
| 11 | RN-42 aplicada al pie de la letra da 31/03 → 29/04 y, en un año no bisiesto, 28/01 a 31/01 → 27/02 (iteración 1) | Se aplica tal cual está escrita | `formulas/fechas.spec.ts` |
| 12 | Mensaje para un concepto de más de 40 caracteres (RN-39), que no estaba en el catálogo (iteración 1) | El campo no deja escribir más de 40 y el dominio responde "El concepto puede tener hasta 40 caracteres." | Diseño funcional v1.2 (§6.2) |
| 13 | RN-22 disparaba la alerta con el disponible al inicio del día, así que un gasto excesivo recién la mostraba al día siguiente; H2.3 y la guía esperaban verla en el momento (iteración 2) | La alerta aparece en el mismo momento en que el disponible del período queda negativo, con el gasto de hoy incluido. El presupuesto del día no cambia | Visión v1.8 (RN-22, F07, D16); diseño funcional v1.3 (P02, §6.1); `formulas/alertas.ts` |
| 14 | Qué se ve en Hoy sin ingresos, ahora que hay gastos (iteración 2) | Los gastos de hoy se ven siempre, para poder corregirlos; los "Últimos días" se ocultan junto con la tarjeta principal | Diseño funcional v1.3 (P02) |
| 15 | ¿La ñ cuenta como tilde en RN-34? Con `normalize('NFD')` a secas, "Año" = "Ano" (iteración 3) | No: solo se ignoran á, é, í, ó, ú y ü; la ñ se conserva | Visión v1.9 (RN-34); `texto-normalizado.ts` (DT-24) |
| 16 | ¿De qué períodos salen los usos (RN-36) y la última categoría (RN-16)? (iteración 3) | De todos los períodos, abierto y cerrados, para que la sugerencia no se pierda en cada período nuevo | Visión v1.9 (RN-16, RN-36); `PeriodoRepository.todos()` (DT-25) |
| 17 | ¿Qué es "la última categoría usada" en RN-16? (iteración 3) | La del gasto con la fecha más reciente y, si empatan, la del último cargado (`creadoEn`) | Visión v1.9 (RN-16); `SugeridorCategoria` (DT-32) |
| 18 | ¿Editar un movimiento con un concepto nuevo también lo agrega al catálogo? RN-37 dice "al guardar" (iteración 3) | Sí, igual que el alta | Visión v1.9 (RN-37); diseño funcional v1.4 (P05); `EditarGasto` y `EditarIngreso` (DT-28) |
| 19 | Al elegir un concepto, ¿se pisa la categoría que el usuario ya había elegido? (iteración 3) | Sí: una sugerencia propone su última categoría y «Usar «x»», "Otros". Borrar el concepto no cambia la categoría | Visión v1.9 (RN-16); diseño funcional v1.4 (P05) |
| 20 | Guardar con el texto escrito, sin tocar «Usar «x»» (iteración 3) | Equivale a usarlo; si el texto equivale a un concepto existente, se usa ese (RN-37) | Visión v1.9 (RN-37); diseño funcional v1.4 (P05) |
| 21 | ¿Los fijos cuentan como usos en el catálogo de gastos (RN-35)? (iteración 3) | Sí, desde ya. No aportan categoría a RN-16: la categoría de los fijos se decide en la iteración 4 | Visión v1.9 (RN-36); `SugerirConceptosQuery` |
| 22 | ¿Se muestra "0 usos" en un concepto que ya no usa ningún movimiento (RN-38)? (iteración 3) | Sí, por coherencia con "cada sugerencia muestra su cantidad de usos" | Visión v1.9 (RN-38); diseño funcional v1.4 (P05) |
| 23 | E2E-03, `e2e/concepto-nuevo.spec.ts`, línea 52: después de guardar "Pizza", escribir "piz" esperaba que no apareciera «Usar» (iteración 3) | El test estaba mal: "piz" no equivale a "Pizza" (RN-34), así que se ofrece «Usar «piz»», como dicen la visión (F11), el diseño (P05) y el prototipo. La línea pasa a esperar «Usar «piz»» visible (aprobado por el usuario) | `e2e/concepto-nuevo.spec.ts`; diseño funcional v1.4 (P05, ejemplo de "piz") |
| 24 | ¿Se puede omitir un fijo con el monto real cargado? RN-09 no tiene la transición pagado → omitido (iteración 4) | No: el botón no se muestra. Para omitirlo, se borra el monto real y se guarda | Visión v1.10 (RN-09, F03); diseño funcional v1.5 (P08) |
| 25 | ¿Qué categoría se propone en P09 al elegir un concepto con historial? (iteración 4) | La del fijo más reciente con ese concepto, de cualquier período; si no hay, la del último gasto variable. Reemplaza a la elegida a mano. «Usar «x»» no cambia la categoría. P05 sigue igual | Visión v1.10 (RN-16, F11); diseño funcional v1.5 (P09); DT-34 |
| 26 | ¿Y si el concepto sugerido no tiene historial ("0 usos")? (iteración 4) | Se mantiene la que estaba en el formulario: "Hogar" o la elegida a mano | Visión v1.10 (RN-16); diseño funcional v1.5 (P09); DT-34 |
| 27 | ¿Qué pasa si se agrega a la plantilla un concepto que ya está? (iteración 4) | No se duplica (RN-34): se actualizan su estimado y su categoría | Visión v1.10 (F02); diseño funcional v1.5 (P09); `PlantillaFijos.agregar` |
| 28 | ¿Se editan o se quitan elementos de la plantilla? (iteración 4) | No en esta iteración; se decide antes de la 6. Cambiar el estimado en P08 no cambia la plantilla | Sección 12; diseño funcional v1.5 (P08) |
| 29 | RN-07 hablaba de "cada elemento activo", pero la plantilla no tiene elementos inactivos (iteración 4) | Dice "cada elemento", sin cambio de comportamiento | Visión v1.10 (RN-07) |
| 30 | ¿Qué rango tiene la fecha de pago de un fijo? (iteración 4) | El del diseño: del inicio del período a hoy, sin regla nueva. Puede ser anterior a la fecha de alta | Diseño funcional v1.5 (P08) |
| 31 | ¿Puede haber dos fijos con el mismo concepto en un período? (iteración 4) | Sí, por ejemplo dos cuotas | Diseño funcional v1.5 (P09) |
| 32 | Un «Deshacer» tocado después de incluir y pagar el fijo borraba el pago (iteración 4) | Se corrige: solo se vuelve a incluir un fijo omitido (pedido del usuario) | DT-40; diseño funcional v1.5 (P08) |
| 33 | E2E-10 (Fijos) esperaba que la última fila no se viera al terminar de cargar 15 fijos (iteración 4) | El test estaba mal: «Agregar gasto fijo» está debajo de la tabla y la página queda al final. Vuelve arriba antes de comprobar; las aserciones no cambian (aprobado por el usuario) | `e2e/listas-largas.spec.ts` |
| 34 | (N1) El aviso dice "Cerrá el período o cambiá la fecha", pero cerrar llega en la iteración 6 (iteración 5) | Hasta la 6 dice "**Pasó el fin estimado (dd/mm).** Todo el disponible queda para hoy. Cambiá la fecha." ① | Diseño funcional v1.6 (§6.1); sección 12 |
| 35 | (N2) ¿Se muestra el botón "Cerrar período" en Hoy y en Historial? (iteración 5) | No, hasta la 6 ① | Diseño funcional v1.6 (P02, P10); sección 12 |
| 36 | (N3) ¿En qué pestañas va el encabezado con el fin estimado? (iteración 5) | En Hoy y en Historial. Movimientos y Fijos quedan como estaban ① | Diseño funcional v1.6 (§2.1, §3); DT-47; sección 12 |
| 37 | (N4) ¿Qué fecha muestra P12 si el fin estimado ya pasó? (iteración 5) | La actual, con hoy como mínimo. Guardar sin cambiarla muestra el error de RN-42 ① | Diseño funcional v1.6 (P12) |
| 38 | (N5) ¿Qué "hoy" vale si el día cambia con la hoja abierta? (iteración 5) | El día real al guardar, también en el mensaje de error ① | Visión v1.11 (RN-42); DT-44 |
| 39 | (N6) ¿Qué muestra el Historial sin ingresos? (iteración 5) | La misma tabla. El enlace "Historial ›" de Hoy sigue oculto junto con los "Últimos días" (pregunta 14) ① | Diseño funcional v1.6 (P10) |
| 40 | (N7) ¿Se puede guardar la misma fecha o una muy lejana? (iteración 5) | Sí, con el mismo mensaje de éxito y sin máximo ① | Visión v1.11 (RN-42) |
| 41 | (N8) ¿"1 excedidos" o "1 excedido"? (iteración 5) | "1 excedido"; con 0 y con 2 o más, "excedidos" ① | Diseño funcional v1.6 (P10) |
| 42 | (N9) Sin ingresos, los días sin gastos salen "al límite" en el Historial. ¿Se ocultan las píldoras? (iteración 5) | No: es lo que dice RN-21 con presupuesto ≤ 0 ② | Diseño funcional v1.6 (P10) |
| 43 | (N10) ¿Qué letra usa la tabla del Historial en pantallas de menos de 400 px? (iteración 5) | 12 px, para que entren montos de 8 cifras; 13,6 px desde 400 px ② | Diseño funcional v1.6 (P10) |
| 44 | (N11) ¿Se resuelven ahora los montos de 9 cifras en la tabla del Historial? (iteración 5) | No: a más tardar en la 7, junto con los de P07 ② | Sección 12 |
| 45 | (N12) ¿Qué título lleva P12? El diseño no lo decía en texto (iteración 5) | "Fin estimado del período", el de la captura 17 ② | Diseño funcional v1.6 (P12) |
| 46 | (N13) Con el fin estimado vencido, "Días restantes" dice "1 (hasta el 30/11, incluye hoy)" aunque hoy sea 02/12. ¿Se cambia ahora? (iteración 5) | No: cumple el diseño (P02). Se corrige en la 6, junto con el texto del aviso; propuesta: "1 (solo hoy)" ② | Sección 12 |
| 47 | (N1) ¿Se editan o se quitan elementos de la plantilla? (iteración 6) | No en esta iteración ① | Sección 12 |
| 48 | (N2) Con arrastre y sin ingresos, ¿se ve la tarjeta "Hoy podés gastar"? (iteración 6) | No: aparece con el primer ingreso. El arrastre se ve en el disponible del período y en Movimientos ① | Diseño funcional v1.7 (P02) |
| 49 | (N3) ¿Qué aviso va con arrastre negativo y sin ingresos? (iteración 6) | Solo "Cargá tus ingresos del mes", que reemplaza a la alerta de RN-22 ① | Diseño funcional v1.7 (P02) |
| 50 | (N4) ¿Cómo se guardan los fijos sin monto real al cerrar? (iteración 6) | Siguen pendientes y cuentan al estimado. "Reiniciar" los devuelve igual ① | Visión v1.12 (RN-27) |
| 51 | (N5) «Resolver en Fijos», ¿conserva lo elegido en P13? (iteración 6) | No: al volver a abrir la hoja, empieza de cero ① | Diseño funcional v1.7 (P13) |
| 52 | (N6) ¿Cómo se ve un resultado cero? (iteración 6) | "$ 0" en verde, con las dos opciones y un texto que aclara que no cambia el próximo período ① | Visión v1.12 (RN-28); diseño funcional v1.7 (P13) |
| 53 | (N7) ¿Qué pasa con un «Deshacer» a la vista al cerrar el período? (iteración 6) | Desaparece y ya no se puede usar, tampoco si después se reinicia ① | Visión v1.12 (RN-26); diseño funcional v1.7 (P13); DT-55 |
| 54 | (N8) ¿El último saldo del historial de un período cerrado coincide con el resultado? (iteración 6) | No tiene por qué, si se cierra antes del fin estimado. Coincide si se cierra ese día o después ① | Visión v1.12 (RN-28); diseño funcional v1.7 (P11) |
| 55 | (N9) Con dos períodos cerrados el mismo día, ¿cuál es el último? (iteración 6) | El que se cerró después. La lista va del más reciente al más antiguo ① | Visión v1.12 (RN-44); diseño funcional v1.7 (P10); DT-50 |
| 56 | (N10) ¿Qué dice "Días restantes" con el fin estimado vencido? (iteración 6) | "1 (solo hoy)" ① | Diseño funcional v1.7 (P02) |
| 57 | (N11) ¿Qué mensaje da cambiar el fin estimado de un período cerrado? (iteración 6) | "El período está cerrado: no se puede cambiar el fin estimado." ① | Diseño funcional v1.7 (§6.2) |
| 58 | (N12) ¿Qué fecha final dicen el título y la casilla de P13? (iteración 6) | El fin estimado: mientras se ve la hoja, el período sigue abierto ③ | Diseño funcional v1.7 (P13) |
| 59 | (N13) Con un solo fijo sin monto real, ¿los textos van en singular? (iteración 6) | Sí, en el aviso, la casilla y el error ③ | Diseño funcional v1.7 (P13, §6.2) |
| 60 | (N14) ¿Y en "Cómo se calcula" (P03), con el fin estimado vencido? (iteración 6) | "Días restantes (solo hoy)", por el mismo motivo que la 56 ③ | Diseño funcional v1.7 (P03) |
| 61 | (N15) La visión (F09) pedía los fijos como "estimado total frente a real total" y el diseño (P13) muestra el comprometido, con el estimado entre paréntesis (iteración 6) | El comprometido: es el término de RN-28 y hace que la cuenta en pantalla cierre. Con todos los montos reales cargados, los dos coinciden ③ | Visión v1.12 (F09); diseño funcional v1.7 (P13) |
| 62 | (N16) Sin ingresos, pero con fijos de la plantilla o arrastre negativo, el Historial muestra los días en rojo. El diseño (P10) decía presupuesto $ 0 y "al límite" (iteración 6) | Manda la visión (RN-19, RN-21): saldo negativo, en rojo. La app no cambia y se corrige el diseño. Si no se quiere que el mes arranque en rojo hasta cargar los ingresos, es un cambio de regla ③ | Diseño funcional v1.8 (P10) |
| 63 | (N17) Con varios fijos sin monto real, el aviso de P13 dice "Podés cargarlo". ¿Se cambia a "Podés cargarlos"? (iteración 6) | No ahora: es el texto del diseño (§6.1). Queda como mejora ③ | Sección 12 |

**Iteración 5:** las respuestas 34 a 46 las decidió el orquestador.
① El usuario las vio antes de arrancar (28/12/2026).
② Revisadas por el usuario con la prueba manual (29/12/2026).

**Iteración 6:** las respuestas 47 a 63 las propuso el orquestador.
① El usuario las aceptó antes de arrancar (29/12/2026).
③ Las decidió el orquestador durante la iteración: falta que el usuario las revise.

---

## 16. Historial del documento

| Versión | Fecha | Cambios |
|---|---|---|
| 0.1 | 14/11/2026 | Versión inicial: prompt de inicio de iteración, ciclo de trabajo, mapa de 8 iteraciones (0 a 7) como cortes verticales con rama, historias, criterios de aceptación, tests que se escriben primero, guía de prueba manual y checklist; decisiones técnicas DT-1 a DT-7, pendientes del diseño, supuestos, riesgos y preguntas abiertas. |
| 0.2 | 14/11/2026 | Se resuelven las cinco preguntas: fecha simulada solo en desarrollo (DT-7 aprobada), tarjeta principal oculta sin ingresos (O3), confirmación de eliminación con diálogo nativo, moneda ARS fija y APK de producción firmado sin Google Play. Se ajustan las historias H1.4, H1.5, H2.4 y H7.4, sus tests y guías, los pendientes, los supuestos y los riesgos. Bases: visión v1.6, diseño funcional v1.1 y arquitectura v1.4. |
| 1.0 | 14/11/2026 | Sin cambios de contenido respecto de la v0.2. **Documento aprobado.** |
| 1.1 | 14/11/2026 | Las pruebas en el teléfono pasan a la iteración final (DT-8, reemplaza a DT-3): de la 0 a la 6 se prueba solo en el navegador de la PC con emulación mobile (M1). Las herramientas de Android y la instalación en el teléfono pasan de la iteración 0 a la 7 (H0.6 → H7.6), y el CI compila el APK de desarrollo desde la iteración 0. La iteración 7 se renombra a "App Android en el teléfono". Se ajustan las guías de prueba, los checklists, los supuestos y los riesgos. |
| 1.2 | 14/11/2026 | Ajustes al prompt de la sección 0: decisiones D1–D15, "preguntas resueltas" y "pendientes" en lugar de "preguntas abiertas", y aclaración para la iteración 0, que arranca sin repositorio. |
| 1.3 | 14/11/2026 | Ejecución de la iteración 0: nueva DT-9 (versiones del stack, Node 24 LTS, solo Chromium y presupuesto del bundle), resultado de H0.1, preguntas resueltas 6 (`appId`) y 7 (`Gasto Diario.xlsx` no se versiona), pendiente nuevo sobre qué documento manda ante contradicciones, supuesto de versiones actualizado, estado de la iteración 0 y checklist marcado. Base técnica: arquitectura v1.6. |
| 1.4 | 14/11/2026 | Se resuelve el pendiente sobre qué documento manda: ante una contradicción manda el documento de visión, y las diferencias se avisan y se deciden con el usuario (prompt de la sección 0, pregunta resuelta 8). La iteración 0 queda terminada: push hecho y CI en verde, incluido el APK de desarrollo. |
| 1.5 | 14/11/2026 | Prompt de la sección 0: el rol pasa a ser un equipo formado por un desarrollador Angular y mobile senior, un analista de sistemas, un technical leader y un arquitecto senior. |
| 1.6 | 22/11/2026 | Ejecución de la iteración 1: estado "En revisión del usuario", resultado de la ejecución y checklist marcado (sin los ítems del usuario). Nuevas DT-10 a DT-14 y preguntas resueltas 9 a 12 (orden de los avisos, RN-24 en pesos enteros, RN-42 literal y mensaje de RN-39). H5.2 sigue el orden de avisos de la visión. Prueba manual M1 aprobada (23/11/2026). Pendientes: O2 y O3 resueltos, O4 aprobado en M1 y uno nuevo sobre `npm audit` en las herramientas de desarrollo. Bases: visión v1.7, diseño funcional v1.2 y arquitectura v1.7. |
| 1.7 | 23/11/2026 | La iteración 1 queda terminada (PR #1 mergeado, commit `c44f917`) y se marcan sus ítems del usuario. Ejecución de la iteración 2: estado "En revisión del usuario", resultado de la ejecución y checklist marcado (sin los ítems del usuario). Nuevas DT-15 a DT-23 (la 23, por la prueba en Chrome: mensajes encima de las pestañas y «Deshacer» inmediato) y preguntas resueltas 13 (RN-22 en el momento) y 14 (Hoy sin ingresos). H2.3 y la guía de prueba siguen la RN-22 de la visión v1.8, y los casos de `movimientos.spec.ts` se reparten (DT-20). Pendientes: O1 resuelto en Movimientos, confirmación de eliminación resuelta y presupuesto del bundle resuelto (aviso en 1 MB, DT-9). El prompt de la sección 0 menciona D1–D16. Prueba manual M1 aprobada (28/11/2026). Bases: visión v1.8, diseño funcional v1.3 y arquitectura v1.8. |
| 1.8 | 29/11/2026 | La iteración 2 queda terminada (PR #2 mergeado, commit `b75a692`) y se marcan sus ítems del usuario. |
| 1.9 | 29/11/2026 | Ejecución de la iteración 3, en modo orquestado: estado "En revisión del usuario", resultado de la ejecución y checklist marcado (sin los ítems del usuario). Nuevas DT-24 a DT-32 (fórmulas de conceptos, usos de todos los períodos, Dexie versión 3 con su migración, `guardar` del catálogo que solo agrega, el caso de uso resuelve el concepto, autocompletado propio, lista en el flujo, sin `aria-label` y `creadoEn` como selección) y preguntas resueltas 15 a 23 (decisiones de negocio de la iteración, "0 usos" y la corrección del E2E-03). La tabla de tests de la iteración 3 corrige los nombres de los specs (`dexie-db.spec.ts`, `concepto-autocomplete.component.spec.ts`) y suma los agregados; la guía de prueba suma la migración y los puntos a mirar de la lista. Pendientes nuevos: spec propio de `catalogo.registro.ts` y el equivalente exacto afuera de las 5 sugerencias. Prueba manual M1 aprobada (29/11/2026), hecha por el asistente en Chrome, sin errores; se anotan sus observaciones (Esc cierra la hoja y guardar sin elegir la sugerencia deja Otros, RN-16) y dos pendientes que quedan sin probar: el toque real sobre los chips con la lista abierta (iteración 7) y la pantalla baja con 5 sugerencias más «Usar». Bases: visión v1.9, diseño funcional v1.4 y arquitectura v1.9. |
| 1.10 | 30/11/2026 | La iteración 3 queda terminada (PR #3 mergeado, commit `798c586`) y se marcan sus ítems del usuario. Se adopta el **modo orquestado** probado en la iteración 3: la sección 0 pasa a ser el prompt de una sesión orquestadora que abre una sesión por tarea (plan, infraestructura, tests en rojo, código en verde, corrida final con documentación y prueba manual) y espera el ok del usuario entre una y otra. Lecciones incorporadas: cada sesión reporta y se queda quieta (en la iteración 3 la sesión de tests siguió con el código sin ok), el orquestador verifica cada resultado, las notas de traspaso entre sesiones, la prueba manual opcional con Claude in Chrome (sin toque real) y el commit, push y PR por el asistente solo si el usuario lo autoriza. Se ajustan la tabla de reglas (sección 1) y el ciclo de una iteración (sección 1.1). |
| 1.11 | 28/12/2026 | Ejecución de la iteración 4, en modo orquestado: estado "En revisión del usuario", resultado de la ejecución y checklist marcado (sin los ítems del usuario). Nuevas DT-33 a DT-42 (`EditarFijo` en lugar de `PagarFijo`, categoría propuesta en P09, Dexie versión 4, H4.1 sin e2e hasta la 6, firmas alineadas, `nuevoId`, cifras de los fijos en `formulas/`, `revertirFijo` solo de un fijo omitido, plantilla que se guarda completa y detalles de presentación) y preguntas resueltas 24 a 33. H4.1 y H4.4 y la tabla de tests siguen los nombres reales; la guía de prueba suma errores, categoría propuesta y datos anteriores. Pendientes: O1 y O2 resueltos; nuevos: edición de la plantilla (antes de la 6), e2e de H4.1, «Deshacer» tardío sin mensaje, montos muy grandes, test del error general de P09 y teclado en P08 y P09. Bases: visión v1.10, diseño funcional v1.5 y arquitectura v1.10. Prueba manual M1 hecha en Chrome y corrección de dos defectos de contraste (DT-43); nuevos pendientes: el número grande de Hoy a 360 px, el contraste de los textos de ejemplo, y el toque y el selector de fecha en el teléfono. |
| 1.12 | 28/12/2026 | La iteración 4 queda terminada (PR #4 mergeado, commit `331285e`) y se marcan sus ítems del usuario. |
| 1.13 | 29/12/2026 | Ejecución de la iteración 5, en modo orquestado: estado "En revisión del usuario", resultado de la ejecución y checklist marcado (sin commit, push, PR ni merge). Nuevas DT-44 a DT-49 (fecha vacía de P12 como `null`, `pasoFinEstimado` y `contarSemaforos` en `formulas/`, firmas alineadas, encabezado compartido, fondo de las píldoras al 10 % y espera entre pestañas en los e2e) y preguntas resueltas 34 a 46. La tabla de tests sigue los nombres reales, la cobertura del alcance suma E2E-10 (Historial) y la guía de prueba lleva datos concretos. Pendientes nuevos: texto completo del aviso, texto de "Días restantes" con el fin vencido, botón "Cerrar período" y mensaje de RN-05 (iteración 6), encabezado en Movimientos y Fijos, montos de 9 cifras en el Historial, contraste del aviso informativo y el uso de P12 y del Historial en el teléfono. Prueba manual M1 aprobada por el usuario (29/12/2026), hecha por el asistente en Chrome, sin errores. Bases: visión v1.11, diseño funcional v1.6 y arquitectura v1.11. |
| 1.14 | 29/12/2026 | La iteración 5 queda terminada (PR #5 mergeado, commit `c27e920`) y se marcan sus ítems del usuario. |
| 1.15 | 29/12/2026 | Ejecución de la iteración 6, en modo orquestado: estado "En curso" (falta la prueba manual), resultado de la ejecución y checklist marcado, sin los ítems que dependen del usuario ni la prueba manual. Nuevas DT-50 a DT-59 (orden de cierre, Dexie versión 5, períodos cerrados completos y consulta de P11, recorrido del cierre, un guard por estado, «Deshacer» que caduca, gesto en las hojas largas, componentes y estilos compartidos, y agrupación por concepto) y preguntas resueltas 47 a 61. La tabla de tests sigue los nombres reales y la cobertura del alcance suma RN-45 y E2E-10 a E2E-13. Pendientes: resueltos los cinco asignados a la 6; la edición de la plantilla queda sin iteración; nuevos: migración en un navegador real, gesto en las otras hojas largas, mensajes que tapan botones o pestañas, rendimiento con muchos cerrados y uso en el teléfono. Bases: visión v1.12, diseño funcional v1.7 y arquitectura v1.12. |
| 1.16 | 30/12/2026 | Prueba manual M1 de la iteración 6, hecha por el asistente en Chrome, y corrección 1: estado "En revisión del usuario", resultado con las dos rondas, la corrección, lo que quedó sin cubrir y la vuelta a `main`, y checklist con la prueba manual marcada. Cantidades de tests con el código definitivo (1260 unitarios y 150 e2e). Nueva DT-60 (una sola hoja a la vez), E2E-14 y preguntas resueltas 62 y 63, decididas por el orquestador. Pendientes: resuelta la migración en un navegador real; ampliados los mensajes que tapan botones, el número grande de Hoy y el contraste del naranja; nuevos: Atrás con una hoja abierta, toque perdido al cerrar una hoja, tres casos con dos pestañas (L3 a L5), observaciones de aspecto y redacción, `cargarReal` y dos diferencias viejas de la arquitectura. Bases: visión v1.12, diseño funcional v1.8 y arquitectura v1.13. |
| 1.17 | 30/12/2026 | La iteración 6 queda terminada (PR #6 mergeado, commit `21d0370`) y se marcan sus ítems del usuario. |
