import { expect, Page, test } from '@playwright/test';
import { confirmarCierre, iniciarPeriodo, montoEnfocado, montoExacto } from './ayudas';

/** Excepciones sin atrapar de la página, desde que se llama. */
const escucharExcepciones = (page: Page): string[] => {
  const excepciones: string[] = [];
  page.on('pageerror', (error) => excepciones.push(`${error.name}: ${error.message}`));
  return excepciones;
};

test('E2E-14 (P13): un doble clic en «Cerrar período» abre una sola hoja, con la advertencia a la vista, y al cerrar queda solo P14 (RN-44)', async ({
  page,
}) => {
  const excepciones = escucharExcepciones(page);
  await iniciarPeriodo(page, '2026-11-01');
  await page.getByTestId('cerrar-periodo').filter({ visible: true }).dblclick();

  const hoja = page.locator('ion-modal');
  // `last`: si hubiera dos, la de arriba.
  await expect(hoja.last().getByTestId('rango-cierre')).toBeVisible();
  await expect.soft(hoja, 'una sola hoja').toHaveCount(1);
  await expect
    .soft(hoja.last().getByTestId('advertencia-cierre'), 'la hoja abre arriba')
    .toBeInViewport({ ratio: 1 });
  expect.soft(excepciones, 'sin excepciones al abrir').toEqual([]);

  // Comprueba también que no quede ninguna hoja sobre P14.
  await confirmarCierre(page);
  expect(excepciones).toEqual([]);
});

test('E2E-14 (P05): un doble clic en «+ Gasto» abre una sola hoja, y después de guardar no queda ninguna', async ({
  page,
}) => {
  const excepciones = escucharExcepciones(page);
  await iniciarPeriodo(page, '2026-11-01');
  await page.getByRole('button', { name: '+ Gasto' }).dblclick();

  const hoja = page.locator('ion-modal');
  await expect(hoja.last().getByLabel('Monto')).toBeVisible();
  await expect.soft(hoja, 'una sola hoja').toHaveCount(1);
  expect.soft(excepciones, 'sin excepciones al abrir').toEqual([]);

  await (await montoEnfocado(page)).pressSequentially('4000');
  await hoja.getByText('Guardar gasto').click();
  await expect(hoja).toHaveCount(0);
  await expect(page.getByTestId('disponible-periodo')).toHaveText(montoExacto('-$ 4.000'));

  // La siguiente apertura funciona como siempre.
  await page.getByRole('button', { name: '+ Gasto' }).click();
  await montoEnfocado(page);
  await expect(hoja).toHaveCount(1);
  expect(excepciones).toEqual([]);
});
