import { expect, Page } from '@playwright/test';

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

/** Los tres montos de una fila del Historial, en el orden de las columnas. */
export const comprobarFila = async (
  page: Page,
  dia: string,
  [presupuesto, gasto, saldo]: [string, string, string],
) => {
  const fila = filaHistorial(page, dia);
  await expect(fila.getByTestId('dia-presupuesto')).toHaveText(montoExacto(presupuesto));
  await expect(fila.getByTestId('dia-gasto')).toHaveText(montoExacto(gasto));
  await expect(fila.getByTestId('dia-saldo')).toHaveText(montoExacto(saldo));
};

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
