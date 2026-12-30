# Month Planner — Documento de Arquitectura

| | |
|---|---|
| **Documento** | Arquitectura de software del MVP |
| **Versión** | 1.13 |
| **Fecha** | 30/12/2026 |
| **Estado** | ✅ Aprobado (14/11/2026), con los cambios de las v1.7 a v1.13 |
| **Base funcional** | [`vision-y-alcance-mvp.md`](vision-y-alcance-mvp.md) v1.12 (aprobado) |

---

## 1. Objetivo y alcance

Este documento define cómo se construye el MVP de Month Planner:
- el stack tecnológico;
- las capas y sus responsabilidades;
- la **arquitectura de clases**;
- el modelo de persistencia;
- la **estrategia de desarrollo guiado por tests (test first)**;
- las convenciones y decisiones de arquitectura.

Cubre todo lo funcional del MVP: F01 a F11 y las reglas RN-01 a RN-45. Lo que el documento funcional deja fuera del MVP (sincronización, varios usuarios, gastos compartidos, tarjeta de crédito, etc.) se tiene en cuenta solo para no cerrarle el camino.

---

## 2. Drivers de arquitectura

| # | Driver | Origen | Impacto en el diseño |
|---|---|---|---|
| DR-1 | Los cálculos son el corazón del producto y tienen que ser exactos y explicables | RN-12 a RN-28, P3 | Las reglas viven en un **dominio puro** de TypeScript, aislado de la UI y de la persistencia, y se prueban al 100 %. |
| DR-2 | Determinismo: el histórico se recalcula a partir de los datos | P4, RN-17 | No se guardan capturas. Toda cifra es una función pura de los movimientos. |
| DR-3 | Funciona sin conexión, con un usuario y un dispositivo | F10, sección 3.3 | Los datos se guardan en el teléfono y **no hay backend en el MVP**. |
| DR-4 | Mobile-first y carga en menos de 5 segundos | P1, F05 | Ionic + Capacitor para la app nativa. Los formularios abren como hojas inferiores con valores por defecto. |
| DR-5 | Preparada para crecer (sincronización, gastos compartidos, varias monedas) | Sección 3.2 | Puertos y adaptadores: la persistencia se reemplaza sin tocar el dominio. |
| DR-6 | Test first | Pedido del equipo | Dominio y casos de uso sin dependencias de infraestructura, con relojes y repositorios falsos. |
| DR-7 | Las fórmulas se tienen que poder testear y modificar fácilmente | Pedido del usuario | **Todas las fórmulas viven en una sola carpeta, `formulas/`**, con un módulo por tema y una fachada `Formulas` como punto de entrada (sección 6.3). El resto del código junta los datos y las invoca, sin hacer cuentas propias. |

---

## 3. Stack tecnológico

| Capa | Tecnología | Notas |
|---|---|---|
| Lenguaje | TypeScript en modo `strict` | Con `noUncheckedIndexedAccess` y `exactOptionalPropertyTypes`. |
| Framework | **Angular** (versión estable vigente al iniciar, ≥ 20) | Componentes standalone, **signals**, control de flujo `@if`/`@for`, `inject()`. Sin NgModules. |
| UI mobile | **Ionic** (≥ 8) | Pestañas, `ion-modal` como hoja inferior, listas, toasts. |
| Runtime nativo | **Capacitor** (versión estable vigente) | Build para **Android** (el MVP sale solo para Android, D13 del documento de visión). Capacitor deja abierta la puerta a iOS más adelante. |
| Persistencia nativa | `@capacitor-community/sqlite` | SQLite en el dispositivo. |
| Persistencia web (desarrollo y e2e) | IndexedDB con **Dexie** | Misma interfaz de repositorio. |
| Tests unitarios y de componentes | **Vitest** + Angular Testing Library | Vitest es el runner por defecto de Angular a partir de la v21. |
| Tests de punta a punta | **Playwright** sobre el build web | Flujos críticos. |
| Calidad | ESLint (angular-eslint + `eslint-plugin-boundaries`), Prettier | `boundaries` impone las reglas de dependencia entre capas (sección 4.2). |
| CI | GitHub Actions | lint → tests unitarios → cobertura → e2e → build. |

**Versiones fijadas en la iteración 0 (14/11/2026):** Node.js 24.22.3 LTS · Angular 22.2 · TypeScript 6.0 · Ionic 9.0 · Capacitor 8.6 · Vitest 5.1 · Playwright 1.65 · ESLint 9 con angular-eslint 22.6 · eslint-plugin-boundaries 7.4. Angular 22 pide Node `^22.22.3 || ^24.15` y Capacitor 8 pide Node ≥ 22, por eso se actualizó Node. En Ionic 9, el punto de entrada `@ionic/angular` es el de componentes standalone (lo que antes era `@ionic/angular/standalone`). En la iteración 1 se suman Dexie 4.4.7 y, para los tests, `fake-indexeddb` 6.2.8.

---

## 4. Vista lógica: capas

### 4.1 Diagrama
```mermaid
flowchart TB
  subgraph Presentation["Presentación (Angular + Ionic)"]
    Pages["Páginas: Inicio · Hoy · Movimientos · Fijos · Historial · PostCierre"]
    Sheets["Hojas: GastoForm · IngresoForm · FijoForm · Cierre · PeriodoCerrado · Desglose"]
    Stores["Stores con signals"]
  end
  subgraph Application["Aplicación (TS puro)"]
    UC["Casos de uso (comandos)"]
    Q["Consultas (queries)"]
    Ports["Puertos: repositorios, Reloj, IdGenerator"]
  end
  subgraph Domain["Dominio (TS puro, sin dependencias)"]
    Agg["Agregado Periodo · GastoFijo · Ingreso · GastoVariable"]
    Fx["Formulas (única fuente de las fórmulas)"]
    Svc["Servicios: CalculadoraPresupuesto · CalculadoraCierre · ..."]
    VO["Value objects: FechaLocal · Monto · Concepto · Categoria"]
  end
  subgraph Infrastructure["Infraestructura"]
    SQL["Repos SQLite (Capacitor)"]
    IDB["Repos IndexedDB (Dexie)"]
    MEM["Repos en memoria (tests)"]
    Clock["RelojSistema"]
  end
  Pages --> Stores --> UC & Q
  UC & Q --> Agg & Svc
  Agg & Svc --> Fx
  UC & Q --> Ports
  SQL & IDB & MEM & Clock -. implementan .-> Ports
```

### 4.2 Reglas de dependencia
| Capa | Puede depender de | No puede depender de |
|---|---|---|
| `domain` | nada, solo TypeScript estándar | Angular, Ionic, Capacitor, Dexie, `application`, `infrastructure`, `presentation` |
| `application` | `domain` | Angular, `infrastructure`, `presentation` |
| `infrastructure` | `application` (puertos), `domain` | `presentation` |
| `presentation` | `application`, `domain` (tipos y DTOs de lectura) | `infrastructure`, salvo el armado de providers en `app.config.ts` |
| `app` (raíz de composición: `app.ts`, `app.config.ts`, `app.routes.ts`, `main.ts`) | todas las capas | — (es el único lugar donde se conectan los puertos con sus adaptadores) |
| `testing` (`src/testing/`) | `domain`, `application`, `infrastructure` | `presentation` |

Lo controla `eslint-plugin-boundaries` (`eslint.config.mjs`), y una violación rompe el build. `domain` y `application` tampoco pueden importar paquetes externos. Así el dominio y los casos de uso **se testean sin Angular**.

Los `*.spec.ts` de cualquier capa pueden usar además `src/testing/` (builders, fakes, matchers y suites de contrato). El resto de la regla no cambia: un spec del dominio tampoco puede importar Angular.

---

## 5. Estructura del proyecto

```
month-planner/
├─ src/
│  ├─ app/
│  │  ├─ domain/
│  │  │  ├─ shared/        fecha-local.ts · monto.ts · texto-normalizado.ts · regla-negocio.error.ts
│  │  │  ├─ periodo/       periodo.ts · gasto-fijo.ts · ingreso.ts · gasto-variable.ts · estado-fijo.ts
│  │  │  ├─ catalogo/      categoria.ts · concepto.ts · catalogo-conceptos.ts
│  │  │  ├─ plantilla/     plantilla-fijos.ts · item-plantilla.ts
│  │  │  └─ calculo/       calculadora-presupuesto.ts · calculadora-cierre.ts · resumen-movimientos.ts
│  │  │     │              sugeridor-categoria.ts · generador-periodo.ts
│  │  │     └─ formulas/   index.ts (fachada) · comunes.ts · fijos.ts · dia.ts
│  │  │                    alertas.ts · cierre.ts · fechas.ts · conceptos.ts
│  │  ├─ application/
│  │  │  ├─ ports/         periodo.repository.ts · plantilla.repository.ts · catalogo.repository.ts
│  │  │  │                 reloj.ts · id-generator.ts · unit-of-work.ts
│  │  │  ├─ commands/      registrar-gasto.ts · editar-gasto.ts · eliminar-gasto.ts · restaurar-gasto.ts
│  │  │  │                 registrar-ingreso.ts · editar-ingreso.ts · eliminar-ingreso.ts · restaurar-ingreso.ts
│  │  │  │                 periodo-abierto.ts (RN-43, compartido por los comandos)
│  │  │  │                 concepto-del-catalogo.ts (RN-37, escritura del catálogo y alta implícita)
│  │  │  │                 agregar-fijo.ts · editar-fijo.ts · omitir-fijo.ts · revertir-fijo.ts
│  │  │  │                 iniciar-periodo.ts · cambiar-fin-estimado.ts · cerrar-periodo.ts · reiniciar-periodo.ts
│  │  │  │                 ultimo-cerrado.ts (RN-44, el período que se cerró último)
│  │  │  ├─ queries/       panel-hoy.query.ts · movimientos.query.ts · historial.query.ts · resumen-cierre.query.ts
│  │  │  │                 sugerir-conceptos.query.ts · fijos.query.ts · estado-app.query.ts
│  │  │  │                 periodo-cerrado.query.ts
│  │  │  └─ dto/           panel-hoy.dto.ts · movimientos.dto.ts · gasto.dto.ts · ingreso.dto.ts
│  │  │                    nuevo-gasto.dto.ts · nuevo-ingreso.dto.ts · sugerencia.dto.ts · historial.dto.ts · ...
│  │  │                    fijos.dto.ts · nuevo-fijo.dto.ts · cierre.dto.ts
│  │  ├─ infrastructure/
│  │  │  ├─ persistence/   periodo.registro.ts · catalogo.registro.ts · plantilla.registro.ts
│  │  │  │  │              (registros planos y mappers, para memoria y Dexie) · orden.ts (porOrden, porOrdenDeCierre)
│  │  │  │  ├─ sqlite/     sqlite-periodo.repository.ts · migrations/ · mappers/
│  │  │  │  ├─ indexeddb/  dexie-db.ts · dexie-periodo.repository.ts · dexie-catalogo.repository.ts
│  │  │  │  │              dexie-plantilla.repository.ts · dexie-unidad-de-trabajo.ts
│  │  │  │  └─ in-memory/  in-memory-periodo.repository.ts · in-memory-catalogo.repository.ts
│  │  │  │                 in-memory-plantilla.repository.ts · unidad-de-trabajo-en-memoria.ts
│  │  │  └─ system/        reloj-sistema.ts · reloj-fijo.ts · reloj.provider.ts (?hoy=) · uuid-generator.ts
│  │  ├─ presentation/
│  │  │  ├─ shell/         tabs.page.ts (barra de pestañas) · guards.ts (qué pantalla deja ver cada estado)
│  │  │  ├─ state/         periodo.store.ts · ui.store.ts
│  │  │  ├─ features/      inicio/ · hoy/ · ingreso/ · gasto/ · movimientos/
│  │  │  │                 historial/ (historial.page · periodo-cerrado.component)
│  │  │  │                 cierre/ (cierre.component · post-cierre.page)
│  │  │  │                 fijos/ (fijos.page · fijo-form.component · nuevo-fijo.component)
│  │  │  │                 fin-estimado/ (fin-estimado.component)
│  │  │  └─ ui/            monto-input/ · concepto-autocomplete/ · categoria-chips · semaforo-pill · gasto-item
│  │  │                    formulario-movimiento.ts · confirmar-eliminacion.service
│  │  │                    monto.pipe · fecha.pipe · hojas.service · mensajes.service · aviso-fijos.component
│  │  │                    encabezado-periodo.component · conteo-semaforo.component · tabla-historial.component
│  │  │                    cuenta.scss · casilla.scss (estilos compartidos entre hojas)
│  │  ├─ app.config.ts     providers: Ionic, ruteo, puertos → adaptadores
│  │  └─ app.routes.ts
│  ├─ environments/        entorno.ts (producción: RelojSistema) · entorno.development.ts (?hoy=, ADR-13)
│  └─ testing/             builders/ (unPeriodo(), unFijo(), unCatalogo(), unaPlantilla() …) · fakes/ (IdSecuencial) · matchers.ts
│                          contracts/ (suites de contrato de los repositorios de períodos, catálogos y plantilla)
│                          puertos-en-memoria.ts
├─ scripts/                verificar-build-produccion.mjs (el build de producción no incluye ?hoy=)
├─ e2e/                    flujos Playwright
└─ docs/
```

Convención: **cada archivo de producción tiene su `*.spec.ts` al lado**. Los specs se escriben antes del código (sección 9). Excepciones conocidas, cubiertas por las suites de contrato o por los specs de quienes los usan: `unidad-de-trabajo-en-memoria.ts`, `catalogo.registro.ts`, `concepto-del-catalogo.ts` y, desde la iteración 4, `plantilla.registro.ts`, `orden.ts` y `aviso-fijos.component.ts` (pendiente del plan de construcción). Desde la iteración 6, también `ultimo-cerrado.ts` y `historial.dto.ts`, que tiene dos funciones (`aHistorial` y `aPeriodoCerradoResumen`) que comparten las consultas de P10 y P11.

---

## 6. Arquitectura de clases

### 6.1 Diagrama de clases del dominio
```mermaid
classDiagram
  direction LR

  class FechaLocal {
    <<value object>>
    +iso: string
    +de(iso) FechaLocal$
    +sumarDias(n) FechaLocal
    +diasHasta(otra) number
    +esAnteriorA(otra) boolean
    +esPosteriorA(otra) boolean
    +dia() number
  }
  class Monto {
    <<value object>>
    +centavos: number
    +de(pesos) Monto$
    +cero() Monto$
    +sumar(m) Monto
    +restar(m) Monto
    +esPositivo() boolean
  }
  class Concepto {
    <<value object>>
    +texto: string
    +normalizado: string
    +crear(texto) Concepto$
    +equivaleA(otro) boolean
  }
  class Categoria {
    <<enumeration>>
    Alimentos
    Transporte
    Salidas
    Hogar
    Salud
    Educación
    Ocio
    Otros
  }
  class EstadoFijo {
    <<union discriminada>>
    tipo: 'pendiente'
    tipo: 'pagado' + real: Monto + fechaPago: FechaLocal
    tipo: 'omitido'
  }

  class EstadoPeriodo {
    <<union discriminada>>
    tipo: 'abierto'
    tipo: 'cerrado' + fechaCierre: FechaLocal + resultado: Monto + decision: DecisionSaldo + orden: number
  }

  class Periodo {
    <<aggregate root>>
    +id
    +inicio: FechaLocal
    +finEstimado: FechaLocal
    +estado: EstadoPeriodo
    +arrastre: Monto
    +cambiarFinEstimado(fecha, hoy)
    +reiniciar()
    +nombre() string
    +registrarIngreso(cmd, hoy)
    +registrarGasto(cmd, hoy)
    +editarGasto(id, cambios, hoy)
    +eliminarGasto(id) Eliminado
    +restaurarGasto(eliminado)
    +editarIngreso(id, cambios, hoy)
    +eliminarIngreso(id) Eliminado
    +restaurarIngreso(eliminado)
    +agregarFijo(datos, hoy) GastoFijo
    +editarFijo(id, cambios, hoy) GastoFijo
    +omitirFijo(id) GastoFijo
    +revertirFijo(id) GastoFijo
    +fijoPorId(id) GastoFijo
    +tieneFijos() boolean
    +fijosSinReal() GastoFijo[]
    +cerrar(datos)
    +contiene(fecha) boolean
    +ingresosHasta(fecha) Ingreso[]
    +gastosAntesDe(fecha) GastoVariable[]
    +gastosDel(fecha) GastoVariable[]
  }
  class GastoFijo {
    <<entity>>
    +concepto: Concepto
    +categoria: Categoria
    +estimado: Monto
    +estado: EstadoFijo
    +fechaAlta: FechaLocal
    +verificarEstimado(estimado)$
    +comoTerminos() FijoEnFecha
    +cambiarEstimado(estimado)
    +pagar(fecha, real = estimado)
    +omitir()
    +revertir()
  }
  class Ingreso {
    <<entity>>
    +fecha: FechaLocal
    +concepto: Concepto
    +monto: Monto
  }
  class GastoVariable {
    <<entity>>
    +fecha: FechaLocal
    +concepto?: Concepto
    +categoria: Categoria
    +monto: Monto
    +creadoEn: number
  }
  class PlantillaFijos {
    <<aggregate root>>
    +items: ItemPlantilla[]
    +vacia() PlantillaFijos$
    +reconstituir(items) PlantillaFijos$
    +agregar(item)
    +generarFijos(inicio, nuevoId) GastoFijo[]
  }
  class ItemPlantilla {
    +id
    +concepto: Concepto
    +categoria: Categoria
    +estimado: Monto
    +crear(datos) ItemPlantilla$
  }
  class CatalogoConceptos {
    <<aggregate root>>
    +tipo: ingreso|gasto
    +conceptos: Concepto[]
    +vacio(tipo) CatalogoConceptos$
    +reconstituir(tipo, conceptos) CatalogoConceptos$
    +sugerir(texto, usos) Sugerencia[]
    +registrar(texto) Concepto
    +buscar(texto) Concepto?
  }

  class Formulas {
    <<fachada · formulas/index.ts>>
    compone los módulos de fórmulas
  }
  class FormulasComunes {
    <<módulo · comunes.ts>>
    +UMBRAL_AMARILLO$
    +suma(montos) number$
  }
  class FormulasFijos {
    <<módulo · fijos.ts>>
    +comprometidoFijo(fijo, fecha) number$
    +fijosComprometidos(fijos, fecha) number$
    +totalesFijos(fijos) TotalesFijos$
    +diferenciaPago(estimado, real) DiferenciaPago$
  }
  class FormulasDia {
    <<módulo · dia.ts>>
    +diasRestantes(fecha, finEstimado) number$
    +disponibleInicio(terminos) number$
    +presupuestoDia(disponible, dias) number$
    +saldoDia(presupuesto, gastoDelDia) number$
    +disponiblePeriodo(terminos) number$
    +progresoDia(gastoDelDia, presupuesto) number$
    +excedidoDia(saldo) number$
  }
  class FormulasAlertas {
    <<módulo · alertas.ts>>
    +semaforo(saldo, presupuesto) ok|warn|bad$
    +causaDisponibleNegativo(terminos) Causa?$
    +contarSemaforos(semaforos) ConteoSemaforos$
  }
  class FormulasCierre {
    <<módulo · cierre.ts>>
    +resultadoPeriodo(terminos) number$
    +arrastreInicial(cierre) number$
    +efectoArrastre(resultado) EfectoArrastre$
    +tonoResultado(resultado) ok|bad$
    +proporcionCategoria(total, mayor) number$
    +siguienteOrdenCierre(ultimo) number$
  }
  class FormulasFechas {
    <<módulo · fechas.ts>>
    +finEstimadoPorDefecto(inicio) FechaLocal$
    +diaDelPeriodo(inicio, fecha) number$
    +pasoFinEstimado(hoy, finEstimado) boolean$
  }
  class FormulasConceptos {
    <<módulo · conceptos.ts>>
    +MAXIMO_SUGERENCIAS$
    +contarUsos(normalizados) Map$
    +sugerencias(conceptos, buscado) ConceptoConUsos[]$
  }
  class CalculadoraPresupuesto {
    <<domain service>>
    +calcularDia(periodo, fecha) DiaPresupuesto
    +calcularRango(periodo, hasta) DiaPresupuesto[]
  }
  class DiaPresupuesto {
    <<value object>>
    +fecha
    +diaDelPeriodo
    +arrastre
    +ingresos
    +fijosComprometidos
    +gastosPrevios
    +gastoDelDia
    +diasRestantes
    +disponibleInicio
    +presupuesto
    +saldo
    +excedido
    +disponiblePeriodo
    +progreso
    +semaforo
    +causa
  }
  class ResumenMovimientos {
    <<domain service>>
    +resumir(periodo) Resumen
  }
  class CalculadoraCierre {
    <<domain service>>
    +resumir(periodo, hoy) ResumenCierre
  }
  class SugeridorCategoria {
    <<domain service>>
    +sugerir(concepto, gastos) Categoria
    +sugerirParaFijo(concepto, fijos, gastos) Categoria?
  }
  class GeneradorPeriodo {
    <<domain service>>
    +finEstimadoPorDefecto(inicio) FechaLocal
    +iniciar(id, hoy, plantilla, nuevoId, arrastre) Periodo
  }

  Periodo "1" *-- "*" Ingreso
  Periodo "1" *-- "*" GastoFijo
  Periodo "1" *-- "*" GastoVariable
  PlantillaFijos "1" *-- "*" ItemPlantilla
  Periodo --> EstadoPeriodo
  GastoFijo --> EstadoFijo
  GastoFijo --> Categoria
  GastoVariable --> Categoria
  CalculadoraPresupuesto ..> Periodo
  CalculadoraPresupuesto ..> DiaPresupuesto
  Formulas *-- FormulasFijos
  Formulas *-- FormulasDia
  Formulas *-- FormulasAlertas
  Formulas *-- FormulasCierre
  Formulas *-- FormulasFechas
  Formulas *-- FormulasConceptos
  FormulasFijos ..> FormulasComunes
  FormulasDia ..> FormulasComunes
  FormulasAlertas ..> FormulasComunes
  FormulasCierre ..> FormulasComunes
  CalculadoraPresupuesto ..> Formulas
  CalculadoraCierre ..> Periodo
  CalculadoraCierre ..> Formulas
  GeneradorPeriodo ..> PlantillaFijos
  GeneradorPeriodo ..> Periodo
  GeneradorPeriodo ..> Formulas
  CatalogoConceptos ..> Concepto
  CatalogoConceptos ..> Formulas
  SugeridorCategoria ..> GastoVariable
  SugeridorCategoria ..> GastoFijo
```

### 6.2 Responsabilidades por clase

**Value objects** (inmutables; la igualdad es por valor)
| Clase | Responsabilidad | Reglas |
|---|---|---|
| `FechaLocal` | Fecha calendario **sin hora ni zona horaria**, en formato ISO `YYYY-MM-DD`. Aritmética de días y comparación. | RN-01, RN-18 |
| `Monto` | Importe en **centavos enteros**. Suma y resta exactas. No admite `NaN`. | RN-11, RN-14, RN-15, RN-24 |
| `Concepto` | Texto limpio (sin espacios de más) más su forma **normalizada** para comparar (`normalizado`, `equivaleA`). Valida el largo. La limpieza y la normalización están en `domain/shared/texto-normalizado.ts`: `limpiarTexto` quita los espacios de los extremos y reduce los repetidos a uno (RN-37, RN-39); `normalizarTexto` además pasa a minúsculas y quita las tildes y la diéresis con `normalize('NFD')`, pero conserva la ñ (visión v1.9). La usan también `CatalogoConceptos`, `SugeridorCategoria`, la query del autocompletado y el texto de «Usar «x»». | RN-34, RN-39 |
| `Categoria` | Unión cerrada de literales (`as const`) con los nombres de F06 tal cual ("Educación", con tilde). `aCategoria` convierte un texto en categoría o la rechaza (RN-32 si no existe, RN-33 si falta). No hay forma de crear valores nuevos. La categoría inicial es `CATEGORIA_POR_DEFECTO` ("Otros") en los gastos variables y `CATEGORIA_POR_DEFECTO_FIJO` ("Hogar") en los fijos. | RN-32, RN-33 |
| `DiaPresupuesto` | Resultado del cálculo de un día, con todos los términos del desglose (P3). | RN-19 a RN-21 |

**Entidades y agregados**
| Clase | Responsabilidad | Invariantes que protege |
|---|---|---|
| `Periodo` *(raíz del agregado)* | Dueño de sus movimientos. Es la **única puerta** para crearlos o modificarlos. Valida las fechas contra su inicio y contra el día de hoy, y bloquea los cambios si está cerrado. Maneja el fin estimado, el cierre manual (fecha de cierre = hoy) y el reinicio. Expone su nombre por fechas. <br>**Fijos (iteración 4):** `agregarFijo` valida en el orden del formulario (concepto, estimado y categoría) y pone la fecha de alta de hoy. `editarFijo` recibe `CambiosFijo { estimado, pago: PagoFijo \| null }`: con pago, paga o corrige el pago; sin pago, un fijo pagado vuelve a pendiente. Edita una copia y la reemplaza al final, así que si algo falla no cambia nada. `omitirFijo` acepta solo un fijo pendiente. `revertirFijo` acepta **solo un fijo omitido** (si no, RN-09): un «Deshacer» tardío no puede borrar un pago. `fijoPorId` es público: lo usa `OmitirFijo` para calcular lo liberado. <br>**Fin estimado (iteración 5):** `cambiarFinEstimado(fecha: FechaLocal \| null, hoy)` verifica primero que el período esté abierto (RN-05) y después la fecha (RN-42). `null` es una fecha vacía o incompleta y se rechaza con el mismo mensaje. `finEstimado` se lee con un getter. <br>**Cierre (iteración 6):** `estado` es una unión discriminada (`EstadoPeriodo`, como en ADR-12): solo un período cerrado tiene fecha de cierre, resultado, decisión y orden de cierre. `cerrar(datos: DatosCierre)` valida en el orden de la hoja: que esté abierto (RN-06), los fijos sin monto real sin confirmar (RN-27, con el mensaje en singular si es uno) y la confirmación (RN-26). Si algo falla, no cambia nada. No toca los fijos: los que no tienen monto real siguen pendientes. El resultado llega calculado. `fijosSinReal()` selecciona los pendientes. `reiniciar()` vuelve a `abierto`, y los datos del cierre desaparecen con el estado; si ya está abierto, falla con RN-06. | RN-03 a RN-06, RN-08 a RN-11, RN-26, RN-27, RN-29, RN-41, RN-42, RN-44, RN-45 |
| `GastoFijo` | Máquina de estados pendiente ↔ pagado / pendiente ↔ omitido. El estado es una **unión discriminada** (`EstadoFijo`): solo la variante `pagado` tiene monto real y fecha de pago, así que el compilador impide un fijo pagado sin esos datos o uno pendiente con ellos. No calcula: su monto comprometido lo resuelve `Formulas.comprometidoFijo`. La UI no expone los estados: cargar el monto real equivale a pagar y borrarlo, a volver a pendiente. Tiene exactamente una categoría, que no cambia. `cambiarEstimado` vale en cualquier estado y conserva el pago. `verificarEstimado` (estático) es la validación del estimado ≥ 0, que comparten `ItemPlantilla` y `Periodo`. `MENSAJE_REAL_MAYOR_A_CERO` es el mensaje del monto real, que P08 usa para ubicar el error. | RN-08 a RN-11, RN-33 |
| `Ingreso`, `GastoVariable` | Datos validados (monto > 0, fecha y concepto válidos; el gasto variable, con una categoría de la lista cerrada). Son inmutables: editar un movimiento lo reemplaza por otro con el mismo id (y, en el gasto, el mismo `creadoEn`), en el mismo lugar. | RN-14, RN-15, RN-29, RN-32, RN-33 |
| `PlantillaFijos` | Lista maestra de fijos. `generarFijos(inicio, nuevoId)` crea los fijos pendientes de un período nuevo, con fecha de alta igual al inicio; los ids salen de la función `nuevoId`, porque el dominio no conoce `IdGenerator`. `agregar` no duplica conceptos equivalentes (RN-34): actualiza el estimado y la categoría del que ya está y conserva su id, su lugar y su escritura. En la iteración 4 no se editan ni se quitan elementos. | RN-07, RN-34 |
| `ItemPlantilla` | Elemento de la plantilla: concepto, categoría y estimado ≥ 0. Es inmutable. | RN-11, RN-33, RN-39 |
| `CatalogoConceptos` *(uno por tipo: `TipoConcepto` = `ingreso` \| `gasto`)* | Sugerencias y alta implícita sin duplicados equivalentes. `buscar` devuelve el equivalente (RN-34) o `null`; `registrar` devuelve el equivalente con su escritura original o agrega uno nuevo; `sugerir(texto, usos)` selecciona y deja el orden y el límite a `Formulas.sugerencias`. Los conceptos no se pueden borrar ni modificar (`conceptos` se expone congelado). | RN-35 a RN-38 |

**Servicios de dominio** (sin estado y puros: misma entrada, misma salida)
| Clase | Responsabilidad | Reglas |
|---|---|---|
| **`Formulas`** *(fachada)* | **Única puerta a todas las fórmulas del producto** (sección 6.3). Compone los módulos de `formulas/` y no tiene fórmulas propias. | — |
| `FormulasFijos` | Monto comprometido de un fijo, suma de comprometidos, totales del listado (`totalesFijos`: estimado de los no omitidos y real de los pagados) y diferencia entre el estimado y el real de un pago (`diferenciaPago`: `menos`, `mas` o `igual`, con el monto en valor absoluto). "Se liberan $X" es `comprometidoFijo` de hoy, antes de omitir. | RN-12, RN-13, F03 |
| `FormulasDia` | Días restantes, disponible al inicio del día, presupuesto, saldo, disponible del período, barra de la tarjeta principal (lo gastado sobre el presupuesto del día, P02) y "Te pasaste $X" (`excedidoDia`). | RN-18 a RN-20 |
| `FormulasAlertas` | Semáforo, causa del disponible negativo y cantidad de días en cada estado del semáforo (`contarSemaforos`, para las píldoras de P10). | RN-21, RN-22 |
| `FormulasCierre` | Resultado del período (`resultadoPeriodo`), arrastre inicial del siguiente (`arrastreInicial`, que recibe el último cierre o `null` en el primer período), si el resultado suma, resta o no cambia el próximo disponible (`efectoArrastre`), su color (`tonoResultado`: el cero va en verde), el largo de cada barra de P13 (`proporcionCategoria`) y el número del próximo cierre (`siguienteOrdenCierre`). | RN-25, RN-28, RN-44 |
| `FormulasFechas` | Fin estimado por defecto, "Día N" del encabezado (P02) y si ya pasó el fin estimado (`pasoFinEstimado`; el último día todavía no pasó). | RN-42 |
| `FormulasConceptos` | Cantidad de usos de cada concepto (`contarUsos`, por su forma normalizada) y orden y límite de las sugerencias (`sugerencias`: contiene, primero los que empiezan, usos y alfabético; `MAXIMO_SUGERENCIAS` = 5). | RN-35, RN-36 |
| `FormulasComunes` | `suma` y las constantes del producto (umbral del semáforo). Los otros módulos lo importan. | RN-21 |
| `CalculadoraPresupuesto` | `calcularDia` y `calcularRango`. Junta los términos de cada día desde el `Periodo` y arma el `DiaPresupuesto` llamando a `Formulas`. No hace cuentas propias. | RN-17 a RN-22 (vía `Formulas`) |
| `ResumenMovimientos` | Pantalla Movimientos (P06): gastos agrupados por día (del más reciente al más antiguo) e ingresos por fecha, con los totales de `Formulas.suma`. | F04, F05 |
| `CalculadoraCierre` | `resumir(periodo, hoy)`: resumen del período con desglose categoría → concepto. Trae los términos del resultado, el estimado total de los fijos, las categorías con gastos (de mayor a menor; si empatan, en el orden de `CATEGORIAS`) y los fijos sin monto real con la suma de sus estimados (`sinReal`). Los conceptos equivalentes se juntan (RN-34) con la primera escritura cargada; ninguna pantalla muestra ese segundo nivel todavía. El resultado lo calcula `Formulas.resultadoPeriodo` y coincide con el disponible del período de ese día (RN-20). | RN-12, RN-27, RN-28, RN-34, RN-40 |
| `SugeridorCategoria` | `sugerir(concepto, gastos)`: la categoría del gasto variable con ese concepto (por equivalencia, RN-34) con la fecha más reciente y, si empatan, el de `creadoEn` mayor (el último cargado). Sin concepto o sin gastos con él, "Otros". Recibe los gastos de todos los períodos. Comparar `creadoEn` es elegir un gasto por orden de carga, no una cuenta, así que queda fuera de `formulas/`, como el orden de `ResumenMovimientos` (sección 6.3). <br>`sugerirParaFijo(concepto, fijos, gastos)` es la variante de P09: la categoría del fijo con la fecha de alta más reciente (si empatan, el último de la lista), si no hay la del último gasto variable y, sin historial o sin concepto, `null`. | RN-16, RN-34 |
| `GeneradorPeriodo` | `iniciar(id, hoy, plantilla, nuevoId, arrastre)`: inicia un período hoy, con los fijos de la plantilla. El fin estimado por defecto sale de `Formulas`; el arrastre llega resuelto desde `IniciarPeriodo` y es cero si no se pasa. | RN-01, RN-02, RN-07, RN-25, RN-42 |

**Errores**: `ReglaNegocioError` lleva el código de la regla (`codigo: 'RN-04'`) y un mensaje para el usuario. La UI muestra el mensaje y los tests verifican el código.

### 6.3 Las fórmulas (`formulas/`) y ejemplo de API del dominio

**Regla de centralización (DR-7, ADR-10, ADR-11).** Toda fórmula del producto vive en la carpeta `domain/calculo/formulas/`, y en ningún otro lado. Cuenta como fórmula:
- toda cuenta que produzca una cifra que ve el usuario o que entra en otra cuenta;
- toda decisión que dependa de umbrales o comparaciones numéricas, como el semáforo o la causa del disponible negativo;
- toda regla de cálculo de fechas, como los días restantes y el fin estimado por defecto.

El resto del código se reparte así:
- **Entidades y agregados** validan y guardan datos, y *seleccionan* movimientos (por ejemplo, `ingresosHasta(d)`), pero no suman ni comparan montos.
- **Servicios de dominio** (`CalculadoraPresupuesto`, `CalculadoraCierre`, `GeneradorPeriodo`) juntan los términos y llaman a `Formulas`.
- **Casos de uso, stores y componentes** nunca calculan: consumen DTOs ya calculados. La fila de total del listado de fijos, por ejemplo, sale de `Formulas.totalesFijos`.
- **Quedan afuera:** las operaciones básicas de los value objects (`Monto.sumar`, `FechaLocal.sumarDias`), que son bloques que usa `Formulas`, y el formato para mostrar (`MontoPipe`, RN-24), que no calcula.

**Organización: módulos por tema, compuestos en una fachada (ADR-11).** Cada módulo agrupa las fórmulas de un tema, tiene un solo motivo para cambiar y su propio spec al lado. Los módulos **no heredan** de una clase base: lo común (`suma`, constantes) está en `comunes.ts` y se importa. `index.ts` es la fachada `Formulas`, que compone los módulos sin agregar lógica. El resto del código importa la fachada o, si le conviene, el módulo puntual.

| Módulo | Contenido | Spec |
|---|---|---|
| `comunes.ts` | `suma`, `UMBRAL_AMARILLO` | `comunes.spec.ts` |
| `fijos.ts` | `comprometidoFijo`, `fijosComprometidos`, `totalesFijos`, `diferenciaPago` (tipos `FijoEnFecha`, `TotalesFijos` y `DiferenciaPago`) | `fijos.spec.ts` |
| `dia.ts` | `diasRestantes`, `disponibleInicio`, `presupuestoDia`, `saldoDia`, `disponiblePeriodo`, `progresoDia`, `excedidoDia` | `dia.spec.ts` |
| `alertas.ts` | `semaforo`, `causaDisponibleNegativo`, `contarSemaforos` (tipo `ConteoSemaforos`) | `alertas.spec.ts` |
| `cierre.ts` | `resultadoPeriodo`, `arrastreInicial`, `efectoArrastre`, `tonoResultado`, `proporcionCategoria`, `siguienteOrdenCierre` (tipos `DecisionSaldo`, `TerminosCierre` y `EfectoArrastre`) | `cierre.spec.ts` |
| `fechas.ts` | `finEstimadoPorDefecto`, `diaDelPeriodo`, `pasoFinEstimado` | `fechas.spec.ts` |
| `conceptos.ts` | `MAXIMO_SUGERENCIAS`, `contarUsos`, `sugerencias` (tipo `ConceptoConUsos`: texto, normalizado y usos) | `conceptos.spec.ts` |

**Selección frente a cuenta.** Elegir o filtrar elementos (los gastos de un día, el concepto equivalente, el gasto más reciente con un concepto en `SugeridorCategoria`, el orden de `ResumenMovimientos`) no es una fórmula y puede vivir en las entidades y los servicios. Contar usos y ordenar las sugerencias por usos con un límite sí lo es, porque producen la cifra y el orden que ve el usuario: por eso están en `conceptos.ts`.

Las fórmulas son funciones **puras y sin estado**. Reciben valores primitivos (centavos como `number` y `FechaLocal`), no entidades, así que se testean con tablas de casos sin armar períodos.

```ts
// domain/calculo/formulas/comunes.ts
export const UMBRAL_AMARILLO = 0.2;                                     // RN-21
export const suma = (montos: readonly number[]) => montos.reduce((a, m) => a + m, 0);

// domain/calculo/formulas/fijos.ts
// Unión discriminada: solo 'pagado' tiene real y fechaPago. Sin `?` ni `!`.
export type FijoEnFecha = { estimado: number; fechaAlta: FechaLocal } & (
  | { tipo: 'pendiente' }
  | { tipo: 'pagado'; real: number; fechaPago: FechaLocal }
  | { tipo: 'omitido' }
);

export const FormulasFijos = {
  comprometidoFijo(f: FijoEnFecha, d: FechaLocal): number {             // RN-12
    if (f.fechaAlta.esPosteriorA(d)) return 0;
    switch (f.tipo) {
      case 'omitido':   return 0;
      case 'pagado':    return f.fechaPago.esPosteriorA(d) ? f.estimado : f.real;  // TS sabe que existen
      case 'pendiente': return f.estimado;
    }
  },
  fijosComprometidos: (fijos: readonly FijoEnFecha[], d: FechaLocal) =>  // RN-13
    suma(fijos.map(f => FormulasFijos.comprometidoFijo(f, d))),
  // totalesFijos (F03) y diferenciaPago (P08) siguen el mismo patrón.
};

// domain/calculo/formulas/dia.ts
export interface TerminosDia { arrastre: number; ingresos: number; fijos: number; gastosPrevios: number; gastoDelDia: number; }

export const FormulasDia = {
  diasRestantes: (d: FechaLocal, finEstimado: FechaLocal) =>            // RN-18
    Math.max(1, d.diasHasta(finEstimado) + 1),
  disponibleInicio: (t: TerminosDia) =>                                  // RN-19
    t.arrastre + t.ingresos - t.fijos - t.gastosPrevios,
  presupuestoDia: (disponible: number, dias: number) => disponible / dias,  // RN-19, precisión completa (RN-24)
  saldoDia: (presupuesto: number, gastoDelDia: number) => presupuesto - gastoDelDia,  // RN-19, RN-20
  // disponiblePeriodo (RN-20) sigue el mismo patrón.
};

// domain/calculo/formulas/alertas.ts
export const FormulasAlertas = {
  semaforo(saldo: number, presupuesto: number): 'ok' | 'warn' | 'bad' {  // RN-21
    if (saldo < 0) return 'bad';
    if (presupuesto <= 0 || saldo < presupuesto * UMBRAL_AMARILLO) return 'warn';
    return 'ok';
  },
  causaDisponibleNegativo: (t: TerminosDia) =>                           // RN-22 (visión v1.8)
    FormulasDia.disponiblePeriodo(t) >= 0 ? null
      : t.arrastre + t.ingresos - t.fijos < 0 ? 'fijos-superan-ingresos' : 'ritmo-de-gasto',
};

// cierre.ts (resultadoPeriodo RN-28, arrastreInicial RN-25 y las del cierre en pantalla) y
// fechas.ts (finEstimadoPorDefecto RN-42) siguen el mismo patrón.

// domain/calculo/formulas/index.ts — fachada: compone, no calcula
export const Formulas = {
  suma, ...FormulasFijos, ...FormulasDia, ...FormulasAlertas, ...FormulasCierre, ...FormulasFechas,
  ...FormulasConceptos,
} as const;
```

Los servicios de dominio solo arman los términos:

```ts
// domain/calculo/calculadora-presupuesto.ts — no hace cuentas propias
export const CalculadoraPresupuesto = {
  calcularDia(p: Periodo, d: FechaLocal): DiaPresupuesto {
    const t: TerminosDia = {
      arrastre:      p.arrastre.centavos,
      ingresos:      Formulas.suma(p.ingresosHasta(d).map(m => m.monto.centavos)),   // I(≤D)
      fijos:         Formulas.fijosComprometidos(p.fijos.map(f => f.comoTerminos()), d), // F(D)
      gastosPrevios: Formulas.suma(p.gastosAntesDe(d).map(m => m.monto.centavos)),   // V(<D)
      gastoDelDia:   Formulas.suma(p.gastosDel(d).map(m => m.monto.centavos)),       // V(D)
    };
    const dias        = Formulas.diasRestantes(d, p.finEstimado);
    const disponible  = Formulas.disponibleInicio(t);
    const presupuesto = Formulas.presupuestoDia(disponible, dias);
    const saldo       = Formulas.saldoDia(presupuesto, t.gastoDelDia);
    return { /* … */ presupuesto, saldo,
      semaforo: Formulas.semaforo(saldo, presupuesto),
      causa: Formulas.causaDisponibleNegativo(t) };
  },
};

// domain/periodo/estado-fijo.ts — unión discriminada (RN-09, RN-10)
export type EstadoFijo =
  | { readonly tipo: 'pendiente' }
  | { readonly tipo: 'pagado'; readonly real: Monto; readonly fechaPago: FechaLocal }
  | { readonly tipo: 'omitido' };

// domain/periodo/gasto-fijo.ts — valida transiciones, no calcula
export class GastoFijo {
  // `estimado` y `estado` se leen con getters; `_estimado` y `_estado` son privados.

  pagar(fecha: FechaLocal, real: Monto = this.estimado): void {   // RN-10: por defecto, el estimado
    if (this._estado.tipo !== 'pendiente') throw new ReglaNegocioError('RN-09', 'Solo se puede pagar un gasto fijo pendiente.');
    if (!real.esPositivo())                throw new ReglaNegocioError('RN-11', MENSAJE_REAL_MAYOR_A_CERO);
    this._estado = { tipo: 'pagado', real, fechaPago: fecha };   // imposible olvidar un dato
  }
  revertir(): void {
    if (this._estado.tipo === 'pendiente') throw new ReglaNegocioError('RN-09', 'El gasto fijo ya está pendiente.');
    this._estado = { tipo: 'pendiente' };                         // el real y la fecha desaparecen solos
  }
  comoTerminos(): FijoEnFecha {
    const base = { estimado: this.estimado.centavos, fechaAlta: this.fechaAlta };
    return this._estado.tipo === 'pagado'
      ? { ...base, tipo: 'pagado', real: this._estado.real.centavos, fechaPago: this._estado.fechaPago }
      : { ...base, tipo: this._estado.tipo };
  }
}
```
> **Persistencia de la unión.** En SQLite, `GASTO_FIJO` mantiene las columnas `estado`, `real_cent` y `fecha_pago` (sección 7.1). El *mapper* arma la variante según `estado` y rechaza combinaciones inválidas, por ejemplo `pagado` sin `fecha_pago`. Eso se cubre en la suite de contrato.
> Las fórmulas trabajan con `number` en centavos y conservan los decimales que genera la división (RN-24). El redondeo se hace **solo en la presentación**, con un pipe `monto`.
>
> Las funciones del prototipo `calcDay`, `comprometido`, `semaforo` y `resultado` se corresponden con `FormulasDia`, `FormulasFijos`, `FormulasAlertas` y `FormulasCierre`, y sirven de referencia para escribir sus tests.

### 6.4 Capa de aplicación

**Puertos**
```ts
export interface PeriodoRepository {
  abierto(): Promise<Periodo | null>;
  porId(id: PeriodoId): Promise<Periodo | null>;
  cerrados(): Promise<Periodo[]>;                 // con sus movimientos, del último cerrado al primero (RN-44)
  todos(): Promise<Periodo[]>;                    // abiertos y cerrados: usos de los conceptos (RN-16, RN-36)
  guardar(p: Periodo): Promise<void>;             // persiste el agregado completo
}
export interface PlantillaRepository {
  obtener(): Promise<PlantillaFijos>;             // vacía si todavía no tiene elementos
  guardar(plantilla: PlantillaFijos): Promise<void>;   // la reemplaza completa, con su orden
}
export interface CatalogoRepository  {
  obtener(tipo: TipoConcepto): Promise<CatalogoConceptos>;   // vacío si no tiene conceptos
  guardar(c: CatalogoConceptos): Promise<void>;              // solo agrega: nunca borra ni cambia la escritura (RN-38)
}
export interface Reloj       { hoy(): FechaLocal; ahora(): number; }
export interface IdGenerator { nuevo(): string; }
export interface UnitOfWork  { ejecutar<T>(fn: () => Promise<T>): Promise<T>; }   // transacción
```
Se registran con `InjectionToken`s en Angular (`PERIODO_REPOSITORY`, `CATALOGO_REPOSITORY`, `PLANTILLA_REPOSITORY`, `RELOJ`, `ID_GENERATOR`, `UNIT_OF_WORK`), y en los tests se pasan directo por constructor (`puertosEnMemoria()` incluye `catalogos` y `plantilla`).

**Contrato de `CatalogoRepository`** (suite `contracts/catalogo-repository.contract.ts`, con InMemory y Dexie): la clave de cada concepto es `(tipo, normalizado)`, así que no hay duplicados equivalentes y los catálogos de ingresos y de gastos están separados. `guardar` **solo agrega** los conceptos nuevos: nunca borra ni cambia la escritura de los que ya están, aunque el catálogo que llega sea viejo o le falten conceptos (RN-38). En Dexie, el catálogo usa las mismas tablas que la unidad de trabajo, así que el período y el catálogo se guardan en la misma transacción.

**Contrato de `PlantillaRepository`** (suite `contracts/plantilla-repository.contract.ts`, con InMemory y Dexie): hay una sola plantilla. `guardar` la **reemplaza completa**, a diferencia del catálogo, y `obtener` la devuelve en su orden (campo `orden`), como una copia. En Dexie, la tabla `plantilla` está en `tablas`, así que `AgregarFijo` guarda el período, el catálogo y la plantilla en la misma transacción.

**Casos de uso** (cada uno es una clase con un único método `ejecutar`)
| Comando o consulta | Entrada → salida | Coordina |
|---|---|---|
| `IniciarPeriodo` | – → `Periodo` | `GeneradorPeriodo`, `PlantillaRepository` (copia la plantilla, RN-07) y el último período cerrado (`ultimoCerrado`), del que sale el arrastre con `Formulas.arrastreInicial` (RN-25). Se usa para «Iniciar período» y «Nuevo período» (RN-43, RN-44). |
| `ReiniciarPeriodo` | – → `Periodo` | `Periodo.reiniciar` sobre el último cerrado; falla con RN-02 si hay un período abierto y con RN-44 si no hay ninguno cerrado |
| `CambiarFinEstimado` | fecha (`string`, o `null` si está vacía o incompleta) → `FechaLocal`, la fecha guardada, que usa el mensaje de P12 | `Periodo.cambiarFinEstimado` (RN-42). "Hoy" sale de `Reloj.hoy()` al guardar, no al abrir la hoja. |
| `EstadoAppQuery` | – → `EstadoApp`: `sin-periodos` (con el inicio y el fin estimado propuestos, que muestra P01) \| `abierto` \| `post-cierre` (con `inicio`, `fechaCierre`, `hoy`, `resultado`, `tono`, `decision` y `arrastreSiguiente`, que muestra P14) | Decide qué pantalla mostrar: inicio, app normal o bloqueo tras el cierre (RN-43, RN-44) |
| `RegistrarGasto` | DTO (monto en centavos, concepto opcional, categoría y fecha; sin fecha, hoy) → `GastoVariable` | `Periodo` y el catálogo de gastos; `creadoEn` sale de `Reloj.ahora()`. Si el concepto equivale a uno del catálogo, se guarda con su escritura (`escrituraDelCatalogo`); después de las validaciones, `agregarAlCatalogo` agrega el nuevo (RN-37). Todo dentro del mismo `UnitOfWork`. Sin concepto, no toca el catálogo. |
| `EditarGasto` / `EditarIngreso` | id y DTO (con fecha) → el movimiento corregido | `Periodo.editarGasto` / `editarIngreso`, con las mismas validaciones que el alta (RN-17), y el catálogo de su tipo, igual que en el alta (RN-37, visión v1.9) |
| `EliminarGasto` / `EliminarIngreso` | id → `Eliminado` (el movimiento y su lugar) | `Periodo.eliminarGasto` / `eliminarIngreso`. La confirmación la pide la UI (RN-31). |
| `RestaurarGasto` / `RestaurarIngreso` | `Eliminado` → `void` | «Deshacer» (RN-31): el movimiento vuelve a su lugar |
| `RegistrarIngreso` | DTO (monto en centavos, concepto y fecha; sin fecha, hoy) → `Ingreso` | `Periodo` y el catálogo de ingresos, como `RegistrarGasto` (RN-37) |
| `AgregarFijo` | `NuevoFijoDto` (concepto, estimado en centavos o `null`, categoría y `enPlantilla`) → `GastoFijo` | `Periodo.agregarFijo` con fecha de alta hoy (RN-08), el catálogo de gastos como en `RegistrarGasto` (RN-37) y, con `enPlantilla`, `PlantillaFijos.agregar`. Todo en el mismo `UnitOfWork`: si falla la validación, no se guarda nada. |
| `EditarFijo` | id y `EdicionFijoDto` (estimado, real o `null`, `fechaPago` opcional; sin fecha, hoy) → `FijoEditadoDto` (concepto y `diferencia`, o `null` sin real) | «Guardar» de P08 en un solo paso: `Periodo.editarFijo` cambia el estimado y paga, corrige el pago o vuelve a pendiente. La diferencia sale de `Formulas.diferenciaPago`, contra el estimado nuevo. |
| `OmitirFijo` | id → `FijoOmitidoDto` (id, concepto y `liberado`) | `Periodo.omitirFijo`; `liberado` es `Formulas.comprometidoFijo` de hoy, antes de omitir |
| `RevertirFijo` | id → `GastoFijo` | «Incluir este mes» y «Deshacer» del omitir: `Periodo.revertirFijo`, que acepta solo un fijo omitido (RN-09). Volver a pendiente un fijo pagado es cosa de `EditarFijo`. |
| `CerrarPeriodo` | `CierreDto` (`decision`, `fijosAlEstimado` y `confirmado`) → `Periodo` | `Periodo.cerrar` con fecha de cierre = hoy, que sale de `Reloj.hoy()` al confirmar. El resultado sale de `CalculadoraCierre.resumir` y el orden, de `Formulas.siguienteOrdenCierre`, a partir del último cerrado. No crea el período siguiente: eso lo hace `IniciarPeriodo` cuando el usuario elige «Nuevo período». |
| `PanelHoyQuery` | – → `PanelHoyDto` (nombre, fechas, `dia: DiaPresupuesto`, `avisos: ('cargar-ingresos' \| 'cargar-fijos' \| 'fin-estimado-vencido')[]`, `alerta` de RN-22 o `null`, `mostrarTarjeta` (falso sin ingresos por O3, también oculta los últimos días), `gastosHoy` y `ultimosDias` con hasta 7 semáforos) | `CalculadoraPresupuesto` (`calcularDia` y `calcularRango`; la causa de RN-22 sale de `Formulas`), avisos de carga inicial (RN-41): sin ingresos, la alerta es `null`; `cargar-fijos` va después de `cargar-ingresos` y se decide con `Periodo.tieneFijos()`; `fin-estimado-vencido` va siempre último y se decide con `Formulas.pasoFinEstimado` (RN-42) |
| `FijosQuery` | – → `FijosDto` (`inicio` y `hoy` para el rango de la fecha de pago, `fijos: FijoDto[]` en orden de carga, `totales`, `comprometidoHoy` y `sinFijos`), o `null` sin período abierto | `Formulas.totalesFijos` y `Formulas.fijosComprometidos` (RN-12, RN-13); aviso de RN-41 |
| `MovimientosQuery` | – → `MovimientosDto` (rango de fechas, gastos por día con sus totales, ingresos, total de cada lista y `arrastre` del período, que no entra en el total de ingresos) | `ResumenMovimientos` |
| `HistorialQuery` | – → `HistorialDto` del período abierto (`nombre`, `diaDelPeriodo`, `hoy`, `finEstimado`, `conteo: ConteoSemaforos` y `dias: DiaHistorialDto[]`, del más reciente al más antiguo; cada uno con `fecha`, `presupuesto`, `gasto`, `saldo` y `semaforo`), o `null` sin período abierto. Suma `cerrados: PeriodoCerradoResumenDto[]` (`id`, `nombre`, `resultado`, `tono` y `decision`), del último cerrado al primero. | `CalculadoraPresupuesto.calcularRango`, `Formulas.contarSemaforos` y `Formulas.diaDelPeriodo` |
| `PeriodoCerradoQuery` | id → `PeriodoCerradoDto` (lo mismo que la fila de P10, más `conteo` y `dias`, de la fecha de cierre al inicio), o `null` si no existe o está abierto | `CalculadoraPresupuesto.calcularRango` hasta la fecha de cierre y `Formulas.contarSemaforos`, con la misma función que `HistorialQuery` (`aHistorial`) |
| `ResumenCierreQuery` | – → `ResumenCierreDto` (nombre y fechas, términos del resultado, `tono`, `efecto`, `categorias` y `sinReal`), o `null` sin período abierto | `CalculadoraCierre`, `Formulas.tonoResultado` y `Formulas.efectoArrastre` |
| `SugerirConceptosQuery` | tipo, texto y contexto (`ContextoConcepto`: `variable`, por defecto, o `fijo`) → `SugerenciasDto` (`sugerencias`: hasta 5 `SugerenciaDto` con `texto`, `usos` y, solo en los gastos, `categoria`; `conceptoNuevo`: el texto no equivale a ningún concepto, así que se ofrece «Usar «texto»») | `CatalogoConceptos.sugerir`; los usos con `Formulas.contarUsos` sobre los movimientos de `PeriodoRepository.todos()` (ingresos para el catálogo de ingresos; gastos variables y fijos para el de gastos); la categoría con `SugeridorCategoria` sobre los movimientos de todos los períodos: `sugerir` en el contexto `variable` (P05, los fijos no aportan) y `sugerirParaFijo` en el contexto `fijo` (P09), donde la sugerencia **no trae** `categoria` si el concepto no tiene historial. Sin texto, no hay sugerencias. Es una sola consulta: la categoría viaja en cada sugerencia, sin un `sugerirCategoria` aparte. |

Los comandos sobre movimientos fallan con RN-43 si no hay un período abierto (`periodo-abierto.ts`). Todos los comandos siguen el mismo ciclo: **cargar el agregado → invocar el método de dominio → guardar dentro de un `UnitOfWork`**. Ningún comando calcula reglas por su cuenta.

### 6.5 Capa de presentación
```mermaid
classDiagram
  class PeriodoStore {
    <<injectable · signals>>
    -periodo: WritableSignal~Periodo~
    +panelHoy: Signal~PanelHoyDto~
    +historial: Signal~HistorialDto~
    +fijos: Signal~FijosDto~
    +registrarGasto(dto) Promise
    +agregarFijo(dto) Promise~GastoFijo~
    +editarFijo(id, dto) Promise~FijoEditadoDto~
    +omitirFijo(id) Promise~Omision~
    +incluirFijo(id) Promise
    +recargarFijos() Promise
    +recargarHistorial() Promise
    +cambiarFinEstimado(fecha) Promise~FechaLocal~
    +resumenCierre: Signal~ResumenCierreDto~
    +recargarResumenCierre() Promise
    +cerrarPeriodo(dto) Promise
    +reiniciarPeriodo() Promise~string~
    +periodoCerrado(id) Promise~PeriodoCerradoDto~
    +recargar() Promise
  }
  class HoyPage
  class MovimientosPage
  class FijosPage
  class HistorialPage
  class GastoFormSheet
  class ConceptoAutocompleteComponent {
    +etiqueta: input~string~
    +tipo: input~ingreso|gasto~
    +contexto: input~variable|fijo~
    +placeholder: input~string~
    +conError: input~boolean~
    +valor: model~string~
    +elegido: output~ConceptoElegido~
  }
  class IngresoFormSheet
  class FijoFormComponent
  class NuevoFijoComponent
  class AvisoFijosComponent
  class FinEstimadoComponent {
    +hoy: input~FechaLocal~
    +finEstimado: input~FechaLocal~
  }
  class EncabezadoPeriodoComponent {
    +nombre: input~string~
    +dia: input~number~
    +finEstimado: input~FechaLocal~
    +cambiarFin: output~void~
  }
  class CierreComponent
  class PostCierrePage
  class PeriodoCerradoComponent {
    +id: input~string~
  }
  class ConteoSemaforoComponent {
    +conteo: input~ConteoSemaforos~
  }
  class TablaHistorialComponent {
    +dias: input~DiaHistorialDto[]~
  }
  class MontoInputComponent
  class CategoriaChipsComponent
  class SemaforoPillComponent {
    +estado: input~Semaforo~
    +texto: input~string~
  }
  class MontoPipe
  HoyPage --> PeriodoStore
  MovimientosPage --> PeriodoStore
  FijosPage --> PeriodoStore
  HistorialPage --> PeriodoStore
  GastoFormSheet --> PeriodoStore
  GastoFormSheet *-- MontoInputComponent
  GastoFormSheet *-- ConceptoAutocompleteComponent
  GastoFormSheet *-- CategoriaChipsComponent
  IngresoFormSheet *-- MontoInputComponent
  IngresoFormSheet *-- ConceptoAutocompleteComponent
  ConceptoAutocompleteComponent --> PeriodoStore
  HoyPage *-- SemaforoPillComponent
  HoyPage *-- AvisoFijosComponent
  HoyPage *-- EncabezadoPeriodoComponent
  HoyPage ..> FinEstimadoComponent
  HistorialPage *-- EncabezadoPeriodoComponent
  HistorialPage *-- ConteoSemaforoComponent
  HistorialPage *-- TablaHistorialComponent
  HistorialPage ..> PeriodoCerradoComponent
  HistorialPage ..> CierreComponent
  HoyPage ..> CierreComponent
  CierreComponent --> PeriodoStore
  PostCierrePage --> PeriodoStore
  PeriodoCerradoComponent --> PeriodoStore
  PeriodoCerradoComponent *-- ConteoSemaforoComponent
  PeriodoCerradoComponent *-- TablaHistorialComponent
  ConteoSemaforoComponent *-- SemaforoPillComponent
  HistorialPage ..> FinEstimadoComponent
  FinEstimadoComponent --> PeriodoStore
  FijosPage *-- AvisoFijosComponent
  FijosPage ..> FijoFormComponent
  FijosPage ..> NuevoFijoComponent
  FijoFormComponent --> PeriodoStore
  FijoFormComponent *-- MontoInputComponent
  NuevoFijoComponent --> PeriodoStore
  NuevoFijoComponent *-- MontoInputComponent
  NuevoFijoComponent *-- ConceptoAutocompleteComponent
  NuevoFijoComponent *-- CategoriaChipsComponent
```
- **`PeriodoStore`** es la fachada de la UI. Invoca los casos de uso y expone *view models* con `computed()`. Las páginas no tienen lógica de negocio, y ni el store ni los componentes hacen cuentas: los totales y las cifras llegan calculados desde `Formulas` (sección 6.3).
- Las páginas y hojas son componentes standalone con `ChangeDetectionStrategy.OnPush`. Las hojas abren con `ModalController` de Ionic y `breakpoints`, desde `HojasService`, con altura automática (clase `hoja-inferior`). `HojasService` admite **una sola hoja a la vez** (DT-60 del plan): mientras hay una abierta o abriéndose, otra apertura se descarta y devuelve `false`, igual que una hoja cerrada sin guardar. El lugar se libera cuando la hoja empieza a cerrarse o si falla al abrirse. Por eso una hoja no puede abrir otra; hoy ninguna lo hace.
- Ionic se configura con `provideIonicAngular({ useSetInputAPI: true })`, así los datos de una hoja (`componentProps`) llegan a sus *signal inputs* con `setInput`. Ionic reserva la propiedad `modal` en los componentes que abre como hoja: se usa otro nombre para el `ModalController`.
- Los mensajes temporales (toasts) salen de `MensajesService`; `mostrarConDeshacer` agrega «Deshacer» (6 segundos) y avisa si el usuario lo tocó (RN-31), en el momento del toque y sin esperar la animación de salida. Los mensajes se ubican encima de la barra de pestañas (`positionAnchor`, id `barra-pestanas`) cuando está en pantalla. Sus colores salen de `ion-toast.mensaje-temporal`, en `styles.scss`, con tokens propios (`--mp-mensaje-*`) que no cambian en modo oscuro. La confirmación antes de eliminar es un `ion-alert` de `ConfirmarEliminacionService` ("¿Eliminar este movimiento?", con **Cancelar** y **Eliminar**); en Android se ve como el diálogo del sistema. En los tests de componentes, `HojasService`, `MensajesService` y `ConfirmarEliminacionService` se reemplazan por fakes; las hojas, el diálogo y el mensaje reales se cubren con los e2e.
- **Hojas de movimiento (P04, P05):** la misma hoja sirve para el alta y para la edición (input `ingreso` o `gasto`). `formulario-movimiento.ts` reúne lo común: ubicar cada `ReglaNegocioError` debajo de su campo y el flujo confirmar → eliminar → cerrar la hoja → «Deshacer».
- **Fijos (P07, P08, P09):**
  - *`FijosPage`* muestra `store.fijos()` y lo recarga al entrar a la pestaña (`ionViewWillEnter`), porque puede haber cambiado el día.
  - *`FijoFormComponent`* (`app-fijo-form`, P08) recibe `inicio`, `hoy` y `fijo`. *`NuevoFijoComponent`* (`app-nuevo-fijo`, P09) no recibe datos. Las dos usan `ErroresDelFormulario`. El estimado y el real comparten la RN-11: P08 reconoce el error del real por `MENSAJE_REAL_MAYOR_A_CERO` y lo ubica debajo de su campo. Un error de negocio que no es de ningún campo se muestra arriba de los botones.
  - *`AvisoFijosComponent`* (`app-aviso-fijos`) es el aviso de RN-41 que comparten Hoy, donde lleva a `/fijos`, y Fijos, donde abre P09.
  - `MontoInput` tiene un `placeholder` opcional ("Sin cargar" en P08), y `mensajeDeRango` recibe un tercer parámetro opcional con el nombre del campo ("La fecha de pago").
- **Fin estimado e Historial (P12, P10):**
  - *`EncabezadoPeriodoComponent`* (`app-encabezado-periodo`, en `ui/`) es el encabezado de Hoy y de Historial: nombre del período, "Día N" y el botón "Fin estimado dd/mm". Solo emite `cambiarFin`; cada página abre P12.
  - *`FinEstimadoComponent`* (`app-fin-estimado`, P12) recibe `hoy` y `finEstimado`. `hoy` define solo el mínimo del selector: la validación y su mensaje son del dominio, con el día del `Reloj` al guardar. Una fecha vacía o incompleta se pasa como `null`. Las páginas no recargan al cerrarla, porque ya lo hizo el store.
  - *`HistorialPage`* muestra `store.historial()` y lo recarga al entrar a la pestaña (`ionViewWillEnter`), porque puede haber cambiado el día. No cuenta ni calcula. Las píldoras y la tabla son componentes de `ui/` que comparte con P11: `ConteoSemaforoComponent`, que solo elige entre "excedido" y "excedidos", y `TablaHistorialComponent`. La tabla es una `<table>` real; el punto de color va con `aria-hidden` y el estado, como texto oculto en la misma celda. La letra es de 12 px (13,6 px desde 400 px de ancho).
  - *`SemaforoPill`* tiene un `texto` opcional que reemplaza a la etiqueta del estado.
- **Cierre (P13, P14, P11):**
  - *Qué pantalla se ve.* `guards.ts` tiene un guard por estado de `EstadoAppQuery`: `sinPeriodos` (`/inicio`), `conPeriodoAbierto` (las pestañas) y `recienCerrado` (`/cierre`). Cada uno deja entrar solo en su estado y, en los demás, lleva a la pantalla que corresponde. Por eso recargar o escribir otra dirección en P14 vuelve a P14 (RN-44). Toda entrada y salida de P14 usa `replaceUrl: true`, para que Atrás no vuelva a la pantalla anterior.
  - *`CierreComponent`* (P13) no recibe datos: pide `store.recargarResumenCierre()` al abrirse. Hace todo el recorrido, así Hoy e Historial solo la abren: `store.cerrarPeriodo` → `mensajes.descartar()` → cerrar la hoja → `/cierre`. «Resolver en Fijos» cierra la hoja y va a `/fijos`. Los errores de RN-27 y RN-26 van debajo de su casilla; cualquier otro, arriba del botón.
  - *`PostCierrePage`* (P14) muestra el estado `post-cierre`. El mensaje de «Nuevo período» y de «Reiniciar» sale después de navegar, así se ubica encima de las pestañas. El resultado usa `clamp(1.75rem, 9vw, 3rem)`, para que entre en pantallas angostas.
  - *`PeriodoCerradoComponent`* (P11) recibe el `id` y pide el detalle con `store.periodoCerrado(id)`, sin signal en el store, porque es solo de la hoja. Su margen lateral es de 16 px, para que la tabla entre en 360 px.
  - *Hojas largas:* el contenido de P11 y de P13 lleva la clase `ion-content-scroll-host`. Sin ella, Ionic toma el gesto de deslizar el contenido como si fuera para cerrar la hoja.
  - *«Deshacer» y el cierre (RN-31):* `MensajesService.descartar` cierra todos los mensajes con «Deshacer» que estén a la vista. Además, el store cuenta los cierres (`ciclo`): un `deshacer` de antes del cierre no hace nada, tampoco si después se reinicia el período. La cuenta sube solo si el cierre salió bien.
  - *Estilos compartidos:* `cuenta.scss` (la cuenta con sus renglones, en P03 y P13) y `casilla.scss` (la casilla con su texto, en P09 y P13).
- **Clases globales de `styles.scss`** (iteración 5): `.aviso.atencion` (banda amarilla), `.boton-enlace` (botón que se ve como un enlace, con área táctil de 44 px como mínimo), `.titulo-seccion` (título de una tarjeta) y `.solo-lectores` (texto que solo leen los lectores de pantalla).
- **Store:** después de cada cambio, `PeriodoStore` recalcula Hoy, Movimientos, Fijos, Historial y el resumen del cierre, también al cambiar el fin estimado. `cambiarFinEstimado` devuelve la fecha guardada. `eliminarGasto` y `eliminarIngreso` devuelven la función que deshace la eliminación, y `omitirFijo` devuelve `Omision { concepto, liberado, deshacer }`. Un `deshacer` tardío sobre un fijo que ya no está omitido se rechaza con RN-09; la hoja ya está cerrada, así que no se ve ningún mensaje. `cerrarPeriodo` es la excepción a recalcular todo: solo actualiza el estado de la app, porque si no las pantallas quedarían en blanco detrás de la hoja antes de pasar a P14. `reiniciarPeriodo` e `iniciarPeriodo` devuelven el nombre del período, que usa el mensaje.
- **Componentes de UI reutilizables:** `MontoInput` (teclado decimal y parseo en formato es-AR), `ConceptoAutocomplete` (RN-35 a RN-37, con debounce y opción "Usar «x»"), `CategoriaChips` (lista cerrada) y `SemaforoPill`.
- **`ConceptoAutocomplete`** (`app-concepto-autocomplete`, propio: Ionic no trae uno). Vive en `ui/` pero inyecta `PeriodoStore` y busca con `sugerirConceptos(tipo, texto)` o, en P09, `sugerirConceptos(tipo, texto, contexto)`; no calcula ni compara.
  - *Entradas y salidas:* `etiqueta`, `tipo`, `contexto` (`variable` por defecto; `fijo` en P09), `placeholder`, `conError`, el `model` `valor` (texto del campo) y el `output` `elegido: ConceptoElegido { texto, nuevo, categoria? }`. Una sugerencia emite `nuevo: false` con su categoría (en gastos; en P09 falta si el concepto no tiene historial); «Usar «x»» emite `nuevo: true` con el texto limpio (`limpiarTexto`).
  - *Búsqueda:* debounce de 150 ms (`ESPERA_SUGERENCIAS_MS`) con `setTimeout`. Un contador descarta las respuestas de búsquedas anteriores, y el blur y la destrucción del componente cancelan la pendiente. Sin texto no hay lista.
  - *Lista:* `ul role=listbox` **en el flujo, debajo del campo**, como en el prototipo, así que corre hacia abajo lo que sigue (las categorías). Cada opción muestra "1 uso", "N usos" o "0 usos". El campo es un `combobox` con `aria-expanded` y `aria-controls`. La lista **no tiene `aria-label`**: con "Concepto", `getByLabel('Concepto')` encontraba también la lista y rompía el modo estricto de Playwright.
  - *Elección:* en `pointerdown` con `preventDefault`, así el toque no le saca el foco al campo antes de elegir. Elegir cierra la lista, pone el texto en `valor` y emite `elegido`; salir del campo la cierra sin elegir.
  - *En las hojas:* P05 (`tipo="gasto"`) pone la categoría que llega en `elegido` o "Otros" si es nuevo, aunque se haya elegido otra a mano; borrar el texto no la cambia (RN-16, visión v1.9). P04 usa `tipo="ingreso"`. P09 usa `tipo="gasto"` y `contexto="fijo"`: si `elegido` trae categoría, la pone aunque se haya elegido otra a mano; si no trae (sin historial o «Usar»), deja la que estaba. P04 y P05 mantienen la etiqueta "Concepto", el placeholder y `maxlength` 40.
- `MontoPipe` y `FechaCortaPipe` concentran el formato (RN-24).

### 6.6 Flujo de ejemplo: registrar un gasto
```mermaid
sequenceDiagram
  actor U as Usuario
  participant F as GastoFormSheet
  participant S as PeriodoStore
  participant UC as RegistrarGasto
  participant UoW as UnitOfWork
  participant R as PeriodoRepository
  participant C as CatalogoRepository
  participant P as Periodo (dominio)

  U->>F: monto, concepto "Ub"
  F->>S: sugerirConceptos('gasto', "Ub") (después de 150 ms sin teclas)
  S-->>F: SugerenciasDto: Uber · 3 usos · Transporte (RN-16, RN-36), conceptoNuevo
  U->>F: elige "Uber" → la categoría pasa a Transporte
  U->>F: Guardar
  F->>S: registrarGasto(dto)
  S->>UC: ejecutar(dto)
  UC->>UoW: ejecutar(...)
  UoW->>R: abierto()
  UoW->>C: obtener('gasto')
  UC->>UC: escrituraDelCatalogo(catalogo, "Uber") (RN-34, RN-37)
  UC->>P: registrarGasto({fecha, monto, concepto, categoria}, hoy)
  P-->>UC: ok o ReglaNegocioError(RN-04)
  UoW->>R: guardar(periodo)
  UC->>C: agregarAlCatalogo: catalogo.registrar("Uber") y guardar(catalogo) (RN-37, solo agrega)
  UC-->>S: ok
  S->>S: recargar() → los computed se recalculan
  S-->>F: cerrar la hoja y mostrar un toast
```

---

## 7. Modelo de persistencia

### 7.1 Esquema relacional (SQLite)
Los montos se guardan como `INTEGER` en centavos y las fechas como `TEXT` ISO `YYYY-MM-DD`.

```mermaid
erDiagram
  PERIODO ||--o{ INGRESO : tiene
  PERIODO ||--o{ GASTO_FIJO : tiene
  PERIODO ||--o{ GASTO_VARIABLE : tiene
  PERIODO {
    text id PK
    text inicio
    text fin_estimado
    text fecha_cierre "null si abierto"
    text estado "abierto|cerrado"
    int arrastre_cent
    int resultado_cent "null si abierto"
    text decision "arrastrar|descartar|null"
    int orden_cierre "null si abierto"
  }
  INGRESO {
    text id PK
    text periodo_id FK
    text fecha
    text concepto
    int monto_cent
  }
  GASTO_FIJO {
    text id PK
    text periodo_id FK
    text concepto
    text categoria
    int estimado_cent
    int real_cent
    text estado "pendiente|pagado|omitido"
    text fecha_alta
    text fecha_pago
  }
  GASTO_VARIABLE {
    text id PK
    text periodo_id FK
    text fecha
    text concepto "nullable"
    text categoria
    int monto_cent
    int creado_en
  }
  PLANTILLA_ITEM {
    text id PK
    text concepto
    text categoria
    int estimado_cent
    int orden
  }
  CONCEPTO {
    text tipo PK "ingreso|gasto"
    text normalizado PK
    text texto
  }
  CONFIG {
    text clave PK
    text valor
  }
```
- **Índices:** `GASTO_VARIABLE(periodo_id, fecha)`, `INGRESO(periodo_id, fecha)` y un índice único parcial `PERIODO(estado) WHERE estado='abierto'`, que hace cumplir RN-02 a nivel de base.
- `CONCEPTO` tiene la clave compuesta `(tipo, normalizado)`, que impide duplicados equivalentes (RN-37).
- `CONFIG` guarda la moneda (ARS fija en el MVP, D14 del documento de visión) y la versión del esquema. No hay día de inicio configurado: los períodos son manuales (RN-01).
- Al reiniciar un período (RN-44) se ponen en `null` `fecha_cierre`, `resultado_cent`, `decision` y `orden_cierre`, y el estado vuelve a `abierto`. El índice único parcial impide reiniciar si ya hay otro período abierto.
- **No se guarda ningún dato calculado** (ni presupuesto ni saldo), por RN-17. El único valor derivado que se persiste es `resultado_cent`, porque al cerrar el período queda como dato de solo lectura (RN-05, RN-28).
- `orden_cierre` numera los cierres (1, 2, 3…) y define cuál es el último período cerrado (RN-44). No alcanza con la fecha, porque puede haber dos cierres el mismo día, ni con la hora, que puede retroceder si se cambia la del teléfono. No contradice RN-17: es un dato del cierre, no una cifra que salga de los montos.

### 7.2 Estrategia
- **Guardado por agregado:** `PeriodoRepository.guardar` reescribe el período y sus hijos dentro de una transacción. Un período tiene a lo sumo unos cientos de filas, así que la simplicidad pesa más que la optimización.
- **Mappers** separados (`PeriodoMapper.toRow` / `fromRow`) mantienen el dominio libre de detalles de base de datos.
- **Migraciones** versionadas en `infrastructure/persistence/sqlite/migrations/NNN-descripcion.ts`, que se ejecutan al iniciar.
- **Web/e2e:** Dexie con las mismas tablas como stores. Versión 2 del esquema (iteración 2): los gastos variables guardan la categoría, y la migración pone "Otros" a los que no la tienen (DT-6). Versión 3 (iteración 3): tabla `conceptos` con la clave compuesta `[tipo+normalizado]` y un índice por `tipo`, como `CONCEPTO` en SQLite, que se suma a `tablas` para que la unidad de trabajo abarque el período y el catálogo. Su migración pasa al catálogo los conceptos de los movimientos que ya existen: los de los ingresos al catálogo de ingresos y, en este orden, los de los gastos variables y los de los fijos al de gastos. Dentro de cada tabla los recorre en el orden en que se cargaron (`orden` y, en los gastos variables, `creadoEn`) y deja la escritura del primero; entre tablas, gana la del gasto variable. Guarda el texto y su forma normalizada (la del dominio) y no toca los movimientos. Versión 4 (iteración 4): tabla `plantilla` con clave `id`, como `PLANTILLA_ITEM`, sumada también a `tablas`, y categoría en los gastos fijos; la migración pone "Otros" (`CATEGORIA_POR_DEFECTO`) a los fijos que no la tienen y no toca el resto. Versión 5 (iteración 6): los períodos guardan `resultadoCent`, `decision` y `ordenCierre`, sin tablas ni índices nuevos; la migración completa con `null` los que falten. El mapper rechaza un período cerrado al que le falte alguno de esos datos; ninguna versión anterior de la app podía cerrar períodos, así que no hay datos viejos en ese caso. La migración se probó también en Chrome, con datos inventados de la versión 4, sin pérdidas; una versión anterior de la app puede abrir después esa base, con la salvedad del plan de construcción (sección 10, casos conocidos). La misma **suite de contrato** (sección 9.4) valida las tres implementaciones de repositorio.

### 7.3 Rendimiento del cálculo
`calcularRango` para un período de 31 días con unos 500 movimientos es O(días × movimientos), del orden de 15.000 operaciones: no hace falta optimizar. Si en el futuro hiciera falta, se usan sumas acumuladas por fecha (O(días + movimientos)) sin cambiar la API. Desde la iteración 5 cada cambio lo corre dos veces, para Hoy y para el Historial, y tampoco hace falta optimizar. Desde la iteración 6, recalcular el Historial también lee todos los períodos cerrados con sus movimientos, para la lista de P10; no se midió con muchos períodos. En el teléfono se mira en la iteración 7.

---

## 8. Vista física y despliegue

```
┌──────────────── Teléfono Android ────────────────┐
│  App Capacitor                                   │
│   ├─ WebView: bundle Angular + Ionic             │
│   └─ Plugin SQLite ─────► month_planner.db       │
└──────────────────────────────────────────────────┘
        ▲ build
┌───────┴────── CI (GitHub Actions) ───────────────┐
│ lint → unit (Vitest) → coverage gate → e2e (PW)  │
│ → ng build → cap sync → APK de Android           │
└──────────────────────────────────────────────────┘
```
- Sin servidor ni datos en la nube en el MVP.
- **Distribución (D15):** APK de producción (*release*) firmado con una clave propia, que se instala a mano en el teléfono. Las actualizaciones se firman con la misma clave, así que se instalan encima sin perder los datos. La clave (*keystore*) y sus contraseñas se guardan fuera del repositorio, en el gestor de contraseñas del usuario. Si se pierde, no se puede actualizar la app sin desinstalarla. Google Play queda fuera del MVP.
- **Respaldo:** en el MVP se usa el respaldo del sistema operativo (Android Auto Backup). La exportación queda para después.

### Repositorio y control de versiones

> Estado: **repositorio local creado en la iteración 0** (14/11/2026), con la identidad configurada solo en el repositorio. El commit inicial y el remoto los hace el usuario.

| Tema | Decisión |
|---|---|
| Repositorio local | `git init` en la raíz del proyecto. Rama principal `main`. |
| Remoto | GitHub, en la **cuenta personal** del usuario. Repositorio **privado**, sin colaboradores. Nombre propuesto: `month-planner`. |
| Identidad de los commits | **Mail personal** del usuario, configurado **solo para este repositorio** (`git config user.name` y `git config user.email`, sin `--global`). La configuración global del equipo no se toca. |
| Autenticación | GitHub CLI (`gh`). La instalación y el `gh auth login` los hace el usuario en su equipo; el asistente usa esa sesión y nunca maneja tokens ni contraseñas. |
| Creación del remoto | `gh repo create month-planner --private --source . --remote origin --push`, después del primer commit. |
| Flujo de trabajo | Una rama por iteración (`iteracion-N-<nombre>`, plan de construcción, sección 1), PR hacia `main` con el CI en verde como condición para mergear y merge con squash. Commits con Conventional Commits (sección 10). |
| `.gitignore` | `node_modules/`, `dist/`, `www/`, `.angular/`, `coverage/`, `playwright-report/`, `test-results/` y los directorios de build de `android/` e `ios/`, y los archivos de firma (`*.jks`, `*.keystore`, `keystore.properties`). |
| Archivos de referencia | `docs/Gasto Diario.xlsx` puede tener datos personales: **no se versiona** (decisión del usuario en la iteración 0) y está en el `.gitignore`. |

---

## 9. Estrategia test first

### 9.1 Principios
1. **Ningún código de producción sin un test que falle antes.** Ciclo *rojo → verde → refactor*.
2. **Cada regla de negocio tiene al menos un test con nombre trazable**, por ejemplo `it('RN-12: un fijo pagado compromete el monto real desde la fecha de pago')`.
3. **El documento funcional es la fuente de los casos de prueba.** El ejemplo de la sección 7 del documento funcional es un *golden test* obligatorio.
4. **Los tests no dependen del reloj, de la base ni de Angular** para probar reglas: se usan `RelojFijo`, repositorios en memoria y *builders*.
5. **Se testea comportamiento, no implementación.** Se verifican salidas y errores (`codigo` RN-xx), no llamadas internas.

### 9.2 Ciclo de trabajo por historia
```
1. Elegir la regla o criterio de aceptación (RN-xx / Fxx)
2. Escribir el test de dominio (rojo)       → domain/**/x.spec.ts
3. Implementar lo mínimo (verde) y refactorizar
4. Escribir el test del caso de uso (rojo)   → application/**/x.spec.ts con repos en memoria
5. Implementar el caso de uso (verde)
6. Escribir el test de componente o store (rojo) → presentation/**/x.spec.ts
7. Implementar la UI (verde)
8. Si es un flujo crítico: escenario e2e Playwright
9. PR: CI en verde y trazabilidad actualizada (sección 9.6)
```

### 9.3 Pirámide y metas
| Nivel | Qué cubre | Herramienta | Proporción aprox. | Meta de cobertura |
|---|---|---|---|---|
| Unitario de dominio | Value objects, entidades, servicios: **todas las RN** | Vitest | 65 % | **100 % de líneas y ramas** (bloquea el merge) |
| Casos de uso | Orquestación, transacciones, alta implícita, cierre y apertura | Vitest + repos en memoria | 20 % | ≥ 90 % |
| Contrato de repositorios | Misma suite contra InMemory, Dexie (`fake-indexeddb`) y SQLite (`sql.js`) | Vitest | 5 % | Todas las operaciones del puerto |
| Componentes y stores | Formularios, autocompletado, validaciones visibles, view models | Vitest + Angular Testing Library | 8 % | ≥ 80 % |
| End-to-end | Flujos críticos sobre el build web | Playwright | 2 % | Los escenarios E2E-01 a E2E-14 |

### 9.4 Herramientas de soporte (`src/testing/`)
| Utilidad | Uso |
|---|---|
| `RelojFijo` | `new RelojFijo('2026-11-12')`, con `avanzar(n)` para simular días. Vive en `infrastructure/system/` porque también lo usa el build de desarrollo (`?hoy=`). |
| `puertosEnMemoria(hoy)` | Repositorio y unidad de trabajo en memoria, `RelojFijo` e `IdSecuencial`, listos para casos de uso y componentes. Incluye los catálogos y la plantilla. |
| `IdSecuencial` | IDs predecibles (`id-1`, `id-2`…). |
| Builders | `unPeriodo().desde('2026-11-01').hasta('2026-11-30').conIngreso('2026-11-01', 300_000).conFijo(f => f.estimado(140_000)).build()`; `cerradoEl('2026-11-30', { resultado, decision, orden })`, con el resultado en pesos; `unPeriodoComoElDeLaVision(gastoDel02)`, el ejemplo de la visión §7; `unCatalogo('gasto', 'Uber', 'Super')` y `textosDe(catalogo)` (`catalogo.builder.ts`); `unFijo().categoria('Salud')` (por defecto "Hogar"); `unaPlantilla().con('Alquiler', 140_000).build()`, `unItem(…)` e `itemsDe(plantilla)` (`plantilla.builder.ts`) |
| `InMemory*Repository` | Implementaciones de puertos para tests de casos de uso (períodos, catálogos y plantilla). |
| `describeContratoPeriodoRepository(nombre, crear)` | Suite compartida que valida cualquier implementación de `PeriodoRepository` (incluidos `todos()` y `cerrados()`). `describeContratoCatalogoRepository` y `describeContratoPlantillaRepository` hacen lo mismo con `CatalogoRepository` y `PlantillaRepository`. |
| Matchers propios | `expect(monto).toEqualMonto(5000)` y `expect(fn).toThrowRegla('RN-04')`. |

### 9.5 Ejemplos de tests escritos primero
```ts
// domain/calculo/calculadora-presupuesto.spec.ts
describe('CalculadoraPresupuesto — ejemplo del documento funcional §7 (golden)', () => {
  const periodo = unPeriodo().desde('2026-11-01').hasta('2026-11-30')
    .conIngreso('2026-11-01', 300_000)
    .conFijo(f => f.concepto('Alquiler').estimado(140_000))
    .conFijo(f => f.id('luz').concepto('Luz').estimado(10_000).pagado(8_000, '2026-11-03'))
    .conGasto('2026-11-01', 4_000)
    .conGasto('2026-11-02', 7_000)
    .build();

  it.each`
    dia             | disponible | presupuesto | saldo       | semaforo
    ${'2026-11-01'} | ${150_000} | ${5_000}    | ${1_000}    | ${'ok'}
    ${'2026-11-02'} | ${146_000} | ${5_034.48} | ${-1_965.52}| ${'bad'}
    ${'2026-11-03'} | ${141_000} | ${5_035.71} | ${5_035.71} | ${'ok'}
  `('RN-19: día $dia', ({ dia, disponible, presupuesto, saldo, semaforo }) => {
    const r = CalculadoraPresupuesto.calcularDia(periodo, FechaLocal.de(dia));
    expect(r.disponibleInicio).toBeCloseToPesos(disponible);
    expect(r.presupuesto).toBeCloseToPesos(presupuesto, 2);
    expect(r.saldo).toBeCloseToPesos(saldo, 2);
    expect(r.semaforo).toBe(semaforo);
  });

  it('RN-17: corregir el gasto del 02/11 recalcula los días siguientes', () => {
    periodo.editarGasto(idDelGasto('2026-11-02'), { monto: Monto.de(5_000) }, FechaLocal.de('2026-11-03'));
    const r = CalculadoraPresupuesto.calcularDia(periodo, FechaLocal.de('2026-11-03'));
    expect(r.disponibleInicio).toBeCloseToPesos(143_000);
  });
});

// domain/calculo/formulas/fijos.spec.ts — tablas de casos, sin armar períodos
describe('FormulasFijos', () => {
  const base = { estimado: 10_000, fechaAlta: fecha('2026-11-01') };
  const pendiente: FijoEnFecha = { ...base, tipo: 'pendiente' };
  const pagado:    FijoEnFecha = { ...base, tipo: 'pagado', real: 8_000, fechaPago: fecha('2026-11-03') };
  const omitido:   FijoEnFecha = { ...base, tipo: 'omitido' };
  const altaTarde: FijoEnFecha = { ...pendiente, fechaAlta: fecha('2026-11-10') };

  it.each`
    caso                        | f            | dia             | esperado
    ${'pendiente → estimado'}   | ${pendiente} | ${'2026-11-05'} | ${10_000}
    ${'pagado, antes del pago'} | ${pagado}    | ${'2026-11-02'} | ${10_000}
    ${'pagado, desde el pago'}  | ${pagado}    | ${'2026-11-03'} | ${8_000}
    ${'alta posterior a D'}     | ${altaTarde} | ${'2026-11-09'} | ${0}
    ${'omitido'}                | ${omitido}   | ${'2026-11-05'} | ${0}
  `('RN-12: $caso', ({ f, dia, esperado }) => {
    expect(FormulasFijos.comprometidoFijo(f, fecha(dia))).toBe(esperado);
  });
});

// domain/calculo/formulas/alertas.spec.ts
describe('FormulasAlertas', () => {
  it.each`
    saldo    | presupuesto | esperado
    ${-1}    | ${5000}     | ${'bad'}
    ${0}     | ${5000}     | ${'warn'}
    ${999}   | ${5000}     | ${'warn'}
    ${1000}  | ${5000}     | ${'ok'}
    ${0}     | ${0}        | ${'warn'}
    ${-100}  | ${-50}      | ${'bad'}
  `('RN-21: saldo $saldo / presupuesto $presupuesto → $esperado', ({ saldo, presupuesto, esperado }) => {
    expect(FormulasAlertas.semaforo(saldo, presupuesto)).toBe(esperado);
  });
});

// domain/calculo/formulas/dia.spec.ts
describe('FormulasDia', () => {
  it.each`
    dia             | fin             | esperado
    ${'2026-11-01'} | ${'2026-11-30'} | ${30}
    ${'2026-11-30'} | ${'2026-11-30'} | ${1}
    ${'2026-12-02'} | ${'2026-11-30'} | ${1}
  `('RN-18: días restantes del $dia con fin $fin → $esperado', ({ dia, fin, esperado }) => {
    expect(FormulasDia.diasRestantes(fecha(dia), fecha(fin))).toBe(esperado);
  });
});

// domain/periodo/gasto-fijo.spec.ts — solo transiciones y validaciones
describe('GastoFijo', () => {
  it('RN-09: no se puede pagar un fijo omitido', () => {
    const f = unFijo().omitido().build();
    expect(() => f.pagar(fecha('2026-11-05'), Monto.de(1))).toThrowRegla('RN-09');
  });
  it('RN-10: al revertir un pago, el fijo queda pendiente sin real ni fecha de pago', () => {
    const f = unFijo().pagado(8_000, '2026-11-03').build();
    f.revertir();
    expect(f.comoTerminos()).toEqual({ tipo: 'pendiente', estimado: 10_000, fechaAlta: fecha('2026-11-01') });
  });
});
```

### 9.6 Catálogo de pruebas y trazabilidad (RN → clase → test)
| Regla | Clase responsable | Archivo de test | Casos mínimos |
|---|---|---|---|
| RN-01, RN-02 | `GeneradorPeriodo`, `IniciarPeriodo`, `ReiniciarPeriodo`, repositorios, P14 | `generador-periodo.spec.ts`, `iniciar-periodo.spec.ts`, `reiniciar-periodo.spec.ts`, `post-cierre.page.spec.ts`, `contracts/periodo-repository.contract.ts` | Inicio = hoy; no iniciar con otro período abierto; nuevo período el mismo día del cierre anterior |
| RN-03, RN-04 | `Periodo`, `RegistrarIngreso`, `EditarFijo`, `FijosQuery`, hojas P04 y P08 | `periodo.spec.ts`, `registrar-ingreso.spec.ts`, `ingreso-form.component.spec.ts`, `editar-fijo.spec.ts`, `fijos.query.spec.ts`, `fijo-form.component.spec.ts`, `fijos.page.spec.ts` | Fecha anterior al inicio; fecha futura; fecha de pago de un fijo con su propio mensaje, vacía o incompleta, y anterior a la fecha de alta; el rango se actualiza si cambia el día |
| RN-05, RN-06 | `Periodo`, P11 | `periodo.spec.ts`, `periodo-cerrado.component.spec.ts` | Período cerrado rechaza cambios, también agregar, editar, omitir e incluir fijos y cambiar el fin estimado (antes que RN-42); transiciones abierto → cerrado → abierto (solo con reinicio); no se cierra dos veces ni se reinicia uno abierto; el detalle de un cerrado solo se puede cerrar |
| RN-42 | `FormulasFechas`, `GeneradorPeriodo`, `Periodo`, `CalculadoraPresupuesto`, `CambiarFinEstimado`, `PanelHoyQuery`, repositorios, store, `EncabezadoPeriodoComponent`, P02, P10 y hoja P12 | `formulas/fechas.spec.ts`, `formulas/index.spec.ts`, `generador-periodo.spec.ts`, `periodo.spec.ts`, `calculadora-presupuesto.spec.ts`, `cambiar-fin-estimado.spec.ts`, `panel-hoy.query.spec.ts`, `contracts/periodo-repository.contract.ts`, `periodo.store.spec.ts`, `fin-estimado.component.spec.ts`, `encabezado-periodo.component.spec.ts`, `hoy.page.spec.ts`, `historial.page.spec.ts`, `reiniciar-periodo.spec.ts`, `desglose-sheet.component.spec.ts`, `e2e/reinicio.spec.ts` (E2E-08), `e2e/fin-estimado.spec.ts` (E2E-09), `e2e/contraste.spec.ts` | Fin por defecto en `fechas.spec.ts` (01/11 → 30/11, 15/11 → 14/12, 31/01 → 27/02); cambio solo a hoy o después; vacía o incompleta, con el mismo mensaje; la misma fecha y una muy lejana; vale el día real al guardar; una fecha inválida no guarda nada; persiste al recargar y conserva los movimientos; el cambio recalcula el histórico; días restantes = 1 después del fin estimado, con "1 (solo hoy)" en P02; al reiniciar se conserva el fin estimado; el aviso empieza el día siguiente al fin, va último, abre P12 y desaparece al cambiar la fecha |
| RN-45 | `Periodo`, `PanelHoyQuery`, `HistorialQuery`, `PeriodoCerradoQuery`, `ResumenCierreQuery`, store, `EncabezadoPeriodoComponent`, P02, P11 y P14 | `periodo.spec.ts`, `panel-hoy.query.spec.ts`, `historial.query.spec.ts`, `periodo.store.spec.ts`, `encabezado-periodo.component.spec.ts`, `hoy.page.spec.ts`, `periodo-cerrado.query.spec.ts`, `resumen-cierre.query.spec.ts`, `post-cierre.page.spec.ts`, `periodo-cerrado.component.spec.ts`, `e2e/fin-estimado.spec.ts` (E2E-09), `e2e/periodos-cerrados.spec.ts` (E2E-13) | Abierto: "Período del 01/11 al 30/11" con el fin estimado; cambia al cambiar el fin estimado; cerrado: usa la fecha de cierre; formato dd/mm |
| RN-43, RN-44 | `EstadoAppQuery`, `IniciarPeriodo`, `ReiniciarPeriodo`, `CerrarPeriodo`, `CambiarFinEstimado`, `HistorialQuery`, `ResumenCierreQuery`, `Periodo`, repositorios, store, guards, P01, P13 y P14 | `estado-app.query.spec.ts`, `app.spec.ts`, `inicio.page.spec.ts`, `cambiar-fin-estimado.spec.ts`, `historial.query.spec.ts`, `reiniciar-periodo.spec.ts`, `cerrar-periodo.spec.ts`, `resumen-cierre.query.spec.ts`, `periodo.spec.ts`, `guards.spec.ts`, `cierre.component.spec.ts`, `post-cierre.page.spec.ts`, `periodo.store.spec.ts`, `dexie-periodo.repository.spec.ts`, `contracts/periodo-repository.contract.ts`, `e2e/reinicio.spec.ts` (E2E-08), `e2e/cierre.spec.ts` (E2E-11), `e2e/doble-clic.spec.ts` (E2E-14) | Sin períodos → «sin-periodos»; sin período abierto no se cambia el fin estimado ni hay historial; tras cerrar → «post-cierre»; Nuevo período con arrastre y plantilla; Reiniciar restaura movimientos y borra cierre, resultado y decisión; no se reinicia con otro abierto ni sin cerrados; el último es el que se cerró después, aunque haya dos el mismo día; P14 no se puede saltear con Atrás, recargando ni con otra dirección; después de cerrar con un doble clic no queda ninguna hoja sobre P14 |
| RN-07 | `PlantillaFijos`, `ItemPlantilla`, `GeneradorPeriodo`, `Periodo.iniciar`, `IniciarPeriodo`, `AgregarFijo`, `PlantillaRepository`, store, hoja P09 | `plantilla-fijos.spec.ts`, `item-plantilla.spec.ts`, `generador-periodo.spec.ts`, `periodo.spec.ts`, `iniciar-periodo.spec.ts`, `agregar-fijo.spec.ts`, `contracts/plantilla-repository.contract.ts`, `in-memory-plantilla.repository.spec.ts`, `dexie-plantilla.repository.spec.ts`, `periodo.store.spec.ts`, `nuevo-fijo.component.spec.ts`, `e2e/cierre.spec.ts` (E2E-05) | Cada elemento genera un fijo pendiente con fecha de alta = inicio, id nuevo y en su orden; plantilla vacía; casilla tildada y destildada; sin conceptos equivalentes repetidos; guardar reemplaza y conserva el orden; período, catálogo y plantilla en la misma transacción. |
| RN-08 | `Periodo`, `AgregarFijo`, hoja P09 | `periodo.spec.ts`, `agregar-fijo.spec.ts`, `nuevo-fijo.component.spec.ts` | Alta a mitad del período con fecha de alta hoy |
| RN-09 a RN-11 | `GastoFijo`, `EstadoFijo`, `Periodo`, `EditarFijo`, `OmitirFijo`, `RevertirFijo`, `AgregarFijo`, `ItemPlantilla`, store, hojas P08 y P09 | `gasto-fijo.spec.ts`, `periodo.spec.ts`, `editar-fijo.spec.ts`, `omitir-fijo.spec.ts`, `revertir-fijo.spec.ts`, `agregar-fijo.spec.ts`, `item-plantilla.spec.ts`, `periodo.store.spec.ts`, `fijo-form.component.spec.ts`, `nuevo-fijo.component.spec.ts`, `e2e/fijos.spec.ts` | Todas las transiciones válidas e inválidas; al revertir desaparecen el real y la fecha de pago; valores por defecto del pago; corregir y borrar un pago; una edición inválida no cambia nada; con el real cargado no se puede omitir; un «Deshacer» tardío no borra un pago; estimado ≥ 0 y real > 0, cada error debajo de su campo |
| RN-12, RN-13 | `FormulasFijos`, `PanelHoyQuery`, `FijosQuery`, `EditarFijo`, `OmitirFijo`, `CalculadoraCierre`, `ResumenCierreQuery`, store, P02, P03, P07 y P08 | `formulas/fijos.spec.ts`, `panel-hoy.query.spec.ts`, `fijos.query.spec.ts`, `editar-fijo.spec.ts`, `omitir-fijo.spec.ts`, `calculadora-cierre.spec.ts`, `resumen-cierre.query.spec.ts`, `periodo.store.spec.ts`, `hoy.page.spec.ts`, `desglose-sheet.component.spec.ts`, `fijos.page.spec.ts`, `fijo-form.component.spec.ts`, `e2e/fijos.spec.ts` (E2E-04) | Estimado, real antes y después del pago, omitido, alta posterior; suma de varios fijos; pagar menos sube el presupuesto desde la fecha de pago; mensajes de diferencia; lo liberado al omitir; línea de fijos en el desglose; comprometido y estimado total al cerrar |
| F03 (fila Total) | `FormulasFijos`, `FijosQuery`, P07 | `formulas/fijos.spec.ts`, `fijos.query.spec.ts`, `fijos.page.spec.ts`, `e2e/fijos.spec.ts`, `e2e/listas-largas.spec.ts` (E2E-10) | Estimado de los no omitidos y real de los pagados; sin fijos, cero; columnas, "—", tachado y "Omitido"; 15 fijos en 360 × 640; montos enteros con un concepto de 40 caracteres |
| RN-14, RN-15 | `Ingreso`, `GastoVariable`, `Periodo`, `RegistrarIngreso`, `RegistrarGasto` | `ingreso.spec.ts`, `gasto-variable.spec.ts`, `periodo.spec.ts`, `registrar-ingreso.spec.ts`, `registrar-gasto.spec.ts`, `calculadora-presupuesto.spec.ts` | Monto > 0; fecha por defecto hoy; vigencia desde la fecha |
| RN-16 | `SugeridorCategoria`, `SugerirConceptosQuery`, store, `ConceptoAutocomplete`, hojas P05 y P09 | `sugeridor-categoria.spec.ts`, `sugerir-conceptos.query.spec.ts`, `periodo.store.spec.ts`, `concepto-autocomplete.component.spec.ts`, `gasto-form.component.spec.ts`, `nuevo-fijo.component.spec.ts`, `categoria.spec.ts`, `e2e/concepto-existente.spec.ts` (E2E-02), `e2e/concepto-nuevo.spec.ts` (E2E-03) | La fecha más reciente gana; desempate por `creadoEn`; comparación por equivalencia; concepto nuevo o sin concepto → Otros; gastos de todos los períodos y los fijos sin categoría; elegir una sugerencia pone su categoría aunque se haya elegido otra; «Usar» → Otros; borrar el concepto no la cambia; se puede cambiar después. En P09: gana el fijo más reciente, después el último gasto variable; con historial reemplaza a la elegida, y sin historial o con «Usar» queda la que estaba |
| RN-18 a RN-20 | `FormulasDia` | `formulas/dia.spec.ts` | Días restantes (fin estimado, después del fin); disponible, presupuesto y saldo con tablas de casos; disponible del período |
| RN-17 a RN-20 | `CalculadoraPresupuesto` | `calculadora-presupuesto.spec.ts` | **Golden §7**; recálculo tras editar; días sin gastos; último día (÷1); §7 con el fin estimado alargado, acortado y vencido |
| F08 (RN-17, RN-19) | `HistorialQuery`, `PeriodoCerradoQuery`, store, `TablaHistorialComponent`, P02, P10 y P11 | `historial.query.spec.ts`, `periodo.store.spec.ts`, `historial.page.spec.ts`, `hoy.page.spec.ts`, `cambiar-fin-estimado.spec.ts`, `periodo-cerrado.query.spec.ts`, `periodo-cerrado.component.spec.ts`, `tabla-historial.component.spec.ts`, `e2e/historial.spec.ts`, `e2e/fin-estimado.spec.ts` (E2E-09), `e2e/listas-largas.spec.ts` (E2E-10), `e2e/periodos-cerrados.spec.ts` (E2E-13) | Una fila por día, de hoy al inicio, incluidos los días sin gastos; una sola fila el primer día; corregir un gasto viejo cambia ese día y los siguientes; cada cambio de gastos, fijos o fin estimado lo recalcula; al volver a la pestaña se recalcula; "Historial ›" desde Hoy, oculto sin ingresos; 60 días en 360 × 640; períodos cerrados del último al primero, sin sección si no hay; detalle hasta la fecha de cierre |
| RN-21 | `FormulasAlertas`, `HistorialQuery`, `SemaforoPill`, `ConteoSemaforoComponent`, `TablaHistorialComponent`, P10 y P11 | `formulas/alertas.spec.ts`, `formulas/index.spec.ts`, `historial.query.spec.ts`, `semaforo-pill.component.spec.ts`, `historial.page.spec.ts`, `conteo-semaforo.component.spec.ts`, `tabla-historial.component.spec.ts`, `periodo-cerrado.component.spec.ts`, `e2e/historial.spec.ts`, `e2e/contraste.spec.ts` | Bordes 0 %, 20 %, negativos, presupuesto ≤ 0; etiquetas "En ritmo", "Al límite" y "Te pasaste"; conteo de días por estado, vacío y con "1 excedido"; sin ingresos, "al límite"; las píldoras y los colores del saldo se leen en claro y en oscuro |
| RN-22 | `FormulasAlertas`, `PanelHoyQuery`, P02 | `formulas/alertas.spec.ts`, `panel-hoy.query.spec.ts`, `hoy.page.spec.ts`, `e2e/fijos.spec.ts` (causa por fijos) | Causa "fijos > ingresos" frente a "ritmo de gasto"; sin causa si el disponible del período es ≥ 0; aparece en el momento con el gasto de hoy (visión v1.8); sin ingresos va el aviso de RN-41 |
| RN-41 | `Periodo`, `PanelHoyQuery`, `FijosQuery`, `IniciarPeriodo`, `PeriodoStore`, `AvisoFijosComponent`, P02 y P07 | `periodo.spec.ts`, `panel-hoy.query.spec.ts`, `fijos.query.spec.ts`, `generador-periodo.spec.ts`, `iniciar-periodo.spec.ts`, `periodo.store.spec.ts`, `hoy.page.spec.ts`, `fijos.page.spec.ts`, `e2e/fijos.spec.ts` (E2E-01), `e2e/cierre.spec.ts` | Sin ingresos → aviso de ingresos y sin alerta de RN-22; sin fijos → aviso de fijos en Hoy y en Fijos; un fijo omitido alcanza para ocultarlo; los avisos desaparecen al cargar el primero; un período abierto con plantilla no muestra el aviso de fijos; con arrastre negativo y sin ingresos, solo el aviso de ingresos |
| RN-24 | `MontoPipe`, `Monto`, `FormulasDia`, `TablaHistorialComponent`, P10 y P13 | `monto.pipe.spec.ts`, `monto.spec.ts`, `formulas/dia.spec.ts`, `historial.page.spec.ts`, `tabla-historial.component.spec.ts`, `e2e/historial.spec.ts`, `e2e/cierre.spec.ts` | Redondeo solo al mostrar, a pesos enteros; nunca "-$ 0"; montos de 8 cifras con signo enteros en la tabla del historial a 360 px; precisión completa en el cálculo; hasta 2 decimales al cargar |
| RN-25, RN-28 (fórmulas) | `FormulasCierre` | `formulas/cierre.spec.ts`, `formulas/index.spec.ts` | Resultado positivo, negativo y cero; arrastre con «arrastrar» y con «descartar»; primer período sin arrastre; si suma, resta o no cambia; color (el cero, en verde); largo de las barras; número del próximo cierre |
| RN-25 a RN-28 | `Periodo.cerrar`, `CalculadoraCierre`, `GeneradorPeriodo`, `CerrarPeriodo`, `IniciarPeriodo`, consultas, mappers, store, P02, P06, P10, P11, P13 y P14 | `periodo.spec.ts`, `calculadora-cierre.spec.ts`, `generador-periodo.spec.ts`, `cerrar-periodo.spec.ts`, `iniciar-periodo.spec.ts`, `estado-app.query.spec.ts`, `resumen-cierre.query.spec.ts`, `periodo-cerrado.query.spec.ts`, `movimientos.query.spec.ts`, `panel-hoy.query.spec.ts`, `periodo.registro.spec.ts`, `dexie-db.spec.ts`, `periodo.store.spec.ts`, `cierre.component.spec.ts`, `post-cierre.page.spec.ts`, `periodo-cerrado.component.spec.ts`, `historial.page.spec.ts`, `movimientos.page.spec.ts`, `hoy.page.spec.ts`, `e2e/cierre.spec.ts` (E2E-05, E2E-12), `e2e/contraste.spec.ts`, `e2e/listas-largas.spec.ts` (E2E-10) | Arrastre positivo y negativo; descarte; cierre sin la confirmación explícita; pendientes sin confirmar; fecha de cierre = hoy, también si cambió el día con la hoja abierta; un error no cambia nada; textos en singular con un solo fijo; resultado cero; arrastre negativo en Hoy y en Movimientos |
| RN-17 (correcciones) | `Periodo`, `EditarGasto`, `EditarIngreso`, store, P13 | `periodo.spec.ts`, `editar-gasto.spec.ts`, `editar-ingreso.spec.ts`, `periodo.store.spec.ts`, `cierre.component.spec.ts` | Editar un gasto o un ingreso de un día anterior recalcula hoy y los días siguientes; si cambia un movimiento con la hoja de cierre abierta, el resumen se actualiza |
| RN-29 a RN-31 | `Periodo`, `GastoVariable`, `AgregarFijo`, comandos de eliminar y restaurar, `ConfirmarEliminacionService`, `MensajesService`, store, hojas P04, P05, P08 y P09 | `periodo.spec.ts`, `gasto-variable.spec.ts`, `registrar-gasto.spec.ts`, `agregar-fijo.spec.ts`, `eliminar-gasto.spec.ts`, `eliminar-ingreso.spec.ts`, `confirmar-eliminacion.service.spec.ts`, `mensajes.service.spec.ts`, `periodo.store.spec.ts`, `gasto-form.component.spec.ts`, `ingreso-form.component.spec.ts`, `gasto-item.component.spec.ts`, `fijo-form.component.spec.ts`, `nuevo-fijo.component.spec.ts`, `e2e/eliminar-deshacer.spec.ts`, `e2e/cierre.spec.ts`, `e2e/fijos.spec.ts`, `e2e/contraste.spec.ts` | Concepto obligatorio en ingresos y fijos, y opcional en gastos variables (sin concepto se muestra la categoría); confirmación antes de eliminar; "Cancelar" no elimina; deshacer devuelve el movimiento a su lugar; al cerrar el período, «Deshacer» desaparece y ya no hace nada, tampoco después de reiniciar; «Deshacer» y el mensaje se leen en claro y en oscuro |
| RN-32, RN-33 | `Categoria`, `GastoVariable`, `GastoFijo`, `ItemPlantilla`, `Periodo`, mappers, `CategoriaChips`, hoja P09 | `categoria.spec.ts`, `gasto-variable.spec.ts`, `gasto-fijo.spec.ts`, `item-plantilla.spec.ts`, `plantilla-fijos.spec.ts`, `agregar-fijo.spec.ts`, `contracts/periodo-repository.contract.ts`, `contracts/plantilla-repository.contract.ts`, `nuevo-fijo.component.spec.ts`, `ingreso.spec.ts`, `periodo.spec.ts`, `periodo.registro.spec.ts`, `dexie-db.spec.ts`, `categoria-chips.component.spec.ts`, `e2e/contraste.spec.ts` | Lista cerrada; categoría obligatoria en gastos, prohibida en ingresos; los datos guardados sin categoría pasan a "Otros" (Dexie versión 2 en los gastos y versión 4 en los fijos); "Hogar" por defecto en P09; la categoría elegida se lee en claro y en oscuro |
| RN-34 | `normalizarTexto`, `Concepto`, `CatalogoConceptos`, `PlantillaFijos`, `CalculadoraCierre`, comandos, repositorios de catálogo, migración Dexie v3 | `texto-normalizado.spec.ts`, `concepto.spec.ts`, `catalogo-conceptos.spec.ts`, `sugeridor-categoria.spec.ts`, `calculadora-cierre.spec.ts`, `registrar-gasto.spec.ts`, `registrar-ingreso.spec.ts`, `editar-gasto.spec.ts`, `editar-ingreso.spec.ts`, `sugerir-conceptos.query.spec.ts`, `contracts/catalogo-repository.contract.ts`, `dexie-db.spec.ts`, `periodo.store.spec.ts`, `concepto-autocomplete.component.spec.ts`, `gasto-form.component.spec.ts`, `ingreso-form.component.spec.ts`, `plantilla-fijos.spec.ts`, `agregar-fijo.spec.ts`, `nuevo-fijo.component.spec.ts`, `contracts/plantilla-repository.contract.ts`, `e2e/concepto-existente.spec.ts` | Espacios, mayúsculas, tildes y diéresis; la ñ se conserva; "Uber", " uber " y "ÚBER" son el mismo; "Ubr" es otro; " UBER " usa "Uber" sin duplicarlo |
| RN-35, RN-36 | `FormulasConceptos`, `CatalogoConceptos`, `SugerirConceptosQuery`, `PeriodoRepository.todos()`, store, `ConceptoAutocomplete`, hojas P04, P05 y P09 | `formulas/conceptos.spec.ts`, `formulas/index.spec.ts`, `catalogo-conceptos.spec.ts`, `sugerir-conceptos.query.spec.ts`, `contracts/catalogo-repository.contract.ts`, `contracts/periodo-repository.contract.ts`, `dexie-db.spec.ts`, `registrar-gasto.spec.ts`, `registrar-ingreso.spec.ts`, `periodo.store.spec.ts`, `concepto-autocomplete.component.spec.ts`, `gasto-form.component.spec.ts`, `ingreso-form.component.spec.ts`, `nuevo-fijo.component.spec.ts`, `e2e/concepto-existente.spec.ts` | "Contiene" desde 1 carácter; primero los que empiezan, después usos y alfabético; máximo 5; usos de todos los períodos (los fijos cuentan); catálogos de ingresos y de gastos separados; en un ingreso solo se sugieren ingresos; debounce; "1 uso" / "N usos" |
| RN-37 | `CatalogoConceptos.registrar`, `concepto-del-catalogo.ts`, comandos de registrar y editar, `AgregarFijo`, repositorios de catálogo, `ConceptoAutocomplete`, hojas P04, P05 y P09 | `catalogo-conceptos.spec.ts`, `agregar-fijo.spec.ts`, `nuevo-fijo.component.spec.ts`, `registrar-gasto.spec.ts`, `registrar-ingreso.spec.ts`, `editar-gasto.spec.ts`, `editar-ingreso.spec.ts`, `sugerir-conceptos.query.spec.ts`, `contracts/catalogo-repository.contract.ts`, `dexie-catalogo.repository.spec.ts`, `dexie-db.spec.ts`, `periodo.store.spec.ts`, `concepto-autocomplete.component.spec.ts`, `gasto-form.component.spec.ts`, `ingreso-form.component.spec.ts`, `e2e/concepto-nuevo.spec.ts` (E2E-03) | Alta solo al guardar, también al editar; si falla la validación o se cancela, no se agrega; texto equivalente → escritura del catálogo; gasto sin concepto no toca el catálogo; «Usar «x»» solo si no hay equivalente; guardar sin tocar «Usar» también agrega; período y catálogo en la misma transacción |
| RN-38 | `CatalogoConceptos`, `CatalogoRepository` (solo agrega), `FormulasConceptos` | `catalogo-conceptos.spec.ts`, `contracts/catalogo-repository.contract.ts`, `formulas/conceptos.spec.ts`, `sugerir-conceptos.query.spec.ts`, `registrar-gasto.spec.ts`, `concepto-autocomplete.component.spec.ts` | Sin borrar ni modificar; guardar un catálogo viejo no borra ni cambia la escritura; un concepto sin usos se sigue sugiriendo, con "0 usos" |
| RN-39 | `Concepto`, `Periodo`, `CatalogoConceptos`, `ItemPlantilla`, campo Concepto, aviso de P13 | `concepto.spec.ts` y `periodo.spec.ts` (desde la iteración 1), `catalogo-conceptos.spec.ts`, `item-plantilla.spec.ts`, `concepto-autocomplete.component.spec.ts`, `ingreso-form.component.spec.ts`, `e2e/cierre.spec.ts` | Largo 1 a 40 (con tildes); espacios sobrantes; `maxlength` 40 en el campo; un nombre de 40 caracteres sin espacios se parte dentro del aviso de P13 |
| DT-6 (Dexie v3) | `MonthPlannerDb` (migración v3) | `dexie-db.spec.ts` | Tabla `conceptos` con clave `[tipo+normalizado]` y en `tablas`; ingresos, gastos variables y fijos al catálogo, sin duplicados y con la escritura del primero cargado; no toca los movimientos; v1 → v3 |
| DT-6 (Dexie v4) | `MonthPlannerDb` (migración v4) | `dexie-db.spec.ts` | Tabla `plantilla` con clave `id` y en `tablas`, vacía al empezar; los fijos sin categoría pasan a "Otros"; no toca el resto de los datos; v1 → v4 |
| DT-51 (Dexie v5) | `MonthPlannerDb` (migración v5), mapper de períodos | `dexie-db.spec.ts`, `periodo.registro.spec.ts` | Los períodos sin datos del cierre los completan con `null`; no toca el resto de los datos; un cerrado sin alguno de sus datos se rechaza |
| DT-60 (una sola hoja a la vez) | `HojasService` | `hojas.service.spec.ts`, `e2e/doble-clic.spec.ts` (E2E-14) | Dos aperturas seguidas → una hoja, y la descartada devuelve `false`; se puede abrir otra apenas empieza a cerrarse; no queda trabado si se cierra mientras se abre ni si falla; doble clic en "Cerrar período" y en "+ Gasto" |
| RN-40 | `CalculadoraCierre` | `calculadora-cierre.spec.ts` | Agrupación categoría → concepto; de mayor a menor, con los empates en el orden de `CATEGORIAS`; solo categorías con gastos; gastos sin concepto |

### 9.7 Escenarios end-to-end (Playwright)
| ID | Escenario |
|---|---|
| E2E-01 | Primer uso: abrir el período → se ven los avisos de ingresos y de fijos → cargar el sueldo y un fijo → los avisos desaparecen y se ve "Hoy podés gastar". |
| E2E-02 | Cargar un gasto con un concepto existente → se sugiere la categoría → el panel baja. |
| E2E-03 | Cargar un gasto con un concepto nuevo → "Usar «x»" → aparece en la siguiente sugerencia. |
| E2E-04 | En el listado de fijos, cargar un monto real menor al estimado → el total real se actualiza y el presupuesto sube. |
| E2E-05 | Cerrar con arrastre (advertencia y confirmación) → la app queda bloqueada → «Nuevo período» arranca hoy con el arrastre y los fijos de la plantilla. |
| E2E-07 | Primer uso: solo se ve «Iniciar período» y no se puede navegar → al tocarlo se abre la app. |
| E2E-08 | Cerrar → «Reiniciar período» → el período vuelve con todos sus movimientos y se puede seguir cargando. |
| E2E-06 | Eliminar un gasto y deshacer. |
| E2E-09 | Cambiar el fin estimado → se recalculan el presupuesto de hoy y el historial, y cambia el nombre del período. |
| E2E-10 | En una pantalla baja (360 × 640), las listas largas de Movimientos, de Fijos, del Historial, de un período cerrado (P11) y de la hoja de cierre (P13) se desplazan y ningún elemento queda comprimido ni cortado (O1). |
| E2E-11 | Después de cerrar, ni Atrás, ni recargar, ni escribir otra dirección sacan de la pantalla de cierre hasta elegir una opción. |
| E2E-12 | Cerrar con resultado negativo y pasarlo al período siguiente → el nuevo arranca con el arrastre negativo. |
| E2E-13 | Varios períodos cerrados, dos con la misma fecha → la lista va del último cerrado al primero, y tocar uno muestra su detalle de solo lectura. |
| E2E-14 | Doble clic en "Cerrar período" o en "+ Gasto" → se abre una sola hoja, y al terminar no queda ninguna. |

Los builds de test y de desarrollo aceptan el parámetro `?hoy=AAAA-MM-DD`, que reemplaza el `Reloj` por un `RelojFijo`. Lo usan los e2e y las pruebas manuales que dependen del paso de los días (ADR-13). El build de producción **no lo incluye**: el proveedor del reloj se elige por *environment* (`fileReplacements`), así que ese código no llega al bundle final.

La fecha simulada se recuerda en el `sessionStorage` de la pestaña, así sobrevive a la navegación y a recargar; `?hoy=` vacío vuelve a la fecha real. El CI corre `npm run verificar:build` después del build: falla si el bundle de producción contiene la marca del reloj simulado (`month-planner:reloj-simulado`).

### 9.8 Definición de terminado (DoD)
- [ ] Tests escritos antes que el código y en verde.
- [ ] Cobertura del dominio al 100 % (umbral en `vitest.config.mts`).
- [ ] Sin violaciones de `eslint-plugin-boundaries`.
- [ ] Ninguna fórmula fuera de `domain/calculo/formulas/` (sección 6.3): toda cuenta nueva va al módulo de su tema, con su test en el spec de ese módulo.
- [ ] Catálogo de trazabilidad (sección 9.6) actualizado si cambió una regla.
- [ ] Probado a mano en las etapas habilitadas en la iteración (sección 9.9): de la iteración 0 a la 6, solo en M1; en la iteración 7 (final), en M3 y con regresión en M1.

### 9.9 Pruebas manuales: PC con emulación mobile y teléfono Android

El teléfono de prueba es **Android**. Las pruebas manuales usan tres etapas, de la más rápida a la más fiel. **Mientras se construye (iteraciones 0 a 6) se prueba solo en M1**; el teléfono se usa recién en la iteración 7, la final (DT-8 del plan de construcción):

| Etapa | Dónde | Cómo se levanta | Persistencia | Para qué sirve | Desde |
|---|---|---|---|---|---|
| **M1** | Navegador de la PC (Chrome o Edge) con la **emulación de dispositivo** de las DevTools, perfil tipo Pixel 7 | `ionic serve`, con recarga en vivo | Dexie / IndexedDB | Trabajo diario de cada historia: flujos, maquetado, mensajes y estados vacíos | Iteración 0 |
| **M2** | **Navegador del teléfono**, por la red Wi-Fi local | `ionic serve --external` y abrir `http://<IP de la PC>:8100` en el teléfono | IndexedDB del navegador del teléfono | Tacto real, teclado numérico, tamaño de letra, título largo del período (O4), listas largas (O1). No hay que instalar nada | Iteración 7 (opcional) |
| **M3** | **App nativa instalada** en el teléfono | `npx cap run android` por cable USB. Para iterar rápido, `npx cap run android --livereload --external` por Wi-Fi | SQLite nativo | SQLite y migraciones reales, datos que sobreviven al cerrar la app, botón *atrás* de Android, teclado y rendimiento nativos | Iteración 7 |

- **Pruebas automáticas con emulación mobile.** Los e2e de Playwright corren con el perfil de dispositivo `Pixel 7` y con una pantalla baja (360 × 640), donde vive el test de O1 (las listas no se aplastan cuando el contenido no entra).
- **El build de Android se valida en el CI desde la iteración 0.** Un job de GitHub Actions compila el APK de desarrollo en cada push, así los problemas de la cadena de build aparecen temprano aunque en la PC no estén instaladas las herramientas de Android hasta la iteración 7.
- **Los datos de cada etapa son independientes.** Lo que se carga en M1 o M2 no pasa a la app instalada. Son siempre datos de prueba.
- **Con recarga en vivo, la app instalada carga el código desde la PC.** La prueba final de cada iteración se hace con un build instalado sin recarga en vivo.
- **El emulador de Android Studio** queda para el smoke test del CI (sección 12) y como alternativa si el teléfono no está a mano.
- **iOS está fuera del MVP** (D13 del documento de visión), así que no hay etapa de prueba para iPhone.

**Requisitos en la PC** (relevados el 14/11/2026). Los de Android se instalan al comienzo de la iteración 7:

| Requisito | Estado |
|---|---|
| Node.js | ✅ 24.22.3 LTS (actualizado en la iteración 0 desde 20.19.5, con nvm-windows) |
| Android Studio | ❌ No está en la ruta estándar. Hay una carpeta del SDK en `%LOCALAPPDATA%\Android\Sdk` |
| JDK (la versión que pida Capacitor) | ❌ No hay `java` en el PATH |
| `ANDROID_HOME` y `adb` en el PATH | ❌ No configurados |
| Firewall de Windows | Permitir el puerto 8100 en redes privadas, para M2 y la recarga en vivo |

**Requisitos en el teléfono** (iteración 7): opciones de desarrollador y depuración USB activadas, y la misma red Wi-Fi que la PC para M2 y la recarga en vivo.

---

## 10. Convenciones

| Tema | Convención |
|---|---|
| Idioma | Dominio y casos de uso en **español**, con los términos del glosario funcional (`Periodo`, `GastoFijo`, `fijosComprometidos`). Infraestructura técnica en inglés cuando es convención (`Repository`, `Store`, `Mapper`). |
| Nombres de archivo | `kebab-case.tipo.ts` (`editar-fijo.ts`, `periodo.store.ts`, `monto.pipe.ts`). |
| Inmutabilidad | Los value objects son `readonly`. Los DTOs que salen hacia la UI se congelan con `Object.freeze` en desarrollo. |
| Errores | Solo `ReglaNegocioError` cruza hacia la UI, con su código RN. Los errores de infraestructura se registran y se muestran como un mensaje genérico. |
| Fechas | Nunca `Date` en el dominio: solo `FechaLocal`. El `Reloj` es la única fuente de "hoy". |
| Dinero | Nunca `number` suelto en las firmas del dominio: `Monto` para los datos almacenados; los cálculos de presupuesto devuelven `number` en centavos. |
| Fórmulas | Solo en `domain/calculo/formulas/`, un módulo por tema (sección 6.3). Cada función cita su regla (`// RN-19`). Cambiar una fórmula es tocar su módulo y su spec. Composición, no herencia. |
| Estados con datos asociados | Unión discriminada por `tipo` (como `EstadoFijo`), nunca campos opcionales que dependen del estado. Sin *non-null assertions* (`!`) en el dominio. |
| Commits | Conventional Commits (`feat(fijos): RN-12 monto comprometido`). |

---

## 11. Decisiones de arquitectura (ADR)

| ADR | Decisión | Alternativas descartadas | Motivo |
|---|---|---|---|
| ADR-01 | Angular + Ionic + Capacitor | PWA pura, React Native, Flutter | El equipo ya conoce Angular; una sola base de código; los componentes mobile vienen resueltos. |
| ADR-02 | Datos en el dispositivo con SQLite, sin backend en el MVP | Firebase o Supabase desde el inicio | Lo pide DR-3. Menos superficie de mantenimiento. La sincronización se agrega después mediante puertos. |
| ADR-03 | El histórico se calcula; no se guardan capturas | Guardar el presupuesto diario | RN-17: determinismo y correcciones retroactivas. |
| ADR-04 | Montos en centavos enteros | `number` decimal, librería decimal | Exactitud en sumas y restas sin agregar dependencias. La división se resuelve en la presentación. |
| ADR-05 | `FechaLocal` sin hora ni zona horaria | `Date`, Luxon | Evita los errores de zona horaria y de formato de fecha que tenía la planilla. |
| ADR-06 | Dominio puro + puertos y adaptadores, con límites controlados por lint | Lógica en servicios de Angular | Lo piden DR-1, DR-5 y DR-6: testeable sin framework y reemplazable. |
| ADR-07 | Persistencia del agregado `Periodo` completo | Guardado fila por fila | Volumen chico. Más simple y transaccional. |
| ADR-08 | Estado de la UI con signals en un store propio | NgRx, Akita | Alcanza para el MVP, con menos ceremonia. Se puede migrar a NgRx Signal Store si crece. |
| ADR-09 | Test first con Vitest y Playwright | Jest/Karma, Cypress | Vitest es el estándar de Angular moderno y es más rápido. Playwright cubre web y mobile emulado. |
| ADR-10 | Todas las fórmulas centralizadas en el servicio puro `Formulas`, que recibe valores primitivos | Fórmulas repartidas en entidades y servicios (`GastoFijo.comprometidoEn`, `Semaforo`, `DiagnosticoDisponible`) | DR-7: un solo lugar para testear y modificar las cuentas, con tests de tabla sin armar períodos. A cambio, las entidades exponen sus datos para el cálculo (`comoTerminos()`). |
| ADR-11 | Las fórmulas se organizan en módulos por tema (`fijos`, `dia`, `alertas`, `cierre`, `fechas`, `comunes`) compuestos en la fachada `Formulas` | Un solo archivo; jerarquía de clases que heredan de una base `Formulas` | Un archivo único crece sin límite. La herencia acopla las fórmulas a la base sin aportar nada, porque son funciones puras sin estado común. La composición mantiene un solo punto de entrada, con módulos chicos que tienen un solo motivo para cambiar. |
| ADR-12 | Estados con datos asociados como unión discriminada (`EstadoFijo`) | Enumeración más campos opcionales (`real?`, `fechaPago?`) | El compilador garantiza que un fijo pagado tiene real y fecha de pago y que uno pendiente no los tiene. Elimina los `!`, y TypeScript verifica que el `switch` cubra todos los casos. |
| ADR-13 | Fecha simulada (`?hoy=`) solo en los builds de test y de desarrollo | Sin fecha simulada; fecha simulada también en producción, como en el prototipo | Permite probar a mano el presupuesto, el historial, el fin estimado y el cierre sin esperar días reales. En producción la única fuente de "hoy" es la fecha del teléfono. |

---

## 12. Riesgos y mitigaciones

| Riesgo | Impacto | Mitigación |
|---|---|---|
| Diferencias entre SQLite nativo e IndexedDB | Bugs que aparecen solo en el dispositivo | Suite de contrato común (sección 9.4); smoke test en emulador en CI. |
| Pérdida de datos (no hay nube) | Alto para el usuario | Respaldo del sistema operativo; exportación priorizada para la versión siguiente. |
| Rendimiento de los cálculos al recalcular en cada cambio | Bajo | Volumen acotado (sección 7.3); `computed` memoiza. |
| Faltan JDK, Android Studio y la configuración del SDK en la PC | El build nativo falla tarde | El CI compila el APK de desarrollo desde la iteración 0; las herramientas se instalan al comienzo de la iteración 7 (sección 9.9). |
| La emulación mobile del navegador no reproduce el teclado, el tacto ni el botón *atrás* | Errores que aparecen solo en el teléfono | e2e con perfil mobile y pantalla baja desde la iteración 0, y validación completa en el teléfono (M3) en la iteración 7 (sección 9.9). |
| Deriva entre el documento funcional y el código | Reglas mal implementadas | Tests nombrados con el código RN-xx más la matriz de la sección 9.6 revisada en cada PR. |

---

## 13. Plan de construcción (iteraciones)

El detalle de cada iteración (historias, criterios de aceptación, tests que se escriben primero, guía de prueba manual y checklist) está en [`plan-construccion.md`](plan-construccion.md). Cada iteración es un **corte vertical** (dominio + aplicación + UI) que termina con una versión funcional de la app.

| Iteración | Contenido | Tests primero |
|---|---|---|
| 0 | Herramientas, repositorio git (sección 8), proyecto por defecto con Angular + Ionic + Capacitor, ESLint boundaries, Vitest, Playwright con perfil mobile y CI, que compila también el APK de desarrollo (sección 9.9) | Humo por capa y el pipeline en verde |
| 1 | Dominio de cálculo completo con el golden §7, persistencia con Dexie, iniciar el período, ingresos y panel Hoy con su desglose | Módulos de `formulas/` (RN-12 a RN-22, RN-42), golden §7, suite de contrato, E2E-07, E2E-01 (parcial) |
| 2 | Gastos variables, gastos de hoy, alerta de disponible negativo y Movimientos con edición, eliminación y "Deshacer" | RN-15, RN-17, RN-22, RN-29 a RN-33, E2E-06, E2E-10 |
| 3 | Conceptos con autocompletado y categoría sugerida | RN-16, RN-34 a RN-39, E2E-02, E2E-03 |
| 4 | Gastos fijos: plantilla, listado con total, pagar, revertir y omitir | RN-07 a RN-13, RN-41, E2E-04, E2E-01 (completo), E2E-10 |
| 5 | Fin estimado editable e historial del período abierto | RN-17, RN-18, RN-42, RN-45, E2E-09 |
| 6 | Cierre, nuevo período con arrastre, reinicio y períodos cerrados | RN-05, RN-06, RN-25 a RN-28, RN-40, RN-44, RN-45, E2E-05, E2E-08, E2E-10 a E2E-14 |
| 7 (final) | Herramientas de Android, SQLite, migraciones, comportamiento nativo, APK firmado y primera prueba en el teléfono | Suite de contrato con SQLite y smoke test en emulador |

---

## 14. Historial del documento

| Versión | Fecha | Cambios |
|---|---|---|
| 0.1 | 12/11/2026 | Versión inicial: stack, capas, arquitectura de clases, persistencia, estrategia test first, ADRs y plan de iteraciones. |
| 0.2 | 12/11/2026 | Alineación con el documento funcional v1.1: se quitan los vencimientos (clases, tablas y tests), se elimina RN-23 de la trazabilidad, el store expone un listado de fijos simple y se ajusta E2E-04. |
| 0.3 | 13/11/2026 | Alineación con el documento funcional v1.2: `PanelHoyDto` incluye los avisos de carga inicial (RN-41); se agrega RN-41 a la trazabilidad y se amplía E2E-01. |
| 0.4 | 13/11/2026 | Alineación con el documento funcional v1.3 (períodos manuales): `Periodo` pasa a tener `finEstimado` y `fechaCierre`, con `cambiarFinEstimado` y `reiniciar`; `GeneradorPeriodo` inicia el período hoy; nuevos casos de uso `IniciarPeriodo`, `ReiniciarPeriodo`, `CambiarFinEstimado` y `EstadoAppQuery`; `CerrarPeriodo` ya no crea el período siguiente; tabla `PERIODO` con `fin_estimado` y `fecha_cierre`, y sin día de inicio en `CONFIG`; trazabilidad de RN-42 a RN-44 y nuevos E2E-07 y E2E-08. |
| 0.5 | 13/11/2026 | Alineación con el documento funcional v1.4: `Periodo.nombre()` arma "Período del dd/mm al dd/mm" (RN-45), que se agrega a la trazabilidad. |
| 0.6 | 14/11/2026 | Se agrega "Repositorio y control de versiones" en la sección 8: repositorio privado en la cuenta personal de GitHub, mail personal configurado solo para el repositorio, autenticación con `gh` a cargo del usuario, flujo de ramas y `.gitignore`. La iteración 0 incluye el repositorio. |
| 0.7 | 14/11/2026 | Nueva sección 9.9 de pruebas manuales en tres etapas: PC con emulación mobile (M1), navegador del teléfono Android (M2) y app nativa instalada (M3), con los requisitos de la PC y del teléfono. Playwright corre con perfil mobile. La DoD exige las etapas habilitadas en cada iteración. La iteración 0 suma los requisitos de Android y el esqueleto instalado en el teléfono. Tres riesgos nuevos, entre ellos iOS sin forma de probarse desde Windows. |
| 0.8 | 14/11/2026 | Alineación con el documento de visión v1.5 (D13): el MVP sale solo para Android. Se quitan las menciones a iOS del stack, la vista física, el respaldo, la sección 9.9 y la iteración 6, y se elimina el riesgo de iOS. |
| 1.0 | 14/11/2026 | Sin cambios de contenido respecto de la v0.8. **Documento aprobado.** |
| 1.1 | 14/11/2026 | Todas las fórmulas se centralizan en el servicio puro `Formulas` (nuevo DR-7 y ADR-10, sección 6.3 reescrita). `Semaforo` y `DiagnosticoDisponible` se absorben en `Formulas`. `GastoFijo` deja de calcular su comprometido y `Periodo` deja de calcular los días restantes. Se actualizan los diagramas, la estructura de carpetas, los ejemplos de tests, la trazabilidad, la DoD, las convenciones y la iteración 1. |
| 1.2 | 14/11/2026 | Las fórmulas pasan a módulos por tema en `domain/calculo/formulas/` (`comunes`, `fijos`, `dia`, `alertas`, `cierre`, `fechas`), compuestos en la fachada `Formulas`, sin herencia (nuevo ADR-11). `EstadoFijo` pasa a ser una unión discriminada y desaparecen los campos opcionales y los `!` (nuevo ADR-12), con una nota sobre su persistencia. Se actualizan DR-7, los diagramas, la estructura de carpetas, la sección 6.3, los ejemplos de tests, la trazabilidad, la DoD, las convenciones y la iteración 1. |
| 1.3 | 14/11/2026 | Alineación con el plan de construcción v0.1: la sección 13 pasa a ocho iteraciones (0 a 7) como cortes verticales y remite a `plan-construccion.md`. M2 se habilita desde la iteración 1 y M3 completo pasa a la iteración 7 (secciones 9.8, 9.9 y 12). Nuevos escenarios E2E-09 (fin estimado) y E2E-10 (listas largas, O1). |
| 1.4 | 14/11/2026 | Decisiones de la planificación: fecha simulada `?hoy=` solo en los builds de test y de desarrollo (nuevo ADR-13, sección 9.7); distribución como APK de producción firmado, con la clave fuera del repositorio (sección 8, D15); moneda ARS fija (sección 7.1, D14). Base funcional: visión v1.6. |
| 1.5 | 14/11/2026 | Alineación con el plan de construcción v1.1 (DT-8): de la iteración 0 a la 6 se prueba solo en M1, y el teléfono (M3, M2 opcional) se usa recién en la iteración 7. El CI compila el APK de desarrollo desde la iteración 0 y las herramientas de Android se instalan en la iteración 7. Cambian las secciones 9.8, 9.9, 12 y 13. |
| 1.6 | 14/11/2026 | Iteración 0: se fijan las versiones del stack (sección 3), con Node.js 24 LTS porque Angular 22 y Capacitor 8 ya no soportan Node 20. La regla de capas suma los elementos `app` (raíz de composición) y `testing`, y prohíbe los paquetes externos en `domain` y `application` (sección 4.2). Se agrega `presentation/shell/` a la estructura (sección 5). En la sección 8: el repositorio local queda creado, el flujo pasa a una rama por iteración (como el plan de construcción) y `Gasto Diario.xlsx` no se versiona. El umbral de cobertura está en `vitest.config.mts` (sección 9.8). Se borra de la sección 13 una tabla vieja de seis iteraciones que había quedado suelta. |
| 1.7 | 22/11/2026 | Iteración 1: fórmulas nuevas `FormulasDia.progresoDia` (barra de la tarjeta) y `FormulasFechas.diaDelPeriodo` ("Día N"); `DiaPresupuesto` suma `diaDelPeriodo`, `disponiblePeriodo`, `progreso` y `causa` (§6.1 a §6.3). `EstadoAppQuery` devuelve la propuesta de período para P01 y `RegistrarIngreso` devuelve el ingreso (§6.4). Hojas con `useSetInputAPI` y `HojasService` (§6.5). Estructura con `environments/`, el mapper `periodo.registro.ts`, Dexie y `scripts/` (§5). Los specs de cualquier capa pueden usar `src/testing/` (§4.2). Fecha simulada recordada en la pestaña y verificada en el CI (§9.7). `RelojFijo` pasa a `infrastructure/system/` (§9.4). Trazabilidad actualizada (§9.6). Versiones de Dexie y `fake-indexeddb` (§3). Base funcional: visión v1.7. |
| 1.8 | 23/11/2026 | Iteración 2: `Categoria` con los nombres de F06 tal cual y `aCategoria` (§6.1, §6.2); `GastoVariable` con categoría; `Periodo` edita, elimina y restaura gastos e ingresos; `FormulasDia.excedidoDia` y `DiaPresupuesto.excedido` ("Te pasaste $X"); nuevo servicio `ResumenMovimientos` (§6.1 a §6.3). RN-22 mira el disponible del período (visión v1.8, §6.3). Comandos `EditarGasto`, `EliminarGasto`, `RestaurarGasto` y sus equivalentes de ingresos, `MovimientosQuery` y `PanelHoyDto` ampliado (§6.4). Confirmación con `ion-alert`, «Deshacer» en el mensaje, hojas compartidas para alta y edición y store que recalcula Hoy y Movimientos (§6.5); los mensajes van encima de las pestañas y «Deshacer» responde al tocarlo (§6.5). Estructura (§5), Dexie versión 2 (§7.2) y trazabilidad (§9.6). Base funcional: visión v1.8. |
| 1.9 | 29/11/2026 | Iteración 3: nuevo módulo de fórmulas `conceptos.ts` (`contarUsos`, `sugerencias`, `MAXIMO_SUGERENCIAS`) en la fachada, y la distinción entre selección y cuenta (§6.3). `limpiarTexto` y `normalizarTexto` (con la ñ) en `texto-normalizado.ts`; `CatalogoConceptos` con `vacio`, `reconstituir` y `conceptos`; `SugeridorCategoria.sugerir(concepto, gastos)`, con el desempate por `creadoEn` como selección (§6.1 a §6.3). `PeriodoRepository.todos()`, contrato de `CatalogoRepository.guardar` (solo agrega), tokens; comandos de registrar y editar con el catálogo en la misma unidad de trabajo (`concepto-del-catalogo.ts`); `SugerirConceptosQuery` devuelve `SugerenciasDto` con `conceptoNuevo` y la categoría en cada sugerencia (§6.4). `ConceptoAutocomplete` propio: entradas y salidas, debounce de 150 ms con descarte de respuestas viejas, lista en el flujo sin `aria-label`, elección en `pointerdown`, y su uso en P04 y P05 (§6.5). Flujo de registrar un gasto con la sugerencia y el catálogo (§6.6). Estructura con los archivos nuevos y las excepciones a "un spec por archivo" (§5). Dexie versión 3 con su migración (§7.2). Builder `unCatalogo` y contrato del catálogo (§9.4). Trazabilidad de RN-16 y RN-34 a RN-39, y de la migración (§9.6). Base funcional: visión v1.9. |
| 1.10 | 28/12/2026 | Iteración 4 (gastos fijos): archivos nuevos y nombres corregidos (`iniciar-periodo.ts`, §5). `GastoFijo` con categoría, `cambiarEstimado`, `verificarEstimado` y la firma real `pagar(fecha, real = estimado)`; `Periodo` con `agregarFijo`, `editarFijo` (todo o nada), `omitirFijo`, `revertirFijo` (solo un fijo omitido), `fijoPorId` y `tieneFijos`; `PlantillaFijos.generarFijos(inicio, nuevoId)` sin conceptos repetidos e `ItemPlantilla`; `SugeridorCategoria.sugerirParaFijo`; `GeneradorPeriodo.iniciar(id, hoy, plantilla, nuevoId)`; fórmulas `totalesFijos` y `diferenciaPago` (§6.1 a §6.3). `PlantillaRepository` con su contrato y su token; comandos `AgregarFijo`, `EditarFijo` (en lugar de `PagarFijo`), `OmitirFijo` y `RevertirFijo`; `FijosQuery`; contexto `fijo` en `SugerirConceptosQuery` (§6.4). Store con los fijos, P07, P08, P09, `AvisoFijosComponent` y `placeholder` en `MontoInput` (§6.5). Dexie versión 4 (§7.2). Builders y contrato de la plantilla, con los nombres reales de las suites (§9.4). Trazabilidad de RN-03 a RN-13, RN-16, RN-22, RN-29, RN-32 a RN-39, RN-41, F03 y la migración (§9.6). Base funcional: visión v1.10. Colores del mensaje temporal y e2e de contraste (§6.5 y §9.6). |
| 1.11 | 28/12/2026 | Iteración 5 (fin estimado e historial): archivos nuevos y `historial.dto.ts` en lugar de `dia-historial.dto.ts` (§5). `Periodo.cambiarFinEstimado` acepta `null`; fórmulas `pasoFinEstimado` y `contarSemaforos` (§6.1 a §6.3). `CambiarFinEstimado` devuelve la fecha guardada, `HistorialQuery` no recibe el id y devuelve `HistorialDto`, y `PanelHoyQuery` suma el aviso `fin-estimado-vencido` (§6.4). `EncabezadoPeriodoComponent`, `FinEstimadoComponent`, `HistorialPage`, texto propio en `SemaforoPill`, clases globales nuevas y store que recalcula también el historial (§6.5). Rendimiento (§7.3), builder del ejemplo de la visión (§9.4), trazabilidad de RN-05, RN-17 a RN-21, RN-24, RN-42, RN-43, RN-45 y F08 (§9.6) y E2E-10 con el Historial (§9.7). Base funcional: visión v1.11. |
| 1.12 | 29/12/2026 | Iteración 6 (cierre, nuevo período, reinicio y períodos cerrados): archivos nuevos y excepciones a "un spec por archivo" (§5). `EstadoPeriodo` como unión discriminada, `Periodo.cerrar(datos)` y `fijosSinReal`; cuatro fórmulas nuevas en `cierre.ts`; `CalculadoraCierre.resumir(periodo, hoy)`; el arrastre llega a `GeneradorPeriodo` (§6.1 a §6.3). `PeriodoRepository.cerrados()` devuelve períodos completos, en lugar de `PeriodoResumen`; `CerrarPeriodo` recibe `CierreDto` y devuelve el período, en lugar de `ResultadoCierre`; `ReiniciarPeriodo`, `PeriodoCerradoQuery`, `ResumenCierreQuery`, estado `post-cierre` y arrastre en `MovimientosDto` (§6.4). Un guard por estado, P13, P14 y P11, componentes compartidos del historial, hojas largas y «Deshacer» que caduca al cerrar (§6.5). Columna `orden_cierre` (§7.1), Dexie versión 5 (§7.2) y lectura de los cerrados (§7.3). Builder y contrato (§9.4), trazabilidad (§9.6), E2E-10 ampliado y E2E-11 a E2E-13 (§9.7 y §13). Base funcional: visión v1.12. |
| 1.13 | 30/12/2026 | Iteración 6, corrección 1 de la prueba manual: `HojasService` admite una sola hoja a la vez (§6.5). Trazabilidad de RN-39, RN-43, RN-44 y DT-60 (§9.6) y E2E-14 (§9.3, §9.7 y §13). La migración a la versión 5 se probó en Chrome (§7.2). Base funcional: visión v1.12. |
