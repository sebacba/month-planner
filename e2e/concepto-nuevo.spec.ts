import { expect, Page, test } from '@playwright/test';
import {
  cargarIngreso,
  cerrarHojaSinGuardar,
  iniciarPeriodo,
  monto,
  montoEnfocado,
  sugerencia,
} from './ayudas';

test.beforeEach(async ({ page }) => {
  await iniciarPeriodo(page, '2026-11-01');
  await page.getByText('+ Ingreso').click();
  await cargarIngreso(page, '3000000', 'Sueldo');
});

/** Abre «+ Gasto», escribe el monto y el concepto, y devuelve la hoja. */
const nuevoGastoCon = async (page: Page, montoEscrito: string, concepto: string) => {
  await page.getByRole('button', { name: '+ Gasto' }).click();
  await (await montoEnfocado(page)).pressSequentially(montoEscrito);
  const hoja = page.locator('ion-modal');
  await hoja.getByLabel('Concepto').pressSequentially(concepto);
  return hoja;
};

const categoriaElegida = (page: Page, categoria: string) =>
  expect(
    page.locator('ion-modal').getByRole('button', { name: categoria, exact: true }),
  ).toHaveAttribute('aria-pressed', 'true');

test('E2E-03: concepto nuevo → «Usar «Pizza»» → aparece en la siguiente sugerencia', async ({
  page,
}) => {
  // RN-37: «Usar «Pizza»», con la categoría en "Otros" (RN-16), y guardar.
  let hoja = await nuevoGastoCon(page, '9000', 'Pizza');
  const usar = sugerencia(page, /^Usar «Pizza»/);
  await expect(usar).toBeVisible();
  await expect(usar).toContainText('concepto nuevo');
  await usar.click();
  await expect(hoja.getByLabel('Concepto')).toHaveValue('Pizza');
  await categoriaElegida(page, 'Otros');
  await hoja.getByRole('button', { name: 'Salidas', exact: true }).click();
  await hoja.getByText('Guardar gasto').click();
  await expect(hoja).toHaveCount(0);
  await expect(page.getByTestId('puedo-gastar')).toHaveText(monto('$ 91.000'));

  // En el gasto siguiente, "Pizza" ya se sugiere, con su uso y su categoría (RN-16).
  hoja = await nuevoGastoCon(page, '1000', 'piz');
  const pizza = sugerencia(page, /^Pizza/);
  await expect(pizza).toBeVisible();
  await expect(pizza).toContainText('1 uso');
  await expect(sugerencia(page, /^Usar «piz»/)).toBeVisible();
  await pizza.click();
  await categoriaElegida(page, 'Salidas');
  await cerrarHojaSinGuardar(page);
});

test('RN-37: si se cancela la hoja, el concepto nuevo no se agrega', async ({ page }) => {
  await nuevoGastoCon(page, '9000', 'Pizza');
  await sugerencia(page, /^Usar «Pizza»/).click();
  await categoriaElegida(page, 'Otros');
  await cerrarHojaSinGuardar(page);

  // No se guardó nada, así que "Pizza" sigue siendo nuevo.
  await expect(page.getByText('Todavía no cargaste gastos hoy. Usá «+ Gasto».')).toBeVisible();
  await nuevoGastoCon(page, '1000', 'piz');
  await expect(sugerencia(page, /^Usar «piz»/)).toBeVisible();
  await expect(sugerencia(page, /^Pizza/)).toHaveCount(0);
  await cerrarHojaSinGuardar(page);
});

test('RN-37 (decisión 6): guardar con el texto escrito, sin tocar «Usar», también lo agrega', async ({
  page,
}) => {
  const hoja = await nuevoGastoCon(page, '9000', 'Helado');
  await expect(sugerencia(page, /^Usar «Helado»/)).toBeVisible();
  await hoja.getByText('Guardar gasto').click();
  await expect(hoja).toHaveCount(0);

  await nuevoGastoCon(page, '1000', 'hel');
  await expect(sugerencia(page, /^Helado/)).toContainText('1 uso');
  await cerrarHojaSinGuardar(page);
});
