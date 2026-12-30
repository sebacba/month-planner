import { expect, Locator, Page } from '@playwright/test';

/** Los montos llevan un espacio duro entre "$" y el número. */
export const monto = (texto: string) =>
  new RegExp(texto.replace('$ ', '\\$\\s').replace(/\./g, '\\.'));

/** Como `monto`, pero el elemento no puede tener nada más: distingue "$ 7.000" de "-$ 7.000". */
export const montoExacto = (texto: string) => new RegExp(`^\\s*${monto(texto).source}\\s*$`);

/** P01: abre la app con la fecha simulada (DT-7) e inicia el período. */
export const iniciarPeriodo = async (page: Page, hoy: string) => {
  await page.goto(`/?hoy=${hoy}`);
  await expect(page).toHaveURL(/\/inicio/);
  await page.getByText('Iniciar período').click();
  await expect(page).toHaveURL(/\/hoy$/);
};

/** Al abrir una hoja de alta, el foco va solo al monto. Se espera eso antes de escribir, como el usuario. */
export const montoEnfocado = async (page: Page) => {
  const campo = page.locator('ion-modal').getByLabel('Monto');
  await expect(campo).toBeFocused();
  return campo;
};

/** P04, con la hoja ya abierta. */
export const cargarIngreso = async (page: Page, montoEscrito: string, concepto: string) => {
  const hoja = page.locator('ion-modal');
  if (montoEscrito !== '') await (await montoEnfocado(page)).pressSequentially(montoEscrito);
  await hoja.getByLabel('Concepto').fill(concepto);
  await hoja.getByText('Guardar ingreso').click();
  await expect(hoja).toHaveCount(0);
};

/** P05 desde «+ Gasto» de Hoy. */
export const cargarGasto = async (
  page: Page,
  datos: { monto: string; concepto?: string; categoria?: string; fecha?: string },
) => {
  await page.getByRole('button', { name: '+ Gasto' }).click();
  const hoja = page.locator('ion-modal');
  await (await montoEnfocado(page)).pressSequentially(datos.monto);
  if (datos.concepto !== undefined) await hoja.getByLabel('Concepto').fill(datos.concepto);
  if (datos.categoria !== undefined) {
    await hoja.getByRole('button', { name: datos.categoria, exact: true }).click();
  }
  if (datos.fecha !== undefined) await hoja.getByLabel('Fecha').fill(datos.fecha);
  await hoja.getByText('Guardar gasto').click();
  await expect(hoja).toHaveCount(0);
};

/** P07: la pestaña Fijos. Ionic deja las otras pestañas en el DOM, ocultas (DT-22). */
export const paginaFijos = (page: Page) => page.locator('app-fijos-page');

/** Una fila de la tabla de Fijos (P07), por su concepto. */
export const filaFijo = (page: Page, concepto: string) =>
  paginaFijos(page).getByTestId('fijo-item').filter({ hasText: concepto });

/** P09 desde «Agregar gasto fijo» de la pestaña Fijos, que ya tiene que estar abierta. */
export const agregarFijo = async (
  page: Page,
  datos: { concepto: string; estimado: string; categoria?: string; plantilla?: boolean },
) => {
  await paginaFijos(page).getByText('Agregar gasto fijo').click();
  const hoja = page.locator('ion-modal');
  await hoja.getByLabel('Concepto').fill(datos.concepto);
  await hoja.getByLabel('Monto estimado').pressSequentially(datos.estimado);
  if (datos.categoria !== undefined) {
    await hoja.getByRole('button', { name: datos.categoria, exact: true }).click();
  }
  if (datos.plantilla === false)
    await hoja.getByLabel(/Agregarlo también a la plantilla/).uncheck();
  await hoja.getByText('Agregar gasto fijo').click();
  await expect(hoja).toHaveCount(0);
};

/** P08 desde la fila del fijo: carga (o borra, con '') el monto real y guarda. */
export const cargarReal = async (page: Page, concepto: string, real: string) => {
  await filaFijo(page, concepto).click();
  const hoja = page.locator('ion-modal');
  const campo = hoja.getByLabel('Monto real');
  await campo.fill('');
  if (real !== '') await campo.pressSequentially(real);
  await hoja.getByText('Guardar', { exact: true }).click();
  await expect(hoja).toHaveCount(0);
};

/** Cambia de pestaña con la barra inferior. */
export const irA = async (page: Page, pestana: 'Hoy' | 'Movimientos' | 'Fijos' | 'Historial') => {
  await page.locator('ion-tab-bar').getByText(pestana, { exact: true }).click();
};

/** P10: la pestaña Historial. Ionic deja las otras pestañas en el DOM, ocultas (DT-22). */
export const paginaHistorial = (page: Page) => page.locator('app-historial-page');

/** Una fila de la tabla del Historial (P10), por su día: "lun 02/11". */
export const filaHistorial = (page: Page, dia: string) =>
  paginaHistorial(page).getByTestId('historial-dia').filter({ hasText: dia });

/** Los tres montos de una fila de la tabla día por día (P10 o P11), en el orden de las columnas. */
export const comprobarMontosDelDia = async (
  fila: Locator,
  [presupuesto, gasto, saldo]: [string, string, string],
) => {
  await expect(fila.getByTestId('dia-presupuesto')).toHaveText(montoExacto(presupuesto));
  await expect(fila.getByTestId('dia-gasto')).toHaveText(montoExacto(gasto));
  await expect(fila.getByTestId('dia-saldo')).toHaveText(montoExacto(saldo));
};

/** Los tres montos de una fila del Historial (P10), por su día. */
export const comprobarFila = (page: Page, dia: string, montos: [string, string, string]) =>
  comprobarMontosDelDia(filaHistorial(page, dia), montos);

/** Abre P12 desde el encabezado de la pestaña visible (Hoy o Historial). */
export const abrirFinEstimado = async (page: Page) => {
  await page.getByTestId('cambiar-fin').filter({ visible: true }).click();
  const hoja = page.locator('ion-modal');
  await expect(hoja.getByLabel('Fecha')).toBeVisible();
  return hoja;
};

/** P12 completo: pone la fecha, guarda y espera a que se cierre la hoja. */
export const cambiarFin = async (page: Page, iso: string) => {
  const hoja = await abrirFinEstimado(page);
  await hoja.getByLabel('Fecha').fill(iso);
  await hoja.getByText('Guardar', { exact: true }).click();
  await expect(hoja).toHaveCount(0);
};

/** H3.3: opción de la lista de sugerencias del campo Concepto, en la hoja abierta. */
export const sugerencia = (page: Page, nombre: string | RegExp) =>
  page.locator('ion-modal').getByRole('option', { name: nombre });

/** Cierra la hoja abierta sin guardar, como al tocar afuera o el botón Atrás (RN-37: cancelar). */
export const cerrarHojaSinGuardar = async (page: Page) => {
  await page.keyboard.press('Escape');
  await expect(page.locator('ion-modal')).toHaveCount(0);
};

const PAGINAS = {
  Hoy: 'app-hoy-page',
  Movimientos: 'app-movimientos-page',
  Fijos: 'app-fijos-page',
  Historial: 'app-historial-page',
} as const;

/** Espera a que se vea solo una pestaña: durante la transición conviven dos (DT-49). */
export const soloSeVe = async (page: Page, pestana: keyof typeof PAGINAS) => {
  for (const [nombre, selector] of Object.entries(PAGINAS)) {
    if (nombre !== pestana) await expect(page.locator(selector)).toBeHidden();
  }
  await expect(page.locator(PAGINAS[pestana])).toBeVisible();
};

/** Cambia de pestaña y espera a que la anterior esté oculta. Devuelve la página que se ve. */
export const mostrarPestana = async (page: Page, pestana: keyof typeof PAGINAS) => {
  await irA(page, pestana);
  await soloSeVe(page, pestana);
  return page.locator(PAGINAS[pestana]);
};

/** P14: la pantalla después de cerrar. */
export const paginaPostCierre = (page: Page) => page.locator('app-post-cierre-page');

/** Los controles de P13, dentro de la hoja abierta. */
export const controlesCierre = (page: Page) => {
  const hoja = page.locator('ion-modal');
  return {
    alEstimado: hoja.getByRole('checkbox', { name: /con su monto estimado/ }),
    confirmacion: hoja.getByRole('checkbox', { name: /^Sí, quiero cerrar el período/ }),
    arrastrar: hoja.getByRole('radio', { name: /^Pasarlo al período siguiente/ }),
    descartar: hoja.getByRole('radio', { name: /^Descartarlo/ }),
    cerrar: hoja.getByTestId('confirmar-cierre'),
  };
};

/** Abre P13 con el botón «Cerrar período» de la pestaña visible (Hoy o Historial). */
export const abrirCierre = async (page: Page) => {
  await page.getByTestId('cerrar-periodo').filter({ visible: true }).click();
  const hoja = page.locator('ion-modal');
  await expect(hoja.getByTestId('rango-cierre')).toBeVisible();
  return hoja;
};

/** Marca lo que haga falta en P13, ya abierta, y cierra el período. Termina en P14. */
export const confirmarCierre = async (
  page: Page,
  datos: { decision?: 'arrastrar' | 'descartar'; alEstimado?: boolean } = {},
) => {
  const controles = controlesCierre(page);
  if (datos.alEstimado === true) await controles.alEstimado.check();
  if (datos.decision !== undefined) await controles[datos.decision].check();
  await controles.confirmacion.check();
  await controles.cerrar.click();
  await expect(page).toHaveURL(/\/cierre$/);
  await expect(page.locator('ion-modal')).toHaveCount(0);
  await expect(paginaPostCierre(page).getByTestId('post-cierre-resultado')).toBeVisible();
  return paginaPostCierre(page);
};

/** P13 completo, desde la pestaña visible. Termina en P14. */
export const cerrarPeriodo = async (
  page: Page,
  datos: { decision?: 'arrastrar' | 'descartar'; alEstimado?: boolean } = {},
) => {
  await abrirCierre(page);
  return confirmarCierre(page, datos);
};

/** «Nuevo período» o «Reiniciar período» en P14. Termina en Hoy. */
export const salirDePostCierre = async (
  page: Page,
  accion: 'nuevo-periodo' | 'reiniciar-periodo',
) => {
  await paginaPostCierre(page).getByTestId(accion).click();
  await expect(page).toHaveURL(/\/hoy$/);
  await expect(paginaPostCierre(page)).toHaveCount(0);
  await soloSeVe(page, 'Hoy');
};

/** P11: abre el detalle de un período cerrado desde el Historial, por su posición en la lista. */
export const abrirCerrado = async (page: Page, posicion = 0) => {
  await paginaHistorial(page).getByTestId('periodo-cerrado').nth(posicion).click();
  const hoja = page.locator('ion-modal');
  await expect(hoja.getByTestId('cerrado-resultado')).toBeVisible();
  return hoja;
};

/**
 * Lugar que ocupa el texto pintado de un elemento, aunque se salga de su caja (o la caja entera, para
 * una tabla). `fuera`: cuánto sobresale a los costados de alguno de sus contenedores, sin contar los
 * márgenes internos. `sobrante`: desplazamiento horizontal de la página de Ionic o de la hoja.
 */
const medir = (elemento: Locator, que: 'texto' | 'caja' = 'texto') =>
  elemento.evaluate((nodo, medirTexto) => {
    const rango = document.createRange();
    rango.selectNodeContents(nodo);
    const { left, right, height } = (medirTexto ? rango : nodo).getBoundingClientRect();
    let fuera = 0;
    let sobrante: number | null = null;
    let e: Element | null = medirTexto ? nodo : nodo.parentElement;
    while (e !== null && sobrante === null) {
      const caja = e.matches('ion-content') ? e.shadowRoot?.querySelector('.inner-scroll') : e;
      if (caja) {
        const estilo = getComputedStyle(caja);
        if (!['inline', 'contents'].includes(estilo.display)) {
          const borde = caja.getBoundingClientRect();
          const inicio = borde.left + parseFloat(estilo.paddingLeft);
          const fin = borde.right - parseFloat(estilo.paddingRight);
          fuera = Math.max(fuera, inicio - left, right - fin);
        }
        if (['auto', 'scroll'].includes(estilo.overflowY)) {
          sobrante = caja.scrollWidth - caja.clientWidth;
        }
      }
      e = e.parentElement;
    }
    const linea = parseFloat(getComputedStyle(nodo).fontSize) * 2;
    return { left, right, height, linea, fuera, sobrante };
  }, que === 'texto');

/** Diferencias de redondeo del navegador, en px. */
const REDONDEO = 0.5;

const comprobarQueEntra = (nombre: string, medida: Awaited<ReturnType<typeof medir>>) => {
  expect.soft(medida.fuera, `${nombre}: no se sale de su lugar`).toBeLessThanOrEqual(REDONDEO);
  expect.soft(medida.sobrante, `${nombre}: sin desplazamiento horizontal`).toBe(0);
};

/** RN-24: cada texto queda en una sola línea, sin salirse ni agregar desplazamiento horizontal. */
export const comprobarEnUnaLinea = async (textos: readonly Locator[]) => {
  for (const texto of textos) {
    await expect(texto).toBeVisible();
    const nombre = (await texto.innerText()).trim();
    const medida = await medir(texto);
    expect.soft(medida.height, `${nombre}: en una sola línea`).toBeLessThan(medida.linea);
    comprobarQueEntra(nombre, medida);
  }
};

/** El texto puede ocupar varios renglones, pero no se sale de su lugar. */
export const comprobarQueNoSeSale = async (texto: Locator) => {
  await expect(texto).toBeVisible();
  comprobarQueEntra((await texto.innerText()).trim(), await medir(texto));
};

/** RN-24: una fila de la tabla día por día (P10 o P11) entra entera: sin cortarse, pisarse ni salirse. */
export const comprobarAnchoDeFila = async (fila: Locator) => {
  const textos = [
    fila.locator('th, td').first(),
    fila.getByTestId('dia-presupuesto'),
    fila.getByTestId('dia-gasto'),
    fila.getByTestId('dia-saldo'),
  ];
  await comprobarEnUnaLinea(textos);
  const tabla = await medir(fila.locator('xpath=ancestor::table'), 'caja');
  comprobarQueEntra('la tabla', tabla);
  let anterior = tabla.left;
  for (const texto of textos) {
    const { left, right } = await medir(texto);
    expect.soft(left, 'no pisa la columna anterior').toBeGreaterThanOrEqual(anterior);
    anterior = right;
  }
  expect.soft(anterior, 'no se sale de la tabla').toBeLessThanOrEqual(tabla.right);
};

/**
 * Desliza un dedo en vertical, con toques reales (CDP). La rueda del mouse no pasa por el gesto con
 * el que Ionic baja la hoja, así que no detecta si le gana al desplazamiento. `antesDeSoltar` corre con
 * el dedo todavía apoyado.
 */
export const deslizarDedo = async (
  page: Page,
  desde: number,
  hasta: number,
  antesDeSoltar?: () => Promise<void>,
) => {
  const x = Math.round((page.viewportSize()?.width ?? 0) / 2);
  const cdp = await page.context().newCDPSession(page);
  const tocar = (type: 'touchStart' | 'touchMove' | 'touchEnd', y?: number) =>
    cdp.send('Input.dispatchTouchEvent', { type, touchPoints: y === undefined ? [] : [{ x, y }] });
  const PASOS = 12;
  await tocar('touchStart', desde);
  for (let n = 1; n <= PASOS; n++) {
    await tocar('touchMove', Math.round(desde + ((hasta - desde) * n) / PASOS));
    await page.waitForTimeout(16);
  }
  await antesDeSoltar?.();
  await tocar('touchEnd');
  await cdp.detach();
};
