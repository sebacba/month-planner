import { expect, test } from '@playwright/test';
import {
  cargarGasto,
  cargarIngreso,
  cerrarHojaSinGuardar,
  iniciarPeriodo,
  irA,
  monto,
  montoEnfocado,
  sugerencia,
} from './ayudas';

test.beforeEach(async ({ page }) => {
  await iniciarPeriodo(page, '2026-11-01');
  await page.getByText('+ Ingreso').click();
  await cargarIngreso(page, '3000000', 'Sueldo');
});

test('E2E-02: cargar un gasto con un concepto existente → se sugiere la categoría → el panel baja', async ({
  page,
}) => {
  await cargarGasto(page, { monto: '4000', concepto: 'Uber', categoria: 'Transporte' });
  await expect(page.getByTestId('puedo-gastar')).toHaveText(monto('$ 96.000'));

  await page.getByRole('button', { name: '+ Gasto' }).click();
  const hoja = page.locator('ion-modal');
  await (await montoEnfocado(page)).pressSequentially('5000');
  await hoja.getByLabel('Concepto').pressSequentially('ub');

  // RN-35, RN-36: la sugerencia muestra su cantidad de usos.
  const uber = sugerencia(page, /^Uber/);
  await expect(uber).toBeVisible();
  await expect(uber).toContainText('1 uso');
  await uber.click();

  // RN-16: la categoría pasa a la última usada con "Uber".
  await expect(hoja.getByLabel('Concepto')).toHaveValue('Uber');
  await expect(hoja.getByRole('button', { name: 'Transporte', exact: true })).toHaveAttribute(
    'aria-pressed',
    'true',
  );
  await hoja.getByText('Guardar gasto').click();
  await expect(hoja).toHaveCount(0);

  // El panel baja con el gasto nuevo.
  await expect(page.getByTestId('gastado-hoy')).toHaveText(monto('Gastaste $ 9.000'));
  await expect(page.getByTestId('puedo-gastar')).toHaveText(monto('$ 91.000'));
});

test('H3.3, RN-34: " UBER " usa el concepto "Uber" sin duplicarlo', async ({ page }) => {
  await cargarGasto(page, { monto: '4000', concepto: 'Uber', categoria: 'Transporte' });

  await page.getByRole('button', { name: '+ Gasto' }).click();
  const hoja = page.locator('ion-modal');
  await (await montoEnfocado(page)).pressSequentially('2000');
  await hoja.getByLabel('Concepto').fill(' UBER ');
  await expect(sugerencia(page, /^Uber/)).toBeVisible();
  await expect(sugerencia(page, /Usar/)).toHaveCount(0);
  await hoja.getByText('Guardar gasto').click();
  await expect(hoja).toHaveCount(0);

  // Los dos gastos quedan con la escritura original.
  await irA(page, 'Movimientos');
  const movimientos = page.locator('app-movimientos-page');
  await expect(movimientos.getByTestId('gasto-item').filter({ hasText: 'Uber' })).toHaveCount(2);
  await expect(movimientos.getByTestId('gasto-item').filter({ hasText: /UBER/ })).toHaveCount(0);

  // Y en el catálogo hay un solo "Uber", ahora con 2 usos.
  await irA(page, 'Hoy');
  await page.getByRole('button', { name: '+ Gasto' }).click();
  await montoEnfocado(page);
  await hoja.getByLabel('Concepto').pressSequentially('ub');
  await expect(sugerencia(page, /^Uber/)).toHaveCount(1);
  await expect(sugerencia(page, /^Uber/)).toContainText('2 usos');
  await cerrarHojaSinGuardar(page);
});

test('RN-35: en un ingreso solo se sugieren conceptos de ingresos', async ({ page }) => {
  await cargarGasto(page, { monto: '4000', concepto: 'Super', categoria: 'Alimentos' });

  await page.getByText('+ Ingreso').click();
  await montoEnfocado(page);
  await page.locator('ion-modal').getByLabel('Concepto').pressSequentially('su');
  await expect(sugerencia(page, /^Sueldo/)).toBeVisible();
  await expect(sugerencia(page, /^Super/)).toHaveCount(0);
  await cerrarHojaSinGuardar(page);
});

test('pantalla baja: la lista de sugerencias se ve completa', async ({ page }) => {
  test.setTimeout(90_000);
  for (const concepto of ['Café', 'Carnicería', 'Cafetería', 'Cargador', 'Cama']) {
    await cargarGasto(page, { monto: '100', concepto });
  }

  await page.getByRole('button', { name: '+ Gasto' }).click();
  await montoEnfocado(page);
  await page.locator('ion-modal').getByLabel('Concepto').pressSequentially('ca');

  // RN-36: cinco sugerencias y «Usar «ca»», todas a la vista sin desplazar.
  const opciones = page.locator('ion-modal').getByRole('option');
  await expect(opciones).toHaveCount(6);
  for (const opcion of await opciones.all()) {
    await expect(opcion).toBeInViewport({ ratio: 1 });
  }
  await cerrarHojaSinGuardar(page);
});
