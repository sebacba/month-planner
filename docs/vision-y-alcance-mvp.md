# Month Planner — Visión, Alcance del MVP y Reglas de Negocio

| | |
|---|---|
| **Documento** | Visión, alcance del MVP y reglas de negocio |
| **Versión** | 1.12 |
| **Fecha** | 29/12/2026 |
| **Estado** | ✅ Aprobado (12/11/2026), con los cambios de las v1.1 a v1.12 surgidos de la revisión del prototipo, de la planificación y de la construcción |
| **Fuente** | Relevamiento de la planilla `Gasto Diario.xlsx` y sus scripts (`scripts.txt`) |

---

## 1. Introducción

### 1.1 Propósito
Este documento define la visión del producto **Month Planner**, el alcance de su primera versión (MVP) y las reglas de negocio que gobiernan sus cálculos. Sirve como base para el diseño funcional, el diseño de UX y la implementación.

### 1.2 Contexto
Hoy la planificación y el control del gasto mensual se hacen en una planilla de Google Sheets con cuatro hojas (*Gasto diario*, *Gastos fijos*, *Historial gasto diario* y *Total mensual*) y tres scripts de Apps Script. La planilla calcula cuánto dinero queda libre en el mes y lo reparte entre los días restantes para obtener un **presupuesto diario**.

El producto mantiene esa idea central, pero cambia la mecánica para resolver los problemas que se detectaron en la operatoria:
- los gastos fijos no tienen estado (pagado o pendiente) ni distinguen monto estimado de monto real;
- no hay apertura ni cierre de mes;
- el histórico depende de capturas automáticas y no se puede reproducir;
- hay datos que se copian a mano entre hojas;
- cargar datos en el celular es incómodo.

### 1.3 Referencias
- `docs/Gasto Diario.xlsx`: planilla original.
- `docs/scripts.txt`: scripts de la planilla (`onEdit`, `guardarGastoDiario`, `calcularDiferenciaConHistorial`).

---

## 2. Visión del producto

### 2.1 Declaración de visión
> Para personas que cobran un ingreso mensual y quieren llegar a fin de mes sin sorpresas, **Month Planner** es una app mobile que convierte "lo que entra menos lo que ya está comprometido" en **un número simple: cuánto puedo gastar hoy**. A diferencia de una planilla o de una app que solo registra gastos, **orienta las decisiones de cada día** y reajusta el plan automáticamente a medida que avanza el mes.

### 2.2 Problema que resuelve
- El usuario sabe cuánto ingresa, pero no cuánto puede gastar *libremente* después de cubrir sus compromisos fijos.
- Los gastos chicos del día a día se acumulan sin que se note hasta que es tarde.
- Llevar el control en una planilla exige disciplina, es incómodo en el celular y depende de pasos manuales.

### 2.3 Usuario objetivo
- **Principal:** una persona con ingresos mensuales (sueldo u honorarios) y un conjunto estable de gastos fijos, que hace gastos variables todos los días y quiere control sin dedicarle tiempo.
- **Secundario (posterior al MVP):** una persona que comparte gastos con otra (pareja o conviviente).

### 2.4 Propuesta de valor
1. **Un número que guía:** "Hoy podés gastar $X".
2. **Carga en segundos:** abrir, escribir el monto y confirmar.
3. **El plan se reajusta solo:** si un día gastás de más, los días siguientes tienen un poco menos, y al revés.
4. **El mes tiene un ciclo claro:** abrir, planificar, ejecutar, cerrar y arrastrar el resultado.

### 2.5 Principios de diseño
| # | Principio | Implicancia |
|---|---|---|
| P1 | Mobile-first y carga mínima | Pocos campos obligatorios y valores por defecto inteligentes. |
| P2 | El sistema calcula y el usuario decide | Ningún valor se copia a mano entre pantallas. |
| P3 | Cifras explicables | Cada número del panel se puede desglosar. |
| P4 | Determinismo | Todo indicador se calcula a partir de los movimientos registrados; si se corrige un dato, el histórico se recalcula. |
| P5 | Funciona sin conexión | Registrar un movimiento nunca depende de tener conexión. |

### 2.6 Ciclo funcional del período
```
 Inicio (manual) ──► Planificación ──────► Ejecución diaria ──────► Cierre (manual)
 - "Iniciar período"  - Cargar ingresos      - Cargar gastos          - Con advertencia
   o "Nuevo período"  - Ajustar fijos        - Cargar el real de      - Resumen y decisión
 - Empieza hoy        - Ajustar el fin         los fijos                sobre el saldo
 - Copia la plantilla   estimado             - Sumar ingresos extra   - App bloqueada hasta elegir:
   de fijos           - Ver presupuesto      - Ver "puedo gastar hoy"   "Nuevo período" o "Reiniciar"
```

### 2.7 Indicadores de éxito (preliminares)
| Indicador | Meta inicial |
|---|---|
| Tiempo para registrar un gasto | < 5 segundos |
| Días del período con al menos un uso de la app | ≥ 70 % |
| Períodos cerrados con resultado ≥ 0 | Tendencia en aumento |
| Usuarios que abren un 2.º y un 3.º período | ≥ 60 % |

---

## 3. Alcance del MVP

### 3.1 Incluido
| ID | Funcionalidad | Descripción |
|---|---|---|
| F01 | Gestión de períodos | **Inicio y cierre manuales.** El período empieza el día en que el usuario lo inicia y termina el día en que lo cierra. El presupuesto diario se reparte hasta un **fin estimado** editable. Hay un solo período abierto a la vez y, sin período abierto, la app queda bloqueada hasta iniciar uno. Los períodos cerrados se consultan en solo lectura. |
| F02 | Plantilla de gastos fijos | Lista de gastos fijos recurrentes con monto estimado. Se copia a cada período nuevo. |
| F03 | Gastos fijos del período | Un único listado, como en la planilla: concepto, monto estimado y monto real (se carga al pagar), con fila de total. Permite agregar, editar y omitir en el mes. |
| F04 | Ingresos | Registro al inicio y en cualquier momento del período. |
| F05 | Gastos variables | Carga rápida (monto, concepto, categoría y fecha), edición y eliminación. |
| F06 | Categorías (lista cerrada) | Lista predefinida de categorías. El usuario elige una y no puede crear, modificar ni eliminar categorías. |
| F07 | Panel principal | "Puedo gastar hoy", gastado hoy, disponible del período, días restantes, alerta de disponible negativo y avisos de carga inicial (ingresos y gastos fijos). Accesos directos a "Nuevo ingreso" y "Nuevo gasto". |
| F08 | Histórico diario | Presupuesto, gasto y saldo de cada día del período (incluidos los días sin gastos), con semáforo. |
| F09 | Cierre del período | Disponible siempre, con advertencia y confirmación. Resumen y decisión sobre el saldo (arrastrar o descartar). Después, la app se bloquea hasta elegir **Nuevo período** o **Reiniciar** el período cerrado. |
| F10 | Funcionamiento sin conexión | Datos guardados localmente en el dispositivo. |
| F11 | Conceptos por autocompletado | Campo de texto libre que sugiere los conceptos ya usados y agrega automáticamente los nuevos. Complementa a la categoría (por ejemplo, categoría "Transporte", concepto "Uber"). |

### 3.2 Excluido (versiones posteriores)
| Funcionalidad | Motivo o comentario |
|---|---|
| Gastos compartidos con otra persona (porcentajes, saldo a transferir) | Reemplaza las calculadoras "Gimnasio" y "ANDY" de la planilla. Requiere modelar a la contraparte. |
| Tarjeta de crédito (consumos que se reservan para el resumen siguiente) | Requiere modelar ciclos de cierre y vencimiento. |
| Varias monedas y tipo de cambio | En el MVP todos los montos están en una sola moneda. |
| Metas de ahorro y "ahorro" como destino del saldo al cierre | — |
| Ingresos esperados frente a ingresos recibidos | En el MVP todo ingreso registrado se considera recibido. |
| Acumular el excedente diario (fondo) como alternativa a redistribuirlo | En el MVP el excedente siempre se redistribuye (ver RN-19). |
| Vencimientos de gastos fijos, alertas de fijos vencidos y recordatorios | Se sacaron del MVP en la v1.1 para simplificar el manejo de los fijos. |
| Reportes por categoría y tendencias entre períodos | Primero por categoría y después con detalle por categoría y concepto. El modelo de datos del MVP ya guarda ambos campos. |
| Unificación de conceptos (fusionar variantes o errores de tipeo, por ejemplo "Uber", "uber " y "Ubr") | En el MVP se aceptan los errores de tipeo en los conceptos. La unificación se resuelve en un módulo posterior. |
| Sincronización entre dispositivos, varios usuarios, respaldo en la nube y exportación | En el MVP: un usuario y un dispositivo. |
| Reapertura de períodos cerrados anteriores al último | En el MVP solo se puede reabrir el último período cerrado, desde la pantalla que aparece al cerrarlo («Reiniciar», RN-44). |
| Widget o atajo de carga desde la pantalla de inicio | — |
| Alta, baja y modificación de categorías por parte del usuario | La lista de categorías es cerrada (F06). |
| Versión para iOS (iPhone) | El MVP se publica y se prueba solo en Android (D13). Compilar para iOS necesita una Mac o un build en la nube con cuenta de Apple Developer. |
| Publicación en Google Play | En el MVP la app se instala a mano en el teléfono del usuario, como APK de producción firmado (D15). |
| Elección o configuración de la moneda | En el MVP la moneda es ARS (D14). |

### 3.3 Supuestos y restricciones
- Un único usuario por instalación.
- Plataforma del MVP: **solo Android** (D13).
- Una única moneda, **fija en pesos argentinos (ARS)** en el MVP, sin pantalla para configurarla (D14).
- Montos con hasta 2 decimales.
- Este documento no fija la tecnología; se define en el documento de arquitectura.

---

## 4. Glosario

| Término | Definición |
|---|---|
| **Período** | Intervalo en el que se planifica y controla el gasto. Empieza el día en que el usuario lo inicia y termina el día en que lo cierra, ambos incluidos. Normalmente dura un mes, de cobro a cobro. Los períodos no se numeran: se nombran por sus fechas (RN-45). |
| **Fin estimado** | Fecha hasta la que tiene que alcanzar la plata del período (por ejemplo, el día antes de cobrar). Solo se usa para repartir el presupuesto diario; no cierra el período. |
| **Ingreso** | Dinero que entra durante el período (sueldo, ayuda, efectivo, etc.). |
| **Gasto fijo** | Compromiso previsto para el período (alquiler, servicios, cuotas, tarjeta). Tiene monto estimado, monto real y estado. |
| **Plantilla de fijos** | Lista maestra de gastos fijos recurrentes que se copia al abrir cada período. |
| **Gasto variable** | Gasto del día a día (supermercado, transporte, salidas). |
| **Categoría** | Clasificación general de un gasto, elegida de una lista cerrada (por ejemplo, "Transporte"). Es el primer nivel de análisis. |
| **Concepto** | Descripción libre y más detallada de un movimiento (por ejemplo, "Uber"). Se escribe con autocompletado y los conceptos nuevos se agregan automáticamente al catálogo. Es el segundo nivel de análisis, dentro de la categoría. |
| **Monto comprometido** | Lo que un gasto fijo resta del disponible en una fecha dada (ver RN-12). |
| **Arrastre** | Saldo, positivo o negativo, que viene del período anterior. |
| **Disponible** | Dinero libre del período después de ingresos, arrastre, fijos comprometidos y gastos variables. |
| **Días restantes** | Días desde una fecha dada hasta el fin estimado, ambos incluidos. Como mínimo vale 1. |
| **Presupuesto del día** | Monto que se puede gastar en un día para llegar parejo a fin de período. |
| **Saldo del día** | Presupuesto del día menos el gasto variable de ese día. |
| **Puedo gastar hoy** | Lo que queda del presupuesto de hoy, ya descontado lo gastado hoy. |

---

## 5. Descripción funcional del MVP

### F01 — Gestión de períodos
- **Primer uso:** la app muestra solo el botón **Iniciar período** y no se puede usar hasta tocarlo (RN-43). El período empieza ese día.
- **Inicio:** un período nuevo empieza el día en que se inicia (RN-01). Copia la plantilla de fijos (RN-07) e incorpora el arrastre del período anterior, si lo hay (RN-25).
- **Fin estimado:** al iniciar, el sistema propone como fin estimado el día anterior al mismo día del mes siguiente (por ejemplo, 01/11 → 30/11). Se puede cambiar en cualquier momento desde el encabezado (RN-42). Si pasa esa fecha sin cerrar, el panel avisa y todo el disponible queda para hoy.
- **Consulta:** se pueden ver los períodos cerrados en modo solo lectura, con su histórico diario y su resumen.
- **Nombre:** cada período se muestra como **"Período del <inicio> al <fin>"** (por ejemplo, "Período del 01/11 al 30/11"), en el encabezado, en la lista de períodos cerrados y en los mensajes. No hay números de período (RN-45).
- **Cierre:** ver F09.

### F02 / F03 — Gastos fijos
- La plantilla tiene: concepto (F11), categoría (F06) y monto estimado.
- En el período, cada gasto fijo tiene: concepto, categoría, monto estimado, monto real, fecha de pago y fecha de alta.
- **Pantalla única, como en la planilla:** una lista con las columnas **Concepto · Estimado · Real** y una fila de **Total**. Debajo se informa cuánto se descuenta hoy del disponible. No se agrupan los fijos por estado ni hay pantallas distintas para pendientes y pagados.
- Al tocar un fijo se edita en un solo formulario:
  - **monto estimado**;
  - **monto real**: cargarlo equivale a pagarlo, con fecha de pago por defecto hoy; borrarlo hace que vuelva a contar el estimado;
  - **omitir o incluir este mes**. Solo se puede omitir un fijo con el real vacío (RN-09).
- El estado (`pendiente`, `pagado`, `omitido`) existe solo internamente, para los cálculos (RN-09, RN-12). En la pantalla se ve como "Real vacío", "Real cargado" u "Omitido".
- Se puede agregar un gasto fijo solo para este período o, además, a la plantilla. La plantilla no tiene conceptos repetidos: si ya hay uno equivalente (RN-34), se actualizan su monto estimado y su categoría (aclaración v1.10).
- Al agregar un gasto fijo, la categoría empieza en "Hogar". Si se elige un concepto que ya se usó, se propone su categoría (RN-16, aclaración v1.10).
- Mientras el período no tenga ningún gasto fijo, arriba del listado se muestra el aviso **"Cargá tus gastos fijos del mes"**. Al tocarlo se abre el alta de un fijo (RN-41).

### F04 — Ingresos
- Campos: monto (obligatorio), concepto (obligatorio, con autocompletado F11) y fecha (por defecto hoy). Los ingresos no tienen categoría.
- Se pueden registrar en cualquier momento del período abierto.

### F05 — Gastos variables
- Flujo de carga rápida: **monto, luego concepto (con autocompletado, F11), luego confirmar**. La categoría se propone a partir del concepto (RN-16) y la fecha se completa con hoy. Las dos se pueden cambiar.
- Se pueden editar o eliminar. Si se modifica un gasto de un día anterior, se recalcula el histórico de ese día en adelante (RN-17).

### F06 — Categorías (lista cerrada)
- Todo gasto (fijo o variable) tiene **una categoría**, elegida de una **lista cerrada** (RN-32).
- Lista inicial: Alimentos, Transporte, Salidas, Hogar, Salud, Educación, Ocio, Otros.
- El usuario no puede crear, renombrar ni eliminar categorías. Solo el producto puede cambiar la lista, en una versión nueva.
- Es la dimensión del **primer nivel de análisis** (gasto por categoría).

### F11 — Conceptos por autocompletado
- El concepto se ingresa en un **campo de texto con autocompletado**, en ingresos, gastos fijos, plantilla de fijos y gastos variables.
- Mientras el usuario escribe, el sistema muestra los conceptos ya usados que coinciden con el texto (RN-35, RN-36).
- Si el usuario elige una sugerencia, se usa ese concepto. En los gastos, variables y fijos, además se propone la categoría asociada (RN-16).
- Si el texto no coincide con ningún concepto, la lista ofrece la opción **"Usar «texto»"**. Al guardar el movimiento, el concepto nuevo queda en el catálogo y desde ese momento aparece en las sugerencias (RN-37).
- No hay pantalla de gestión de conceptos. **Se aceptan los errores de tipeo**: la unificación de conceptos queda para un módulo posterior (sección 3.2).
- Es la dimensión del **segundo nivel de análisis** (categoría → concepto).

**Ejemplos (gasto variable)**
| El usuario escribe en Concepto | El sistema sugiere | Resultado |
|---|---|---|
| `Ub` | Uber | Elige "Uber", que ya existía. Se propone la categoría "Transporte" porque es la última que se usó con "Uber". |
| `Pizza` | *(sin coincidencias)* · Usar «Pizza» | Elige «Pizza». Elige la categoría "Salidas" de la lista. Al guardar, "Pizza" se agrega al catálogo de conceptos. |
| `uber ` | Uber | Coincide con el existente sin importar mayúsculas ni espacios, así que se usa "Uber" y no se duplica (RN-34). |
| `Ubr` | *(sin coincidencias)* · Usar «Ubr» | Si lo elige, se crea el concepto "Ubr". Es un error de tipeo aceptado; se podrá unificar más adelante. |

### F07 — Panel principal
- Indicador principal: **Puedo gastar hoy** (RN-20), con semáforo (RN-21).
- Indicadores secundarios: gastado hoy, presupuesto de hoy, disponible del período y días restantes. El panel no detalla los gastos fijos; eso queda en la pantalla Fijos.
- Alertas y avisos, en este orden (RN-41):
  1. **"Cargá tus ingresos del mes"**, si el período no tiene ingresos. Si ya los tiene, ocupa su lugar la alerta de disponible negativo (RN-22) cuando corresponde: aparece apenas el disponible del período queda por debajo de cero.
  2. **"Cargá tus gastos fijos del mes"**, si el período no tiene ningún gasto fijo. Al tocarlo se va a la pantalla Fijos.
  3. **"Pasó el fin estimado"**, si hoy es posterior al fin estimado. Al tocarlo se puede cambiar la fecha (RN-42).
- Accesos directos arriba de todo: **Nuevo ingreso** y **Nuevo gasto**. No hay botón flotante.
- Al final del panel, el botón **Cerrar período** (F09).
- Cada indicador se puede desglosar para ver su composición.

### F08 — Histórico diario
- Una fila por cada día del período, desde el inicio hasta hoy (o hasta la fecha de cierre, si está cerrado): fecha, presupuesto del día, gasto del día y saldo del día con su semáforo.
- Incluye los días sin gastos.

### F09 — Cierre del período
- El botón **Cerrar período** está siempre disponible, en Hoy y en Historial (RN-26).
- Al tocarlo se muestra una **advertencia** para evitar cierres accidentales: cerrar es para cuando termina el mes (por ejemplo, al cobrar) y después no se pueden cargar movimientos hasta elegir cómo seguir. Para cerrar hay que marcar una confirmación explícita.
- El sistema muestra el resumen: arrastre, ingresos, fijos (el monto comprometido al cierre, RN-12, con el estimado total al lado), variables por categoría y resultado (aclaración v1.12).
- Si quedan fijos sin monto real, el sistema lo advierte y pide cargar el monto real, omitirlos o confirmar que se cierren al monto estimado (RN-27).
- El usuario decide qué hacer con el resultado: **arrastrar al próximo período** o **descartarlo** (RN-28).
- El período se cierra con fecha de hoy. A continuación la app queda **bloqueada** en una pantalla con el resultado y dos botones (RN-44):
  - **Nuevo período:** empieza hoy, con los fijos de la plantilla y el arrastre si se eligió.
  - **Reiniciar período:** reabre el período recién cerrado tal como estaba, por si el cierre fue un error. Se descarta la decisión sobre el saldo.

---

## 6. Reglas de negocio

### 6.1 Períodos
| ID | Regla |
|---|---|
| **RN-01** | **Inicio y cierre manuales.** Un período empieza el día en que el usuario lo inicia (fecha de inicio = hoy) y termina el día en que lo cierra (fecha de cierre = hoy). No hay fechas configuradas ni cierres automáticos. |
| **RN-02** | Solo puede haber **un período abierto** a la vez. El período nuevo puede empezar el mismo día en que se cerró el anterior; cada movimiento pertenece al período en el que se cargó. |
| **RN-03** | Los movimientos (ingresos, gastos fijos y variables) pertenecen a un único período. Sus fechas deben estar entre la fecha de inicio del período y hoy. |
| **RN-04** | No se pueden registrar movimientos con fecha posterior a hoy. |
| **RN-05** | Un período cerrado es de solo lectura, salvo que se reinicie (RN-44). |
| **RN-06** | Estados del período: `abierto` → `cerrado`, y `cerrado` → `abierto` solo con «Reiniciar» (RN-44). |
| **RN-42** | **Fin estimado.** Todo período abierto tiene un fin estimado, que solo se usa para repartir el presupuesto diario (RN-18). <br>• Al iniciar, se propone el día anterior al mismo día del mes siguiente (01/11 → 30/11, 15/11 → 14/12). Si ese día no existe en el mes siguiente, se toma el último día de ese mes y se resta uno (31/01 → 27/02). <br>• El usuario lo puede cambiar en cualquier momento a una fecha igual o posterior a hoy. Como el cálculo es determinístico (RN-17), el cambio recalcula también los días anteriores del histórico. "Hoy" es el día en que se guarda el cambio. Una fecha vacía o incompleta se rechaza igual que una pasada, y no hay fecha máxima. <br>• Si hoy es posterior al fin estimado y el período sigue abierto, el panel Hoy muestra el aviso "Pasó el fin estimado" y todo el disponible queda para hoy. |
| **RN-43** | **App bloqueada sin período abierto.** En el primer uso, la app muestra solo el botón **Iniciar período** y no permite ninguna otra acción hasta tocarlo. |
| **RN-44** | **Después del cierre.** Al cerrar un período, la app muestra el resultado y queda bloqueada hasta que el usuario elija una opción: <br>• **Nuevo período:** se crea un período abierto que empieza hoy, con los fijos de la plantilla (RN-07) y el arrastre según la decisión tomada (RN-25). <br>• **Reiniciar período:** el último período cerrado vuelve a `abierto`, con todos sus movimientos. Se borran su fecha de cierre, su resultado y la decisión sobre el saldo. <br>Solo se puede reiniciar el último período cerrado, y solo desde esta pantalla. <br>• *Aclaraciones (v1.12):* el último es el que se cerró después, aunque haya dos con la misma fecha de cierre. El período nuevo empieza el día en que se toca «Nuevo período», aunque el cierre haya sido antes. |
| **RN-45** | **Nombre del período.** Los períodos no se numeran. Se nombran "Período del `inicio` al `fin`", con fechas en formato dd/mm: <br>• período abierto: `fin` = fin estimado (RN-42), así que el nombre cambia si se cambia el fin estimado; <br>• período cerrado: `fin` = fecha de cierre. <br>Ejemplo: se inicia el 01/11 → "Período del 01/11 al 30/11"; si se cierra el 03/11 → "Período del 01/11 al 03/11". |

### 6.2 Gastos fijos
| ID | Regla |
|---|---|
| **RN-07** | Al abrir un período, cada elemento de la plantilla genera un gasto fijo con estado `pendiente`, monto estimado igual al de la plantilla y fecha de alta igual al inicio del período. <br>• *Aclaración (v1.10):* se copian todos los elementos; la plantilla no tiene elementos inactivos. |
| **RN-08** | Un gasto fijo agregado durante el período tiene como fecha de alta el día en que se registra. |
| **RN-09** | Estados: `pendiente`, `pagado` y `omitido`. Transiciones válidas: pendiente ↔ pagado y pendiente ↔ omitido. <br>• *Aclaración (v1.10):* un fijo con monto real cargado no se puede omitir. Primero hay que borrar el monto real y guardar, así vuelve a `pendiente`. |
| **RN-10** | Al marcarlo como `pagado` se registran el **monto real** (por defecto, el estimado) y la **fecha de pago** (por defecto, hoy). El pago de un fijo **no genera un gasto variable** ni cuenta en el gasto del día. En la interfaz, cargar el monto real equivale a marcarlo como `pagado`, y borrarlo, a volverlo a `pendiente` (F03). |
| **RN-11** | El monto estimado debe ser ≥ 0 y el monto real debe ser > 0. |
| **RN-12** | **Monto comprometido** de un gasto fijo en la fecha *D*: <br>• 0, si la fecha de alta es posterior a *D* o si el estado es `omitido`; <br>• monto real, si está `pagado` y la fecha de pago es ≤ *D*; <br>• monto estimado, en cualquier otro caso. |
| **RN-13** | **Fijos comprometidos(D)** = suma de los montos comprometidos de todos los gastos fijos del período en la fecha *D*. |

> **Consecuencia:** si un gasto fijo se paga por menos de lo estimado, la diferencia vuelve al disponible desde la fecha de pago. Si se paga por más, se descuenta desde esa fecha.

### 6.3 Ingresos y gastos variables
| ID | Regla |
|---|---|
| **RN-14** | Un ingreso suma al disponible desde su fecha, inclusive. Monto > 0. |
| **RN-15** | Un gasto variable resta del disponible en su fecha. Monto > 0. Si no se indica fecha, se usa la de hoy. |
| **RN-16** | Al elegir el concepto de un gasto variable, la categoría se precompleta con la **última categoría usada con ese concepto**. Si el concepto es nuevo o no se indicó, se precompleta "Otros". El usuario puede cambiarla. <br>• *Aclaraciones (v1.9):* "la última" es la del gasto variable con la fecha más reciente, en cualquier período, y si hay varios en esa fecha, la del último que se cargó. El concepto se compara según RN-34. La categoría se precompleta en el momento de elegir el concepto, aunque antes se haya elegido otra a mano: con una sugerencia, su última categoría, y con «Usar «texto»», "Otros". Borrar el concepto no cambia la categoría. <br>• *Aclaración (v1.10), gastos fijos:* al elegir una sugerencia en el alta de un gasto fijo, se propone la categoría del fijo con ese concepto que tenga la fecha de alta más reciente, en cualquier período (si empatan, la del último que se cargó). Si no hay ninguno, la del último gasto variable con ese concepto. Si tampoco hay, la categoría queda como estaba, igual que con «Usar «texto»». Como en los gastos variables, la categoría propuesta reemplaza a la que se haya elegido a mano, y después se puede cambiar. |

### 6.4 Categorías y conceptos

**Categorías**
| ID | Regla |
|---|---|
| **RN-32** | Las categorías forman una **lista cerrada** definida por el producto. El usuario no puede crearlas, modificarlas ni eliminarlas. |
| **RN-33** | Todo gasto fijo, elemento de la plantilla de fijos y gasto variable tiene **exactamente una categoría**, obligatoria. Los ingresos no tienen categoría. |

**Conceptos**
| ID | Regla |
|---|---|
| **RN-34** | **Normalización para comparar:** dos conceptos son el mismo si coinciden después de quitar los espacios al principio y al final, reducir los espacios repetidos a uno solo, e ignorar mayúsculas y tildes. Ejemplo: "Uber", " uber " y "ÚBER" son el mismo. Las variantes con otra escritura ("Ubr") son conceptos distintos. Se ignoran las tildes y la diéresis (á, é, í, ó, ú, ü); la ñ no es una tilde y se conserva: "Año" y "Ano" son conceptos distintos (aclaración v1.9). |
| **RN-35** | **Sugerencias:** a partir del primer carácter escrito, se muestran los conceptos del catálogo cuyo texto normalizado **contiene** el texto normalizado. Hay un catálogo para **ingresos** y otro para **gastos** (fijos y variables), y cada campo sugiere solo del que le corresponde. |
| **RN-36** | **Orden de las sugerencias:** primero los que **empiezan** con el texto; dentro de cada grupo, de mayor a menor cantidad de usos y, si empatan, alfabéticamente. Se muestran como máximo 5. Los usos de un concepto son los movimientos de **todos los períodos** (abierto y cerrados) que lo usan: los ingresos en el catálogo de ingresos, y los gastos variables y fijos en el de gastos (aclaración v1.9). |
| **RN-37** | **Alta implícita:** si el texto confirmado no coincide (según RN-34) con ningún concepto del catálogo, al **guardar** el movimiento se agrega un concepto nuevo con el texto tal como se escribió, sin los espacios sobrantes. Si el movimiento se cancela, no se agrega. Si coincide con uno existente, se usa ese concepto con su escritura original. <br>• *Aclaraciones (v1.9):* el texto confirmado es el que queda en el campo al guardar, se haya tocado «Usar «texto»» o no. La regla vale tanto al cargar un movimiento como al editarlo. |
| **RN-38** | Los conceptos no se pueden modificar ni eliminar en el MVP, y se siguen sugiriendo aunque ya no los use ningún movimiento (con "0 usos", aclaración v1.9). Se aceptan las variantes y los errores de tipeo; su unificación queda para una versión posterior. |
| **RN-39** | Largo del concepto: entre 1 y 40 caracteres. |
| **RN-40** | **Análisis:** la categoría es el primer nivel de agrupación y el concepto el segundo (categoría → concepto). Un mismo concepto puede aparecer en distintas categorías y, en ese caso, se analiza por separado en cada una. |

### 6.5 Cálculos
Notación: `I(≤D)` = ingresos con fecha ≤ D · `V(<D)` = gastos variables con fecha < D · `V(D)` = gastos variables del día D · `A` = arrastre del período anterior · `F(D)` = fijos comprometidos en D (RN-13) · `finEst` = fin estimado del período (RN-42).

| ID | Regla |
|---|---|
| **RN-17** | Todos los indicadores se calculan **a partir de los movimientos vigentes**. No se guardan capturas: cualquier corrección recalcula el histórico. |
| **RN-18** | **Días restantes(D)** = `máx(1, finEst − D + 1)`. Por ejemplo, el día del fin estimado vale 1, y cualquier día posterior también vale 1. |
| **RN-19** | **Disponible al inicio del día D** = `A + I(≤D) − F(D) − V(<D)` <br> **Presupuesto del día D** = `Disponible al inicio del día D / Días restantes(D)` <br> **Saldo del día D** = `Presupuesto del día D − V(D)` <br> *Política del MVP: el excedente o déficit de un día se redistribuye automáticamente en los días restantes, porque el presupuesto del día siguiente se recalcula sobre el disponible real.* |
| **RN-20** | **Puedo gastar hoy** = `Presupuesto del día(hoy) − V(hoy)` = Saldo del día(hoy). <br> **Disponible del período (hoy)** = `A + I(≤hoy) − F(hoy) − V(≤hoy)`. |
| **RN-21** | **Semáforo** del saldo del día y de "Puedo gastar hoy": <br>• **rojo** si el saldo es < 0; <br>• **amarillo** si el saldo es ≥ 0 y es menor al 20 % del presupuesto del día, o si el presupuesto del día es ≤ 0; <br>• **verde** en cualquier otro caso (saldo ≥ 20 % del presupuesto del día). |
| **RN-22** | **Disponible negativo.** <br>• Si el disponible al inicio del día es < 0, el presupuesto del día es negativo y se muestra el valor negativo. <br>• Apenas el **disponible del período** del día D (`A + I(≤D) − F(D) − V(≤D)`, con los gastos del día incluidos) es < 0, se muestra una alerta en ese mismo momento, sin esperar al día siguiente. La alerta indica la causa principal: <br>&nbsp;&nbsp;– "Tus gastos fijos superan tus ingresos", si `A + I(≤D) − F(D) < 0`; <br>&nbsp;&nbsp;– "Superaste el ritmo de gasto del período", en otro caso. |
| **RN-41** | **Avisos de carga inicial.** <br>• Si el período no tiene ingresos, el panel Hoy muestra el aviso "Cargá tus ingresos del mes", que reemplaza a la alerta de RN-22. <br>• Si el período no tiene **ningún** gasto fijo (en cualquier estado, incluido `omitido`), se muestra el aviso "Cargá tus gastos fijos del mes" en el panel Hoy, debajo del anterior, y arriba del listado de la pantalla Fijos. <br>• Cada aviso desaparece apenas se carga el primer movimiento de su tipo. Un período que se abre con fijos copiados de la plantilla (RN-07) no muestra el aviso de fijos. |
| **RN-23** | *Eliminada en la v1.1.* Los vencimientos y las alertas de fijos vencidos quedan fuera del MVP (sección 3.2). El ID no se reutiliza. |
| **RN-24** | Los cálculos internos usan precisión completa. Para mostrar, los montos se redondean al peso entero, sin centavos y con separador de miles (por ejemplo, `$ 29.296`). No hay una configuración de visualización. |

### 6.6 Cierre y arrastre
| ID | Regla |
|---|---|
| **RN-25** | Si el período anterior se cerró con la decisión "arrastrar", el período nuevo arranca con `A` = resultado del período anterior (puede ser negativo). Si no, `A` = 0. |
| **RN-26** | El período abierto se puede cerrar **en cualquier momento**. Para cerrarlo se muestra una advertencia contra cierres accidentales y se pide una confirmación explícita. La fecha de cierre es hoy. <br>• *Aclaraciones (v1.12):* "hoy" es el día en que se confirma, aunque la advertencia se haya abierto antes. Al cerrar, la eliminación que todavía se podía deshacer (RN-31) queda firme, también si después se reinicia el período. |
| **RN-27** | Si al cerrar quedan fijos `pendientes`, el usuario debe resolverlos o confirmar que se computen a su monto estimado. <br>• *Aclaración (v1.12):* los que se confirman siguen `pendientes` y cuentan al estimado (RN-12); no se les carga un monto real. Si se reinicia el período, vuelven igual. |
| **RN-28** | **Resultado del período** = `A + Σ ingresos − Σ fijos comprometidos al cierre − Σ gastos variables`. El usuario elige entre `arrastrar` (pasa a RN-25) y `descartar`. <br>• *Aclaraciones (v1.12):* si el resultado es cero, se elige igual y no cambia el período siguiente. El resultado no tiene por qué coincidir con el último saldo del histórico: si se cierra antes del fin estimado, ese saldo es solo la parte de ese día (RN-19); coinciden si se cierra el día del fin estimado o después. |

### 6.7 Validaciones generales
| ID | Regla |
|---|---|
| **RN-29** | Todo movimiento requiere monto y fecha válidos. En ingresos y fijos, el concepto es obligatorio. En gastos variables es opcional; si falta, se muestra la categoría. |
| **RN-30** | No hay límite de cantidad de movimientos por período. |
| **RN-31** | Para eliminar un movimiento se pide confirmación. Mientras el período esté abierto, la eliminación se puede deshacer de inmediato. |

---

## 7. Ejemplo de cálculo

**Período:** iniciado el 01/11, con fin estimado el 30/11 (30 días) · Arrastre `A` = 0
**Ingreso:** 01/11, sueldo de $300.000
**Gastos fijos (estimados):** Alquiler $140.000 y Luz $10.000, es decir, F = $150.000
**Gastos variables:** 01/11 → $4.000 · 02/11 → $7.000
**Pago de fijo:** el 03/11 se paga la luz por $8.000 (real)

| Día | Días rest. | I(≤D) | F(D) | V(<D) | Disponible inicio | Presupuesto | Gasto V(D) | Saldo |
|---|---|---|---|---|---|---|---|---|
| 01/11 | 30 | 300.000 | 150.000 | 0 | 150.000 | 5.000,00 | 4.000 | 🟢 +1.000,00 |
| 02/11 | 29 | 300.000 | 150.000 | 4.000 | 146.000 | 5.034,48 | 7.000 | 🔴 −1.965,52 |
| 03/11 | 28 | 300.000 | 148.000 | 11.000 | 141.000 | 5.035,71 | 0 | 🟢 +5.035,71 |

- El 02/11 el gasto superó el presupuesto, así que el presupuesto de los días siguientes baja (RN-19).
- El 03/11 se pagó la luz $2.000 por debajo de lo estimado. Esa diferencia vuelve al disponible y el presupuesto sube (RN-12).
- El 03/11 no hubo gastos variables, pero el día aparece igual en el histórico (F08).
- Si el 02/11 se corrigiera a $5.000, se recalcularían el saldo del 02/11 y los presupuestos de los días siguientes (RN-17).

---

## 8. Equivalencias con la planilla original

| Planilla | Month Planner |
|---|---|
| Hoja "Gasto diario", columnas A:C (Ingresos) | F04 Ingresos |
| Hoja "Gasto diario", columnas D:F (Gastos) | F05 Gastos variables |
| Script `onEdit` (fecha automática) | Fecha por defecto = hoy (RN-15) |
| C2 Disponible / D2 Días restantes / E2 Diario | RN-19, RN-20 y F07 Panel |
| Hoja "Gastos fijos", lista A:B y total B24 | F02/F03 Listado de fijos con columnas estimado y real, y fila de total (RN-12) |
| Calculadoras "Gimnasio" y "ANDY" | Fuera del MVP: gastos compartidos (versión posterior) |
| Hoja "Historial" + script `guardarGastoDiario` | Se reemplaza por un cálculo determinístico (RN-17) |
| Hoja "Total mensual" + script `calcularDiferenciaConHistorial` | F08 Histórico diario (RN-19, RN-21) |
| Formato condicional verde/rojo | Semáforo (RN-21) |
| Duplicar o limpiar la planilla cada mes | F01 Inicio y F09 Cierre manuales, con arrastre (RN-25, RN-28, RN-44) |
| D2 Días restantes hasta fin de mes | Días hasta el fin estimado, editable (RN-18, RN-42) |

---

## 9. Decisiones tomadas

Todas las decisiones que estaban abiertas quedaron resueltas en la versión 1.0.

| # | Tema | Opciones | Propuesta |
|---|---|---|---|
| D1 | Semáforo de tres estados | Solo verde/rojo · agregar amarillo con un umbral | ✅ **Resuelta (v1.0):** se agrega el amarillo para menos del 20 % del presupuesto (RN-21). |
| D2 | Mostrar el presupuesto negativo | Mostrar el valor negativo · mostrar $0 con alerta | ✅ **Resuelta (v1.0):** se muestra el valor negativo con una alerta (RN-22). |
| D3 | Gastos variables con fecha anterior al período abierto | Prohibir · asignarlos al período cerrado correspondiente | ✅ **Resuelta (v1.0):** no se permiten en el MVP (RN-03, RN-05). |
| D4 | Ingresos futuros o esperados | Fuera del MVP · incluir el estado "esperado" | ✅ **Resuelta (v1.0):** quedan fuera del MVP (sección 3.2, RN-04). |
| D5 | Lista inicial de categorías | Según F06 · otra | ✅ **Resuelta (v1.0):** la lista de F06. |
| D6 | Un gasto fijo pagado, ¿también cuenta como gasto variable del día? | No (son movimientos distintos) · sí | ✅ **Resuelta (v1.0):** no; el pago de un fijo no genera un gasto variable (RN-10). |
| D7 | Conceptos sin usos (por ejemplo, después de borrar el único gasto con "Ubr") | Seguir sugiriéndolos · ocultarlos de las sugerencias sin borrarlos | ✅ **Resuelta (v0.4):** se siguen sugiriendo. En el MVP no se hace ningún tratamiento especial; los errores de tipeo se aceptan (RN-38). |
| D8 | ¿El concepto de un gasto variable es obligatorio? | Opcional (RN-29) · obligatorio | ✅ **Resuelta (v0.4):** es opcional, para no frenar la carga rápida. Cuando no hay concepto se muestra la categoría (RN-29). |
| D9 | ¿Cuánto detalle de los fijos muestra el MVP? | Estados, vencimientos y alertas · listado simple estimado/real | ✅ **Resuelta (v1.1):** listado simple como la planilla. Sin vencimientos ni alertas de vencidos; el panel Hoy no muestra fijos (F03, F07, RN-23). |
| D10 | ¿Cómo se definen el inicio y el fin de un período? | Fechas configuradas (día de inicio del mes) · manual | ✅ **Resuelta (v1.3):** manual. El período empieza al iniciarlo y termina al cerrarlo; la app se bloquea sin período abierto (RN-01, RN-43, RN-44). |
| D11 | Sin fecha de fin, ¿entre cuántos días se reparte el presupuesto? | Fin estimado editable · siempre 30 días · hasta fin de mes | ✅ **Resuelta (v1.3):** fin estimado editable, propuesto a un mes del inicio (RN-18, RN-42). |
| D12 | ¿Cómo se identifican los períodos? | Número correlativo · fechas | ✅ **Resuelta (v1.4):** por fechas, "Período del dd/mm al dd/mm", sin numeración (RN-45). |
| D13 | ¿En qué plataformas sale el MVP? | Android e iOS · solo Android | ✅ **Resuelta (v1.5):** solo Android. El teléfono de prueba es Android y desde Windows no se puede compilar para iOS. iOS queda para una versión posterior (sección 3.2). |
| D14 | ¿Se puede configurar la moneda? | Configurable una sola vez · fija en ARS | ✅ **Resuelta (v1.6):** fija en ARS, sin pantalla de configuración (sección 3.3). |
| D15 | ¿Cómo se distribuye la app en Android? | APK de desarrollo · APK de producción firmado · Google Play | ✅ **Resuelta (v1.6):** APK de producción firmado con una clave propia, instalado a mano en el teléfono. Google Play queda fuera del MVP (sección 3.2). |
| D16 | ¿Cuándo aparece la alerta de disponible negativo? | Desde el día siguiente, cuando el disponible al inicio del día es negativo · en el mismo momento en que el disponible del período queda negativo | ✅ **Resuelta (v1.8):** en el mismo momento. La alerta mira el disponible del período, con los gastos del día incluidos (RN-22). |

---

## 10. Historial del documento

| Versión | Fecha | Cambios |
|---|---|---|
| 0.1 | 11/11/2026 | Versión inicial: visión, alcance del MVP y reglas de negocio. |
| 0.2 | 11/11/2026 | Categorías: se reemplaza la gestión manual (alta, baja y modificación) por un campo de texto con autocompletado y alta implícita. Cambian F05, F06, el alcance excluido, el glosario y RN-16. Se agrega la sección 6.4 (RN-32 a RN-38), se renumeran las secciones 6.5 a 6.7 y se agrega la decisión D7. Los IDs de las reglas existentes no cambian. |
| 0.3 | 11/11/2026 | Se revierte el cambio de categorías de la versión 0.2: las categorías vuelven a ser una lista cerrada (F06), sin gestión por parte del usuario. Se agrega el **Concepto** con autocompletado y alta implícita (F11), con errores de tipeo aceptados y unificación prevista para más adelante. La sección 6.4 pasa a ser "Categorías y conceptos" (RN-32 a RN-40). Se actualizan RN-16, F02, F04, F05, el glosario, el alcance excluido y las decisiones D7 y D8. |
| 0.4 | 11/11/2026 | Se resuelven D7 (los conceptos sin usos se siguen sugiriendo; se agrega a RN-38) y D8 (el concepto de un gasto variable es opcional). |
| 1.0 | 12/11/2026 | Se resuelven D1 a D6: semáforo de tres estados (RN-21), presupuesto negativo con alerta, prohibición de cargar gastos en períodos anteriores, ingresos esperados fuera del MVP, lista de categorías de F06 y el pago de un fijo no genera gasto variable (RN-10). **Documento aprobado.** |
| 1.1 | 12/11/2026 | Cambios tras revisar el prototipo: los fijos pasan a un listado único estimado/real con total (F03); se quitan los vencimientos (F02, RN-04, RN-07) y la alerta de vencidos (RN-23 eliminada); el panel Hoy deja de mostrar los fijos pendientes y suma los accesos directos a Nuevo ingreso y Nuevo gasto, sin botón flotante (F07); se agrega la decisión D9. |
| 1.2 | 13/11/2026 | Avisos de carga inicial (nueva RN-41): "Cargá tus ingresos del mes" y "Cargá tus gastos fijos del mes" en el panel Hoy, y este último también en la pantalla Fijos. Desaparecen al cargar el primer movimiento de su tipo. Cambian F03 y F07. |
| 1.3 | 13/11/2026 | **Períodos manuales.** El período empieza al iniciarlo y termina al cerrarlo (RN-01, RN-02, RN-03, RN-05, RN-06 reescritas). El presupuesto se reparte hasta un fin estimado editable (nueva RN-42, RN-18 modificada). La app se bloquea sin período abierto: en el primer uso solo muestra «Iniciar período» (nueva RN-43). El cierre está siempre disponible, con advertencia y confirmación (RN-26), y después solo se puede elegir «Nuevo período» o «Reiniciar» (nueva RN-44). Cambian el ciclo 2.6, F01, F07, F08, F09, el glosario, el alcance excluido, el ejemplo y las equivalencias. Se agregan las decisiones D10 y D11. |
| 1.4 | 13/11/2026 | Los períodos no se numeran: se nombran "Período del dd/mm al dd/mm", con el fin estimado si están abiertos o la fecha de cierre si están cerrados (nueva RN-45). Cambian F01 y el glosario. Se agrega la decisión D12. |
| 1.5 | 14/11/2026 | El MVP sale solo para Android: se agrega la decisión D13, la restricción de plataforma en la sección 3.3 y la versión para iOS en la sección 3.2 (excluido). |
| 1.6 | 14/11/2026 | Decisiones de la planificación: la moneda queda fija en ARS sin pantalla de configuración (D14) y la app se distribuye como APK de producción firmado, sin Google Play (D15). Cambian las secciones 3.2 y 3.3. |
| 1.7 | 22/11/2026 | Iteración 1: RN-24 se redacta sin la "configuración de visualización", que no existe en el MVP; los montos se muestran siempre en pesos enteros (alineado con el diseño funcional §2.5). |
| 1.8 | 23/11/2026 | Iteración 2: la alerta de disponible negativo (RN-22) aparece en el mismo momento en que el disponible del período queda por debajo de cero, con los gastos del día incluidos, en lugar de esperar al día siguiente. El presupuesto del día sigue saliendo del disponible al inicio del día. Cambian RN-22 y F07; se agrega la decisión D16. **Aprobada por el usuario.** |
| 1.9 | 29/11/2026 | Iteración 3: aclaraciones de las reglas de conceptos, sin cambios de comportamiento, con las decisiones que aprobó el usuario. RN-34: la ñ se conserva. RN-36: los usos se cuentan en todos los períodos, y los fijos cuentan en el catálogo de gastos. RN-16: "la última" es la del gasto más reciente (desempate por orden de carga), en cualquier período; la categoría se precompleta al elegir una sugerencia o «Usar «texto»», aunque se haya elegido otra, y borrar el concepto no la cambia. RN-37: vale también al editar, y guardar con el texto escrito sin tocar «Usar» equivale a usarlo. RN-38: los conceptos sin usos se muestran con "0 usos". |
| 1.10 | 28/12/2026 | Iteración 4: aclaraciones de las reglas de gastos fijos, sin cambios de comportamiento, con las decisiones que aprobó el usuario. RN-07: se copia "cada elemento de la plantilla", porque no hay elementos inactivos. RN-09: solo se omite un fijo con el real vacío. RN-16 y F11: categoría propuesta al agregar un gasto fijo (la del fijo más reciente con ese concepto; si no hay, la del último gasto variable; si tampoco, queda la que estaba). F02/F03: la plantilla no tiene conceptos equivalentes repetidos. |
| 1.11 | 28/12/2026 | Iteración 5: aclaraciones de RN-42, sin cambios de comportamiento: "hoy" es el día en que se guarda el fin estimado, una fecha vacía o incompleta se rechaza igual que una pasada, y no hay fecha máxima. Son decisiones de la iteración (preguntas resueltas 38 y 40 del plan de construcción). |
| 1.12 | 29/12/2026 | Iteración 6: aclaraciones de las reglas del cierre, sin cambios de comportamiento. RN-26: vale el día en que se confirma, y al cerrar ya no se puede deshacer una eliminación. RN-27: los fijos sin monto real siguen pendientes y cuentan al estimado. RN-28: resultado cero, y por qué puede no coincidir con el último saldo del histórico. RN-44: cuál es el último período cerrado y qué día empieza el nuevo. F09: el resumen muestra los fijos comprometidos, con el estimado al lado, que es el término de RN-28; decía "estimado total frente a real total". Son decisiones de la iteración (preguntas resueltas 50, 52 a 55 y 61 del plan de construcción). |
