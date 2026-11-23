import { expect, Page, test } from '@playwright/test';

const PESTANAS = [
  { nombre: 'Movimientos', ruta: 'movimientos' },
  { nombre: 'Fijos', ruta: 'fijos' },
  { nombre: 'Historial', ruta: 'historial' },
  { nombre: 'Hoy', ruta: 'hoy' },
];

/** Durante la transición conviven dos páginas: se busca dentro de la página de destino. */
const pagina = (page: Page, ruta: string) => page.locator(`app-${ruta}-page`);

test('se navega entre las cuatro pestañas', async ({ page }) => {
  // Sin período abierto la app queda en el primer uso (RN-43): se inicia uno para ver las pestañas.
  await page.goto('/');
  await page.getByText('Iniciar período').click();
  await expect(page).toHaveURL(/\/hoy$/);
  await expect(page.locator('ion-tab-button')).toHaveText([
    'Hoy',
    'Movimientos',
    'Fijos',
    'Historial',
  ]);

  for (const { nombre, ruta } of PESTANAS) {
    await page.locator('ion-tab-button', { hasText: nombre }).click();
    await expect(page).toHaveURL(new RegExp(`/${ruta}$`));
    await expect(pagina(page, ruta)).toBeVisible();
  }
});
