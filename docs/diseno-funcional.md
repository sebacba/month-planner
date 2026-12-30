# Month Planner — Documento de Diseño Funcional

| | |
|---|---|
| **Documento** | Diseño funcional del MVP (pantallas, flujos y comportamiento) |
| **Versión** | 1.8 |
| **Fecha** | 30/12/2026 |
| **Estado** | ✅ Aprobado (14/11/2026), con los cambios de las v1.2 a v1.8 |
| **Base funcional** | [`vision-y-alcance-mvp.md`](vision-y-alcance-mvp.md) v1.12 (aprobado) |
| **Base técnica** | [`arquitectura.md`](arquitectura.md) v1.13 (aprobado) |
| **Prototipo** | Artefacto "Month Planner", versión 9 |

---

## 1. Objetivo y alcance

Este documento describe **cómo se ve y cómo se comporta** cada pantalla del MVP de Month Planner, a partir del prototipo navegable validado. Para cada pantalla incluye:
- la captura del prototipo;
- su propósito y su contenido;
- las acciones disponibles y sus validaciones;
- los mensajes que muestra;
- las reglas de negocio que aplica.

**Qué no cubre:**
- Las reglas de negocio en detalle: están en el documento funcional (RN-xx), que es la fuente de verdad.
- Las decisiones técnicas: están en el documento de arquitectura.

Si este documento y el funcional se contradicen, **manda el funcional**.

### 1.1 Cómo leer las capturas
Las capturas son del prototipo en un teléfono de 390 px de ancho, en modo claro y con datos de ejemplo. Hay tres elementos que **existen solo en el prototipo y no van al MVP**:

| Elemento del prototipo | Para qué está | En el MVP |
|---|---|---|
| Chip **"Hoy · dd/mm ▾"** (arriba a la derecha) | Simular el paso de los días. | No existe: la app usa la fecha del teléfono. |
| Etiqueta **"PRUEBA"** y el subtítulo "Prueba · fecha simulada" | Marcar que es un prototipo. | No existe. |
| Botón **"Borrar todo y empezar de cero"** (dentro del chip de fecha) | Repetir la prueba desde cero. | No existe. |

---

## 2. Lineamientos de interfaz

### 2.1 Plataforma y estructura general
- **App mobile vertical**, con una sola columna y uso con una mano.
- **Encabezado** con el nombre del período (RN-45), el día del período y el acceso al fin estimado. Está en Hoy y en Historial; Movimientos y Fijos todavía tienen solo su título (pendiente del plan de construcción).
- **Barra inferior con cuatro pestañas:** Hoy · Movimientos · Fijos · Historial.
- **Formularios en hojas inferiores** (*bottom sheets*) que se abren sobre la pantalla actual y se cierran tocando afuera, deslizando o con el botón Atrás. En las hojas largas del cierre (P11 y P13), deslizar el contenido lo desplaza y no mueve la hoja. Hay una sola hoja a la vez: un doble clic no abre dos.
- Cuando no hay un período abierto, **la barra de pestañas se oculta** y la app queda bloqueada en una pantalla de decisión (RN-43, RN-44).

### 2.2 Paleta
Fondo verde claro y naranja terracota sobrio para los elementos que se pueden tocar. Los colores del semáforo son independientes del color de marca.

| Token | Claro | Oscuro | Uso |
|---|---|---|---|
| `app` | `#EAF4E7` | `#111B12` | Fondo de la app |
| `surface` | `#FBFDF9` | `#18251A` | Tarjetas, listas, hojas |
| `ink` | `#1D2A1E` | `#E5EFE2` | Texto principal |
| `muted` | `#5A6B5B` | `#9AAE99` | Texto secundario |
| `brand` | `#A9501A` | `#E3935A` | Botón primario, pestaña activa, enlaces, chip elegido |
| `ok` | `#2E7639` | `#6CC97A` | Semáforo verde ("En ritmo") |
| `warn` | `#876500` | `#DDBE4E` | Semáforo amarillo ("Al límite"), avisos de atención |
| `bad` | `#AE2447` | `#EF859C` | Semáforo rojo ("Te pasaste"), alertas, acciones destructivas |
| `mensaje-fondo` | `#333333` | `#333333` | Banda del mensaje temporal |
| `mensaje-texto` | `#F2F2F2` | `#F2F2F2` | Texto del mensaje temporal |
| `mensaje-accion` | `#E3935A` | `#E3935A` | "Deshacer" en el mensaje temporal |

La app tiene que soportar **modo claro y oscuro**, según la configuración del teléfono.

### 2.3 Tipografía
| Rol | Fuente | Uso |
|---|---|---|
| Display | Bricolage Grotesque (700) | Monto principal, títulos de pantalla y de hojas, montos en formularios |
| Texto | Figtree (400–700) | Todo lo demás |

Los montos usan **números tabulares** para que queden alineados en columnas.

### 2.4 Componentes
| Componente | Aspecto | Dónde se usa |
|---|---|---|
| **Botón primario** | Fondo naranja; texto blanco en claro y casi negro (`#111B12`) en oscuro | Acción principal: "Guardar", "+ Gasto", "Iniciar período", "Nuevo período" |
| **Botón secundario** | Fondo verde suave con borde | "+ Ingreso", "Agregar gasto fijo", "Cerrar período" (fuera del cierre) |
| **Botón destructivo** | Fondo rosado, texto carmesí | "Eliminar", confirmación final de "Cerrar período" |
| **Aviso informativo** | Banda naranja suave con ícono (!) | Avisos de carga inicial (RN-41) |
| **Aviso de atención** | Banda amarilla: texto `warn` sobre un fondo del mismo color al 10 % | "Pasó el fin estimado", fijos sin monto real al cerrar |
| **Alerta** | Banda carmesí | Disponible negativo, advertencia de cierre |
| **Píldora de semáforo** | Texto y fondo del color del estado; el fondo, al 10 % para que el texto llegue a un contraste de 4,5 en claro | "En ritmo", "Al límite", "Te pasaste"; las tres cantidades del Historial |
| **Chips de categoría** | Píldoras; la elegida en naranja, con el mismo color de texto que el botón primario | Formularios de gasto y de fijo |
| **Autocompletado** | Lista debajo del campo, con cantidad de usos y la opción "Usar «texto»" | Campo Concepto |
| **Mensaje temporal (toast)** | Banda oscura abajo, en claro y en oscuro, con borde fino y texto claro; desaparece sola; algunos con "Deshacer", en naranja claro | Confirmación de acciones |

### 2.5 Formatos
| Dato | Formato | Ejemplo |
|---|---|---|
| Moneda | Pesos con separador de miles y sin decimales al mostrar (RN-24) | `$ 29.296`, `-$ 1.575` |
| Fecha corta | dd/mm | `12/11` |
| Fecha con día | Día abreviado + dd/mm | `jue 12/11` |
| Carga de montos | Teclado decimal. Acepta `2.800.000`, `2800000` o `12500,50` | — |

---

## 3. Mapa de navegación

```mermaid
stateDiagram-v2
  [*] --> PrimerUso: primera apertura
  PrimerUso --> App: Iniciar período
  state App {
    [*] --> Hoy
    Hoy --> Movimientos
    Movimientos --> Fijos
    Fijos --> Historial
    Historial --> Hoy
  }
  App --> Cierre: Cerrar período (Hoy o Historial)
  Cierre --> App: cancelar
  Cierre --> PostCierre: confirmar
  PostCierre --> App: Nuevo período
  PostCierre --> App: Reiniciar período
```

**Hojas inferiores que se abren desde cada pantalla**

| Desde | Hoja |
|---|---|
| Hoy | Nuevo ingreso · Nuevo gasto · Editar gasto · Cómo se calcula · Cerrar período |
| Encabezado (cualquier pestaña; por ahora, Hoy e Historial) | Fin estimado |
| Movimientos | Editar gasto · Nuevo ingreso · Editar ingreso |
| Fijos | Editar fijo · Nuevo gasto fijo |
| Historial | Cerrar período · Detalle de un período cerrado |

---

## 4. Pantallas

### P01 — Primer uso
<img src="img/diseno-funcional/01-primer-uso.png" width="300" alt="Pantalla de primer uso con el botón Iniciar período">

| | |
|---|---|
| **Propósito** | Iniciar el primer período. Es la única acción posible (RN-43). |
| **Cuándo aparece** | En la primera apertura de la app, cuando todavía no existe ningún período. |
| **Contenido** | Saludo, título "Empezá tu primer período" y un texto que explica: que el período empieza hoy, hasta qué fecha se reparte el presupuesto (fin estimado propuesto, RN-42) y que el período termina cuando el usuario lo cierra. |
| **Acciones** | **Iniciar período** (primario): crea el período con inicio hoy, fin estimado por defecto y los fijos de la plantilla, que la primera vez está vacía. Después lleva a Hoy. |
| **Restricciones** | No hay barra de pestañas ni otra forma de navegar. |
| **Mensaje** | "Período del dd/mm al dd/mm iniciado." |

---

### P02 — Hoy (panel principal)
| Período recién iniciado | Uso diario | Pasó el fin estimado |
|---|---|---|
| <img src="img/diseno-funcional/02-hoy-periodo-nuevo.png" width="240" alt="Hoy con avisos de carga inicial"> | <img src="img/diseno-funcional/05-hoy.png" width="240" alt="Hoy con datos"> | <img src="img/diseno-funcional/20-aviso-fin-estimado.png" width="240" alt="Hoy con aviso de fin estimado vencido"> |

**Propósito:** responder "¿cuánto puedo gastar hoy?" y dar acceso rápido a la carga (F07).

**Contenido, de arriba hacia abajo**
1. **Encabezado:** "Período del dd/mm al dd/mm" (RN-45), "Día N" y el enlace **"Fin estimado dd/mm ✎"**, que abre P12.
2. **Accesos directos:** **+ Ingreso** (secundario) y **+ Gasto** (primario).
3. **Avisos y alertas**, en este orden (F07, RN-41, RN-22, RN-42):
   - "Cargá tus ingresos del mes…", si el período no tiene ingresos. Al tocarlo se abre P04. Si ya hay ingresos y el disponible del período es negativo, en su lugar aparece la alerta "Disponible negativo" con su causa. La alerta aparece en el mismo momento en que se carga el gasto que deja el período sin plata (RN-22, visión v1.8).
   - "Cargá tus gastos fijos del mes…", si el período no tiene fijos. Al tocarlo se va a Fijos.
   - "Pasó el fin estimado (dd/mm)…", si hoy es posterior al fin estimado. Al tocarlo se abre P12. El último día todavía no lo muestra.
4. **Tarjeta principal** (se puede tocar; abre P03):
   - etiqueta "Hoy podés gastar" y píldora de semáforo (RN-21);
   - **monto principal** en el color del semáforo, que puede ser negativo (RN-22);
   - barra de progreso con lo gastado hoy sobre el presupuesto de hoy;
   - "Gastaste $X", o "Te pasaste $X" si el saldo es negativo, y "Presupuesto de hoy $Y";
   - enlace "Ver cómo se calcula ›".
5. **Disponible del período** y **Días restantes** ("N (hasta el dd/mm, incluye hoy)"; con el fin estimado vencido, "1 (solo hoy)").
6. **Últimos días:** hasta 7 cuadrados con el número del día y el color de su semáforo. El de hoy tiene borde. El enlace "Historial ›" lleva a P10.
7. **Gastos de hoy:** total del día y lista de gastos (concepto, o categoría si no hay concepto, y monto). Tocar un gasto abre P05 en modo edición.
8. **Cerrar período** (secundario): abre P13. Se muestra siempre, también sin ingresos (F09).

**Estados vacíos**
- Sin ingresos: **la tarjeta principal y los "Últimos días" no se muestran** (O3). Se ven el encabezado, los accesos directos, el aviso "Cargá tus ingresos del mes", el disponible del período, los días restantes y los gastos de hoy, para poder corregirlos. La tarjeta y los últimos días aparecen con el primer ingreso, también en un período que empezó con arrastre: mientras tanto, el arrastre se ve en el disponible del período. Si es negativo, va solo el aviso de ingresos, sin la alerta (RN-41).
- Sin gastos hoy: "Todavía no cargaste gastos hoy. Usá «+ Gasto»."

---

### P03 — Cómo se calcula hoy (hoja)
<img src="img/diseno-funcional/06-desglose.png" width="300" alt="Desglose del cálculo del día">

| | |
|---|---|
| **Propósito** | Explicar el número principal paso a paso (principio P3, RN-19). |
| **Contenido** | Arrastre del período anterior **+** Ingresos hasta hoy **−** Gastos fijos comprometidos **−** Gastos de días anteriores **=** Disponible al empezar el día **÷** Días hasta el fin estimado (dd/mm, incluye hoy) **=** Presupuesto de hoy **−** Gastado hoy **=** Hoy podés gastar (en el color del semáforo). Al pie, una nota explica cómo cuentan los fijos (estimado o real) y que lo que sobra o falta se reparte entre los días que quedan. Con el fin estimado vencido, la línea de los días dice "Días restantes (solo hoy)". |
| **Acciones** | **Entendido**: cierra la hoja. |

---

### P04 — Nuevo ingreso / Editar ingreso (hoja)
<img src="img/diseno-funcional/04-nuevo-ingreso.png" width="300" alt="Formulario de nuevo ingreso">

| Campo | Obligatorio | Comportamiento |
|---|---|---|
| Monto | Sí | Teclado decimal y foco automático al abrir. Debe ser > 0 (RN-14). |
| Concepto | Sí | Autocompletado del catálogo de **ingresos** (RN-35 a RN-37), igual que en P05 (puntos 1, 2, 4 y 5), pero sin categoría. |
| Fecha | Sí | Por defecto hoy. Rango permitido: del inicio del período a hoy (RN-03, RN-04). |

- **Nota fija:** "Suma al disponible desde esta fecha. No cambia el presupuesto de los días anteriores."
- **Acciones:** **Guardar ingreso**. En edición: **Guardar cambios** y **Eliminar** (con un diálogo nativo de confirmación y "Deshacer" en el mensaje, RN-31).
- **Mensajes:** "Ingreso de $X guardado" · "Ingreso actualizado" · "Ingreso eliminado [Deshacer]".

---

### P05 — Nuevo gasto / Editar gasto (hoja)
| Sugerencias al escribir | Categoría propuesta | Concepto nuevo |
|---|---|---|
| <img src="img/diseno-funcional/07-nuevo-gasto-sugerencias.png" width="240" alt="Autocompletado de concepto"> | <img src="img/diseno-funcional/08-nuevo-gasto-categoria-sugerida.png" width="240" alt="Categoría propuesta según el concepto"> | <img src="img/diseno-funcional/09-nuevo-gasto-concepto-nuevo.png" width="240" alt="Opción Usar concepto nuevo"> |

**Propósito:** cargar un gasto en menos de 5 segundos (F05).

| Campo | Obligatorio | Comportamiento |
|---|---|---|
| Monto | Sí | Primer campo, con foco automático. Debe ser > 0 (RN-15). |
| Concepto | No (D8) | Autocompletado del catálogo de **gastos**, ver detalle abajo. |
| Categoría | Sí | 8 chips de la lista cerrada (RN-32). Por defecto "Otros". |
| Fecha | Sí | Por defecto hoy. Rango: del inicio del período a hoy. |

**Comportamiento del autocompletado** (RN-34 a RN-37, F11)
1. Desde el primer carácter muestra hasta 5 conceptos que **contienen** el texto. Primero aparecen los que **empiezan** con él y, dentro de cada grupo, los más usados. Cada sugerencia muestra su cantidad de usos en todos los períodos ("1 uso", "N usos" o "0 usos" si ya no lo usa ningún movimiento, RN-36, RN-38).
2. Si el texto no coincide con ningún concepto existente, la lista agrega al final **"Usar «texto»" · concepto nuevo**. Al compararlos se ignoran mayúsculas, tildes y espacios; la ñ se conserva (RN-34). Por ejemplo, "piz" ofrece "Pizza" y también «Usar «piz»», porque no son el mismo concepto.
3. Al elegir un concepto existente, **la categoría se precompleta** con la última que se usó con ese concepto (RN-16). En el ejemplo: "Uber" → Transporte. Al elegir «Usar «texto»», pasa a "Otros". Las dos cosas pasan aunque antes se haya elegido otra categoría a mano; después se puede cambiar. Borrar el concepto no cambia la categoría.
4. Un concepto nuevo se guarda en el catálogo **recién al guardar el gasto**, también en la edición. Si se cancela, no queda registrado. Guardar con el texto escrito, sin tocar «Usar «texto»», equivale a usarlo; si el texto coincide con uno existente, se guarda con su escritura original (RN-37).
5. La lista va debajo del campo, dentro de la hoja, y corre hacia abajo lo que sigue (las categorías). Se cierra al elegir una opción o al salir del campo.

- **Acciones:** **Guardar gasto**. En edición: **Guardar cambios** y **Eliminar** (diálogo nativo de confirmación y "Deshacer").
- **Mensajes:** "Gasto de $X guardado" · "Gasto actualizado" · "Gasto eliminado [Deshacer]".
- **Efecto:** el panel Hoy se recalcula al instante. Si el gasto es de un día anterior, también se recalcula el histórico (RN-17).

---

### P06 — Movimientos
| Gastos | Ingresos |
|---|---|
| <img src="img/diseno-funcional/10-movimientos-gastos.png" width="260" alt="Lista de gastos agrupados por día"> | <img src="img/diseno-funcional/11-movimientos-ingresos.png" width="260" alt="Lista de ingresos"> |

| | |
|---|---|
| **Propósito** | Consultar y corregir lo cargado en el período. |
| **Selector** | Dos opciones: **Gastos** e **Ingresos**. |
| **Gastos** | Total gastado en el período. Gastos agrupados por día, del más reciente al más antiguo, con el total de cada día. Tocar un gasto abre P05 en edición. |
| **Ingresos** | Botón **Agregar ingreso**, total de ingresos del período y lista por fecha. Tocar un ingreso abre P04 en edición. Si el período tiene arrastre, se aclara debajo: "Además, este período arrancó con $X de arrastre del período anterior." Si es negativo, el monto lleva el signo ("-$ 1.500"). Se ve aunque todavía no haya ingresos, y no se suma al total de ingresos. |
| **Estados vacíos** | "Todavía no hay gastos en este período." · "Todavía no cargaste ingresos." |

---

### P07 — Fijos
| Sin fijos (aviso de carga inicial) | Con fijos |
|---|---|
| <img src="img/diseno-funcional/03-fijos-vacio.png" width="260" alt="Fijos vacío con aviso"> | <img src="img/diseno-funcional/12-fijos.png" width="260" alt="Listado de fijos con estimado y real"> |

**Propósito:** ver y administrar los compromisos del período con la misma lógica que la planilla (F03, D9).

**Contenido**
- **Aviso** "Cargá tus gastos fijos del mes…", solo si el período no tiene ningún fijo, ni siquiera omitido (RN-41). Al tocarlo se abre P09.
- **Tabla** con las columnas **Concepto** (con la categoría debajo) · **Estimado** · **Real**, en el orden en que se cargaron los fijos. Un concepto largo se parte en varias líneas y los montos quedan alineados. Tocar un fijo abre P08:
  - Real vacío: se muestra "—" y cuenta el estimado.
  - Real cargado: se muestra el monto y cuenta el real desde la fecha de pago (RN-12).
  - Omitido: el estimado aparece tachado, Real dice "Omitido" y no cuenta.
- **Estado vacío:** "Todavía no hay gastos fijos.", con el total y la nota en $ 0.
- **Fila Total:** suma de los estimados de los fijos no omitidos y suma de los reales cargados.
- **Nota:** "Hoy se descuentan $X del disponible: el monto real de los fijos que ya cargaste y el estimado del resto. Tocá un fijo para cargar su monto real.", con el monto comprometido de hoy (RN-13).
- Botón **Agregar gasto fijo**, que abre P09.

**No se muestran** estados, agrupaciones ni vencimientos (RN-23 eliminada).

---

### P08 — Editar fijo (hoja)
<img src="img/diseno-funcional/13-editar-fijo.png" width="300" alt="Edición de un gasto fijo">

**Título:** el concepto, con la categoría debajo. Ninguno de los dos se edita.

| Campo | Comportamiento |
|---|---|
| Monto estimado | Editable, debe ser ≥ 0 (RN-11). Se puede cambiar con el fijo sin pagar, pagado u omitido. No cambia la plantilla. |
| Monto real | Vacío ("Sin cargar") mientras no se pagó. **Cargarlo equivale a pagar** el fijo y **borrarlo lo vuelve a pendiente** (RN-10). Debe ser > 0. |
| Fecha de pago | Por defecto hoy. Rango: del inicio del período a hoy (RN-03, RN-04). Puede ser anterior a la fecha de alta del fijo. Solo se usa con el monto real cargado: sin él, una fecha vacía no impide guardar. |

- **Nota fija:** "Mientras no cargues el monto real, se descuenta el estimado. Si borrás el monto real, vuelve a contar el estimado."
- **Montos:** se formatean con separador de miles mientras se escriben (O2).
- **Errores:** cada uno aparece debajo de su campo (§6.2), la hoja no se cierra y no se guarda ningún cambio. El error se va al corregir el campo.
- **Acciones:**
  - **Guardar** (primario): guarda el estimado y el pago juntos.
  - **Omitir este mes**: el fijo deja de contar, con "Deshacer" en el mensaje. Solo aparece si el fijo no tiene un monto real guardado: para omitir uno pagado, primero se borra el monto real y se guarda (RN-09).
  - **Incluir este mes**: reemplaza a "Omitir este mes" si el fijo está omitido. En ese caso la hoja oculta el monto real, la fecha de pago y la nota fija; el estimado se sigue pudiendo editar.
  - **"Deshacer"** solo vuelve a incluir un fijo que sigue omitido. Si mientras se ve el mensaje el fijo se incluyó y se pagó, tocarlo no hace nada, no borra el pago y no muestra ningún mensaje.
- **Mensajes:**
  - "<Concepto>: $X menos de lo estimado, que vuelven a tu disponible."
  - "<Concepto>: $X más de lo estimado."
  - "<Concepto> guardado.", si el real es igual al estimado o no hay monto real.
  - "<Concepto> omitido. Se liberan $X. [Deshacer]", donde $X es lo que el fijo descontaba hoy.
  - "<Concepto> vuelve a contar este mes."

---

### P09 — Nuevo gasto fijo (hoja)
<img src="img/diseno-funcional/14-nuevo-fijo.png" width="300" alt="Formulario de nuevo gasto fijo">

| Campo | Obligatorio | Comportamiento |
|---|---|---|
| Concepto | Sí | Autocompletado del catálogo de **gastos**, igual que en P05 (puntos 1, 2, 4 y 5). Texto de ejemplo: "Por ejemplo Internet". La categoría que propone se explica abajo. |
| Monto estimado | Sí | ≥ 0 (RN-11). Se formatea mientras se escribe (O2). |
| Categoría | Sí | 8 chips de la lista cerrada (RN-32, RN-33). Por defecto "Hogar". |
| "Agregarlo también a la plantilla, para que aparezca en los próximos meses" | — | Casilla tildada por defecto. Si queda tildada, el fijo se copia en los próximos períodos (RN-07). Si la plantilla ya tiene un concepto equivalente, no se duplica: se actualizan su estimado y su categoría. |

**Categoría propuesta** (visión v1.10, RN-16)
1. Al elegir una sugerencia, la categoría pasa a la del **fijo más reciente** con ese concepto, de cualquier período. Si no hay ninguno, a la del último **gasto variable** con ese concepto. Reemplaza a la que se haya elegido a mano; después se puede cambiar.
2. Si el concepto no tiene historial ("0 usos"), la categoría queda como estaba: "Hogar" o la elegida a mano.
3. **«Usar «texto»»** tampoco cambia la categoría. Es distinto de P05, donde pasa a "Otros".

- **Fecha de alta:** hoy (RN-08). El fijo empieza a contar desde hoy.
- **Conceptos repetidos:** se permiten dos fijos con el mismo concepto en un período, por ejemplo dos cuotas.
- **Acción:** **Agregar gasto fijo** (primario). Los errores aparecen debajo de su campo (§6.2) y la hoja no se cierra.
- **Mensaje:** "<Concepto> agregado a los fijos".

---

### P10 — Historial
<img src="img/diseno-funcional/15-historial.png" width="300" alt="Historial día por día y períodos cerrados">

| | |
|---|---|
| **Propósito** | Ver cómo viene el período día por día y consultar los períodos anteriores (F08). |
| **Encabezado** | El mismo de Hoy, con el enlace al fin estimado (P12). |
| **Resumen** | Tarjeta "Día por día" con tres píldoras: N en ritmo · N al límite · N excedidos ("1 excedido" en singular). En 360 px ocupan dos renglones. |
| **Nota** | "Presupuesto del día = disponible al empezar el día ÷ días restantes. Si corregís un gasto, todo se recalcula." |
| **Tabla** | Una fila por día, desde hoy hasta el inicio del período, incluidos los días sin gastos. Columnas: Día · Presup. · Gasto · Saldo, con un punto de color del semáforo. El saldo va en el color del estado, que también se lee como texto con un lector de pantalla. En pantallas de menos de 400 px la letra es de 12 px, para que entren montos de 8 cifras con signo. |
| **Sin ingresos** | La tabla se ve igual. Sin fijos ni arrastre, el presupuesto es $ 0 y los días sin gastos salen "al límite" (RN-21). Con fijos o arrastre, el presupuesto sale de esa cuenta (RN-19): si da negativo, el día va en rojo y cuenta como excedido, aunque no tenga gastos. Es lo habitual en un período nuevo con fijos de la plantilla, hasta que se cargan los ingresos. El enlace "Historial ›" de Hoy no aparece, porque está con los "Últimos días". |
| **Acciones** | **Cerrar período** (secundario, debajo de la tabla; abre P13). En la lista **Períodos cerrados**, tocar uno abre P11. |
| **Períodos cerrados** | Título con la cantidad a la derecha y una fila por período, del último que se cerró al primero, aunque haya dos con la misma fecha (RN-44). Cada fila: nombre del período (RN-45), "Saldo arrastrado" o "Saldo descartado", y resultado en verde o carmesí (cero, en verde). El nombre puede ocupar dos renglones; el monto va siempre en uno. Sin períodos cerrados, la sección no aparece. |

---

### P11 — Detalle de un período cerrado (hoja)
<img src="img/diseno-funcional/16-periodo-cerrado.png" width="300" alt="Detalle de un período cerrado">

Solo lectura (RN-05). Muestra el nombre del período, el resultado (en verde o carmesí), la decisión sobre el saldo ("Arrastrado al período siguiente" o "Descartado"), el texto "Período cerrado, solo lectura.", el resumen del semáforo y la tabla día por día, desde la fecha de cierre hasta el inicio. La única acción es **Cerrar**.

- El último saldo de la tabla puede no coincidir con el resultado (RN-28, visión v1.12).
- El margen lateral es de 16 px, y no de 20 como en las demás hojas, para que la tabla entre con montos de 8 cifras en 360 px.

---

### P12 — Fin estimado (hoja)
<img src="img/diseno-funcional/17-fin-estimado.png" width="300" alt="Edición del fin estimado">

| | |
|---|---|
| **Propósito** | Cambiar la fecha hasta la que se reparte el presupuesto (RN-42). |
| **Acceso** | Enlace "Fin estimado dd/mm ✎" del encabezado, o el aviso "Pasó el fin estimado". |
| **Título y campo** | "Fin estimado del período". Campo **Fecha** con el fin estimado actual, aunque ya haya pasado; el mínimo es hoy y no hay máximo. |
| **Texto** | "Es la fecha hasta la que te tiene que alcanzar la plata, por ejemplo el día antes de cobrar. Solo se usa para repartir el presupuesto diario: el período termina cuando lo cerrás." |
| **Validación** | La fecha tiene que ser hoy o posterior: "Elegí una fecha desde hoy, dd/mm, en adelante.", debajo del campo. Una fecha vacía o incompleta muestra el mismo error. "Hoy" es el día en que se toca Guardar, aunque la hoja se haya abierto antes. Guardar la misma fecha, si todavía no pasó, se acepta con el mensaje de siempre. |
| **Efecto** | Se recalculan el presupuesto y todo el histórico (RN-17), y cambia el nombre del período (RN-45). Mensaje: "El presupuesto ahora se reparte hasta el dd/mm." |

---

### P13 — Cerrar período (hoja)
<img src="img/diseno-funcional/18-cierre.png" width="300" alt="Hoja de cierre con advertencia, resumen y confirmación">

**Propósito:** cerrar el período de forma consciente (F09, RN-26 a RN-28).

**Título:** "Cerrar el período del dd/mm al dd/mm", con el fin estimado: mientras se ve la hoja, el período sigue abierto (RN-45).

**Contenido, de arriba hacia abajo**

1. **Advertencia (alerta carmesí):** "Cuidado: cerrar no es un paso de todos los días. Cerrá el período cuando termina tu mes, por ejemplo al cobrar. Después no vas a poder cargar movimientos hasta que elijas «Nuevo período» o «Reiniciar»."
2. "El período va del dd/mm a hoy, dd/mm."
3. **Resumen:** Arrastre inicial + Ingresos − Gastos fijos (comprometido, con el estimado entre paréntesis) − Gastos variables = **Resultado** (en verde o carmesí; cero, en verde).
4. **Gastos variables por categoría:** barras horizontales ordenadas de mayor a menor. Solo aparecen las categorías con gastos; sin gastos variables, la sección no se muestra.
5. **Si hay fijos sin monto real** (aviso amarillo): la lista de esos fijos, la casilla obligatoria "Cerrar esos fijos con su monto estimado ($X)" y el botón **Resolver en Fijos** (RN-27), que cierra la hoja y va a Fijos, donde se puede cargar el monto real u omitir el fijo. Lo elegido en la hoja no se conserva: al volver a abrirla, empieza de cero. Con un solo fijo, los textos van en singular: "1 fijo no tiene monto real" y "Cerrar ese fijo con su monto estimado ($X)".
6. **¿Qué hacemos con el resultado?** Dos opciones; por defecto, la primera:
   - **Pasarlo al período siguiente:** "$X se suman (o se restan) al disponible del próximo período." Con resultado cero: "No cambia el disponible del próximo período."
   - **Descartarlo:** "El período siguiente empieza desde cero."
7. **Casilla obligatoria:** "Sí, quiero cerrar el período del dd/mm al dd/mm.", con el fin estimado, como el título.
8. Botón **Cerrar período** (destructivo).

**Validaciones**
- Se muestra un error por vez, debajo de su casilla, y se va al marcarla.
- Sin la casilla de fijos (si corresponde): "Cargá el monto real de esos fijos o confirmá que se cierren con el estimado." Con uno solo: "Cargá el monto real de ese fijo o confirmá que se cierre con el estimado."
- Sin la casilla de confirmación: "Marcá la confirmación para cerrar el período."

**Efecto:** el período se cierra con fecha de hoy y se guardan el resultado y la decisión. "Hoy" es el día en que se toca el botón, aunque la hoja se haya abierto antes. Si quedaba a la vista un mensaje con "Deshacer", desaparece y ya no se puede usar, tampoco si después se reinicia el período. Se muestra P14.

---

### P14 — Después del cierre (pantalla bloqueante)
<img src="img/diseno-funcional/19-post-cierre.png" width="300" alt="Pantalla posterior al cierre con Nuevo período y Reiniciar período">

| | |
|---|---|
| **Propósito** | Decidir cómo seguir. No se puede usar la app hasta elegir (RN-44). |
| **Contenido** | "Cerraste el período del dd/mm al dd/mm", con la fecha de cierre; el resultado en grande (en verde o carmesí) y "Resultado del período. Elegiste pasarlo al período siguiente [o descartarlo]. Para seguir usando la app, elegí una opción." |
| **Nuevo período** (tarjeta primaria) | "Empieza hoy, dd/mm, con los fijos de tu plantilla [y $X de arrastre]." El arrastre se nombra solo si no es cero; si es negativo, lleva el signo. Crea el período y lleva a Hoy. |
| **Reiniciar período** (tarjeta secundaria) | "Lo reabre tal como estaba, por si lo cerraste por error. Se descarta lo que elegiste sobre el saldo." Reabre el período con todos sus movimientos. |
| **Restricciones** | Sin pestañas. Recargar, tocar Atrás o escribir otra dirección vuelve a esta pantalla. Solo se puede reiniciar el último período cerrado, y solo desde esta pantalla. |
| **Mensajes** | "Período del dd/mm al dd/mm iniciado." · "Período reabierto: período del dd/mm al dd/mm." |

---

## 5. Flujos principales

### 5.1 Primer uso
1. P01 → **Iniciar período**.
2. P02 muestra los avisos de ingresos y de fijos.
3. Aviso de ingresos (o **+ Ingreso**) → P04 → se carga el sueldo → el aviso desaparece.
4. Aviso de fijos → Fijos (P07) → **Agregar gasto fijo** (P09), una vez por cada fijo, dejando tildada la plantilla → el aviso desaparece.
5. Opcional: se ajusta el **fin estimado** al día antes del próximo cobro (P12).
6. Hoy ya muestra cuánto se puede gastar.

### 5.2 Uso diario
1. Se abre la app en **Hoy** y se ve "Hoy podés gastar".
2. **+ Gasto** → monto → concepto (con autocompletado) → la categoría se propone sola → **Guardar gasto**.
3. El panel se actualiza. Si el monto queda en rojo, el presupuesto de los días siguientes baja (RN-19).

### 5.3 Pago de un gasto fijo
1. **Fijos** → se toca el fijo → se carga el **monto real** (y la fecha, si no es hoy) → **Guardar**.
2. Si pagó menos de lo estimado, la diferencia vuelve al disponible y el mensaje lo dice.

### 5.4 Fin de mes y cierre
1. Llega el cobro (o pasa el fin estimado y aparece el aviso).
2. **Cerrar período** (Hoy o Historial) → P13: se lee la advertencia, se revisa el resumen, se resuelven los fijos sin monto real y se elige qué hacer con el saldo → se confirma → **Cerrar período**.
3. P14 → **Nuevo período**.
4. El período nuevo arranca hoy con los fijos de la plantilla, el arrastre si se eligió, y el aviso de ingresos.

### 5.5 Cierre por error
P14 → **Reiniciar período** → el período vuelve con todos sus datos y se sigue usando normalmente.

---

## 6. Catálogo de mensajes

### 6.1 Avisos y alertas en pantalla
| Situación | Tipo | Texto | Al tocar |
|---|---|---|---|
| Período sin ingresos | Informativo | **Cargá tus ingresos del mes.** Con eso calculamos cuánto podés gastar por día. | Abre P04 |
| Período sin fijos | Informativo | **Cargá tus gastos fijos del mes.** Alquiler, servicios, tarjeta: se descuentan antes de calcular cuánto podés gastar por día. | Hoy: va a Fijos · Fijos: abre P09 |
| Disponible del período < 0 por los fijos | Alerta | **Disponible negativo.** Tus gastos fijos superan tus ingresos. | — |
| Disponible del período < 0 por el ritmo de gasto (aparece en el momento, con el gasto de hoy incluido) | Alerta | **Disponible negativo.** Superaste el ritmo de gasto del período. | — |
| Hoy > fin estimado | Atención | **Pasó el fin estimado (dd/mm).** Todo el disponible queda para hoy. Cerrá el período o cambiá la fecha. | Abre P12 |
| Al cerrar | Alerta | **Cuidado: cerrar no es un paso de todos los días.** … | — |
| Al cerrar con fijos sin real | Atención | **N fijos no tienen monto real** (lista). Podés cargarlo o cerrar con el estimado. Con uno: **1 fijo no tiene monto real** (nombre). … | — |

### 6.2 Errores de validación
| Situación | Texto |
|---|---|
| Monto vacío o ≤ 0 (gasto, ingreso) | Ingresá un monto mayor a cero. |
| Fecha fuera de rango | La fecha tiene que estar entre el dd/mm y el dd/mm. |
| Ingreso sin concepto | Escribí un concepto, por ejemplo «Sueldo». |
| Concepto de más de 40 caracteres (RN-39) | El concepto puede tener hasta 40 caracteres. El campo no deja escribir más, así que en la práctica no aparece. |
| Fijo sin concepto | Escribí un concepto para el gasto fijo. |
| Estimado inválido | Vacío: Ingresá el monto estimado (puede ser cero). · Negativo: Ingresá un monto estimado válido (puede ser cero). El campo no deja escribir el signo menos, así que en la práctica el segundo no aparece. |
| Real ≤ 0 | El monto real tiene que ser mayor a cero. |
| Fecha de pago fuera de rango | La fecha de pago tiene que estar entre el dd/mm y el dd/mm. |
| Cierre con fijos sin resolver | Cargá el monto real de esos fijos o confirmá que se cierren con el estimado. · Con uno solo: Cargá el monto real de ese fijo o confirmá que se cierre con el estimado. |
| Cierre sin confirmar | Marcá la confirmación para cerrar el período. |
| Fin estimado en el pasado, vacío o incompleto | Elegí una fecha desde hoy, dd/mm, en adelante. |
| Fin estimado de un período cerrado (RN-05) | El período está cerrado: no se puede cambiar el fin estimado. P14 bloquea la app, así que en la práctica no aparece. |

### 6.3 Etiquetas del semáforo (RN-21)
| Estado | Etiqueta | Condición |
|---|---|---|
| Verde | En ritmo | Saldo ≥ 20 % del presupuesto del día |
| Amarillo | Al límite | 0 ≤ saldo < 20 % del presupuesto, o presupuesto ≤ 0 |
| Rojo | Te pasaste | Saldo < 0 |

---

## 7. Trazabilidad pantalla → funcionalidad → reglas

| Pantalla | Funcionalidades | Reglas principales |
|---|---|---|
| P01 Primer uso | F01 | RN-01, RN-42, RN-43 |
| P02 Hoy | F07, F09 (acceso) | RN-18 a RN-22, RN-26, RN-41, RN-42, RN-45 |
| P03 Cómo se calcula | F07 | RN-18 a RN-20, RN-25 (arrastre) |
| P04 Ingreso | F04, F11 | RN-03, RN-04, RN-14, RN-29, RN-31, RN-34 a RN-39 |
| P05 Gasto | F05, F06, F11 | RN-15, RN-16, RN-17, RN-29, RN-31, RN-32 a RN-39 |
| P06 Movimientos | F04, F05 | RN-25 (arrastre informado) |
| P07 Fijos | F02, F03 | RN-12, RN-13, RN-41 |
| P08 Editar fijo | F03 | RN-03, RN-04, RN-09 a RN-12 |
| P09 Nuevo fijo | F02, F03, F11 | RN-07, RN-08, RN-11, RN-16 (categoría propuesta), RN-29, RN-32 a RN-39 |
| P10 Historial | F01 (consulta), F08, F09 (acceso) | RN-17, RN-19, RN-21, RN-26, RN-28, RN-45 |
| P11 Período cerrado | F01, F08 | RN-05, RN-19, RN-21, RN-28, RN-45 |
| P12 Fin estimado | F01 | RN-42, RN-45 |
| P13 Cerrar período | F09 | RN-12, RN-26, RN-27, RN-28, RN-45 |
| P14 Después del cierre | F01, F09 | RN-25, RN-28, RN-44, RN-45 |

---

## 8. Del prototipo al MVP

### 8.1 Diferencias esperables
| Tema | Prototipo | MVP |
|---|---|---|
| Fecha de hoy | Simulada con el chip | Fecha del teléfono (puerto `Reloj`) |
| Guardado | Almacenamiento del navegador | SQLite en el dispositivo (ver arquitectura) |
| Cerrar hojas | Tocar afuera o la tecla Esc | Tocar afuera, deslizar hacia abajo o botón Atrás de Android |
| Confirmar eliminación | Doble toque en "Eliminar" | **Diálogo nativo** "¿Eliminar este movimiento?" con **Cancelar** y **Eliminar** (destructivo). Después, el mensaje con "Deshacer" (RN-31). |
| Teclado | El del navegador | Teclado numérico nativo para montos y selector de fecha nativo |
| Modo oscuro | Implementado con los tokens | Igual, siguiendo la configuración del sistema |

### 8.2 Observaciones de la revisión del prototipo
| # | Observación | Propuesta para el MVP |
|---|---|---|
| O1 | Cuando el contenido no entraba en la pantalla, las listas se comprimían en vez de desplazarse (por ejemplo, el último fijo cortado). | **Corregido** en el prototipo (versión 9). Hay que cubrirlo con un test de interfaz. |
| O2 | En "Editar fijo", el monto estimado se muestra sin separador de miles ("12000"). | **Resuelta:** los montos de los campos se formatean mientras se escriben, en los ingresos (iteración 1), los gastos (2) y los fijos (4). |
| O3 | Con un período recién iniciado, el monto principal muestra "$ 0 · Al límite", lo que puede confundir. | **Resuelta (v1.1):** la tarjeta principal se oculta hasta que haya ingresos y queda solo el aviso de carga (P02). |
| O4 | El título "Período del dd/mm al dd/mm" ocupa dos líneas en pantallas angostas. | Aceptable. Validar en dispositivos reales. |

---

## 9. Historial del documento

| Versión | Fecha | Cambios |
|---|---|---|
| 0.1 | 13/11/2026 | Versión inicial a partir del prototipo (versión 9): lineamientos de interfaz, mapa de navegación, 14 pantallas con capturas, flujos, catálogo de mensajes, trazabilidad y observaciones. |
| 1.0 | 14/11/2026 | Se actualizan las referencias a la visión v1.5 y a la arquitectura v1.0. Las observaciones O1 a O4 y la confirmación de eliminación siguen abiertas y se resuelven en el plan de construcción. **Documento aprobado.** |
| 1.1 | 14/11/2026 | Decisiones de la planificación: sin ingresos, la tarjeta principal de Hoy se oculta (O3 resuelta); la eliminación se confirma con un diálogo nativo (P04, P05 y tabla 8.1). Se actualizan las referencias a la visión v1.6 y a la arquitectura v1.4. |
| 1.2 | 22/11/2026 | Iteración 1: el orden de los avisos de P02 se alinea con la visión (F07): primero el de ingresos o la alerta de disponible negativo, después el de fijos y por último "Pasó el fin estimado". Se agrega el mensaje de RN-39 al catálogo (§6.2). Se actualizan las referencias a la visión v1.7 y a la arquitectura v1.7. |
| 1.3 | 23/11/2026 | Iteración 2: la alerta "Disponible negativo" mira el disponible del período y aparece en el mismo momento (P02, §6.1; visión v1.8, RN-22). Sin ingresos, Hoy oculta la tarjeta y los "Últimos días", y muestra igual los gastos de hoy para poder corregirlos (P02, decisión del usuario). El estado vacío de los gastos de hoy usa el mismo "+" que el botón «+ Gasto». Se actualizan las referencias a la visión v1.8 y a la arquitectura v1.8. |
| 1.4 | 29/11/2026 | Iteración 3: el autocompletado de P05 se alinea con las aclaraciones de la visión v1.9, sin cambios de comportamiento. Los usos se cuentan en todos los períodos y se muestra "0 usos"; la ñ se conserva; "piz" ofrece «Usar «piz»» junto a "Pizza"; elegir una sugerencia o «Usar» precompleta la categoría aunque se haya elegido otra, y borrar el concepto no la cambia; el alta implícita vale también en la edición y al guardar sin tocar «Usar»; la lista va debajo del campo y corre las categorías hacia abajo. P04 remite al mismo comportamiento. Se actualizan las referencias a la visión v1.9 y a la arquitectura v1.9. |
| 1.5 | 28/12/2026 | Iteración 4: P07, P08 y P09 como quedaron construidas. P07: nota completa, estado vacío y orden de los fijos. P08: título y categoría sin edición, errores debajo de su campo, «Omitir este mes» solo sin monto real guardado, «Incluir este mes» sin monto real, fecha ni nota, y «Deshacer» que no borra un pago. P09: texto de la casilla, plantilla sin conceptos repetidos, categoría propuesta (con historial reemplaza a la elegida; sin historial o con «Usar» queda la que estaba) y dos fijos con el mismo concepto permitidos. Trazabilidad de P08 y P09 y O2 resuelta. Se actualizan las referencias a la visión v1.10 y a la arquitectura v1.10. §2.2 y §2.4: colores del mensaje temporal, iguales en los dos modos, y texto del botón primario y del chip elegido en modo oscuro. |
| 1.6 | 28/12/2026 | Iteración 5: P02, P10 y P12 como quedaron construidas, sin cambios de comportamiento. Encabezado con el fin estimado en Hoy y en Historial (§2.1, §3). §2.4: fondo de las píldoras del semáforo y del aviso de atención al 10 %, por contraste. P10: encabezado, "1 excedido", tabla sin ingresos y letra de 12 px en pantallas angostas. P12: título, campo y validación con la fecha vacía. §6.1: el texto completo de "Pasó el fin estimado" vale desde la iteración 6 y se anota el provisorio; "Cerrar período" y "Períodos cerrados" también llegan en la 6. Se actualizan las referencias a la visión v1.11 y a la arquitectura v1.11. |
| 1.7 | 29/12/2026 | Iteración 6: P02, P03, P06, P10, P11, P13 y P14 como quedaron construidas. Se sacan las notas de "llega en la iteración 6" y el texto provisorio de "Pasó el fin estimado" (§6.1). Con el fin estimado vencido, los días restantes dicen "1 (solo hoy)" en P02 y "Días restantes (solo hoy)" en P03. P06: arrastre negativo y sin ingresos. P10: textos, orden y sección que se oculta sin cerrados. P11: nota de solo lectura y margen de 16 px. P13: título, singular con un solo fijo, resultado cero, "Resolver en Fijos" que no conserva lo elegido, un error por vez y "Deshacer" que desaparece al cerrar. P14: textos completos y bloqueo. §2.1: gesto en las hojas largas. §6.2: singular del cierre y mensaje de RN-05. Trazabilidad (§7). Se actualizan las referencias a la visión v1.12 y a la arquitectura v1.12. |
| 1.8 | 30/12/2026 | Iteración 6, después de la prueba manual, sin cambios en las pantallas. P10: "Sin ingresos", el presupuesto $ 0 y "al límite" valen solo sin fijos ni arrastre; si no, manda la visión (RN-19, RN-21). §2.1: hay una sola hoja a la vez. Se actualiza la referencia a la arquitectura v1.13. |
