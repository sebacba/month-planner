import { expect, Page } from '@playwright/test';

/** Los montos llevan un espacio duro entre "$" y el número. */
export const monto = (texto: string) =>
  new RegExp(texto.replace('$ ', '\\$\\s').replace(/\./g, '\\.'));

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

/** Cambia de pestaña con la barra inferior. */
export const irA = async (page: Page, pestana: 'Hoy' | 'Movimientos' | 'Fijos' | 'Historial') => {
  await page.locator('ion-tab-bar').getByText(pestana, { exact: true }).click();
};

/** H3.3: opción de la lista de sugerencias del campo Concepto, en la hoja abierta. */
export const sugerencia = (page: Page, nombre: string | RegExp) =>
  page.locator('ion-modal').getByRole('option', { name: nombre });

/** Cierra la hoja abierta sin guardar, como al tocar afuera o el botón Atrás (RN-37: cancelar). */
export const cerrarHojaSinGuardar = async (page: Page) => {
  await page.keyboard.press('Escape');
  await expect(page.locator('ion-modal')).toHaveCount(0);
};
