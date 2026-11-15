import { expect, Page, test } from '@playwright/test';

const PESTANAS = [
  { nombre: 'Movimientos', ruta: 'movimientos' },
  { nombre: 'Fijos', ruta: 'fijos' },
  { nombre: 'Historial', ruta: 'historial' },
  { nombre: 'Hoy', ruta: 'hoy' },
];

/** Durante la transición conviven dos páginas: se busca el título dentro de la página de destino. */
const tituloDe = (page: Page, ruta: string) => page.locator(`app-${ruta}-page ion-title`);

test('se navega entre las cuatro pestañas', async ({ page }) => {
  await page.goto('/');
  await expect(page).toHaveURL(/\/hoy$/);
  await expect(tituloDe(page, 'hoy')).toBeVisible();
  await expect(page.locator('ion-tab-button')).toHaveText([
    'Hoy',
    'Movimientos',
    'Fijos',
    'Historial',
  ]);

  for (const { nombre, ruta } of PESTANAS) {
    await page.locator('ion-tab-button', { hasText: nombre }).click();
    await expect(page).toHaveURL(new RegExp(`/${ruta}$`));
    await expect(tituloDe(page, ruta)).toBeVisible();
    await expect(tituloDe(page, ruta)).toHaveText(nombre);
  }
});
