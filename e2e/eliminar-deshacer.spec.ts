import { expect, test } from '@playwright/test';
import { cargarGasto, cargarIngreso, iniciarPeriodo, irA, monto } from './ayudas';

test.beforeEach(async ({ page }) => {
  await iniciarPeriodo(page, '2026-11-01');
  await page.getByText('+ Ingreso').click();
  await cargarIngreso(page, '3000000', 'Sueldo');
});

test('H2.1: cargar un gasto lo muestra en Hoy y recalcula el panel', async ({ page }) => {
  await expect(page.getByText('Todavía no cargaste gastos hoy. Usá «+ Gasto».')).toBeVisible();
  await cargarGasto(page, { monto: '40000', concepto: 'Super', categoria: 'Alimentos' });

  await expect(page.getByText(monto('Gasto de $ 40.000 guardado'))).toBeVisible();
  await expect(page.getByTestId('gastado-hoy')).toHaveText(monto('Gastaste $ 40.000'));
  await expect(page.getByTestId('puedo-gastar')).toHaveText(monto('$ 60.000'));
  await expect(page.getByTestId('gasto-item')).toContainText('Super');
});

test('H2.2: al día siguiente, el presupuesto bajó y el cuadrado de ayer está rojo', async ({
  page,
}) => {
  await cargarGasto(page, { monto: '130000' });
  await expect(page.getByTestId('gastado-hoy')).toHaveText(monto('Te pasaste $ 30.000'));

  await page.goto('/hoy?hoy=2026-11-02');
  await expect(page.getByTestId('presupuesto-hoy')).toHaveText(monto('$ 98.966'));
  await expect(page.getByTestId('ultimo-dia').first()).toHaveClass(/bad/);
});

test('H2.3: la alerta de disponible negativo aparece apenas se gasta más que el disponible', async ({
  page,
}) => {
  await cargarGasto(page, { monto: '3500000' });
  await expect(page.getByRole('alert')).toHaveText(
    'Disponible negativo. Superaste el ritmo de gasto del período.',
  );
});

test('E2E-06: eliminar un gasto y deshacer', async ({ page }) => {
  await cargarGasto(page, { monto: '5000', concepto: 'Café' });
  await irA(page, 'Movimientos');
  // Ionic deja las otras pestañas en el DOM, ocultas: se busca dentro de Movimientos.
  const movimientos = page.locator('app-movimientos-page');
  await expect(movimientos.getByTestId('total-gastos')).toHaveText(monto('$ 5.000'));

  // Cancelar no elimina.
  await movimientos.getByText('Café').click();
  await page.locator('ion-modal').getByText('Eliminar').click();
  const dialogo = page.locator('ion-alert');
  await expect(dialogo.getByText('¿Eliminar este movimiento?')).toBeVisible();
  await dialogo.getByRole('button', { name: 'Cancelar' }).click();
  await expect(dialogo).toHaveCount(0);
  await expect(page.locator('ion-modal')).toHaveCount(1);

  // Eliminar y deshacer.
  await page.locator('ion-modal').getByText('Eliminar').click();
  await dialogo.getByRole('button', { name: 'Eliminar' }).click();
  await expect(page.locator('ion-modal')).toHaveCount(0);
  await expect(movimientos.getByText('Todavía no hay gastos en este período.')).toBeVisible();
  await expect(page.getByText('Gasto eliminado')).toBeVisible();
  await page.locator('ion-toast').getByRole('button', { name: 'Deshacer' }).click();
  // Vuelve en el momento del toque, sin esperar a que el mensaje termine de irse (antes, ~1,6 s).
  await expect(movimientos.getByText('Café')).toBeVisible({ timeout: 1000 });
  await expect(movimientos.getByTestId('total-gastos')).toHaveText(monto('$ 5.000'));

  // Hoy también lo vuelve a mostrar.
  await irA(page, 'Hoy');
  await expect(page.getByTestId('gastado-hoy')).toHaveText(monto('Gastaste $ 5.000'));
});

test('los mensajes aparecen encima de la barra de pestañas, sin taparla', async ({ page }) => {
  await cargarGasto(page, { monto: '40000' });
  // La caja visible del toast está en su shadow DOM. Puede seguir en pantalla el del ingreso.
  const mensaje = page
    .locator('ion-toast .toast-wrapper')
    .filter({ hasText: monto('Gasto de $ 40.000 guardado') });
  await expect(mensaje).toBeVisible();
  // Se espera a que termine la animación de entrada antes de medir.
  await page.waitForTimeout(600);
  const cajaMensaje = await mensaje.boundingBox();
  const cajaBarra = await page.locator('ion-tab-bar').boundingBox();
  if (!cajaMensaje || !cajaBarra) throw new Error('No se pudo medir el mensaje o la barra');
  expect(cajaMensaje.y + cajaMensaje.height).toBeLessThanOrEqual(cajaBarra.y);
});

test('H2.4: editar un gasto de ayer recalcula el presupuesto de hoy', async ({ page }) => {
  await cargarGasto(page, { monto: '10000', concepto: 'Cena' });
  await page.goto('/movimientos?hoy=2026-11-02');
  await page.locator('app-movimientos-page').getByText('Cena').click();
  const hoja = page.locator('ion-modal');
  await expect(hoja.getByText('Editar gasto')).toBeVisible();
  const campoMonto = hoja.getByLabel('Monto');
  await campoMonto.fill('');
  await campoMonto.pressSequentially('39000');
  await hoja.getByText('Guardar cambios').click();
  await expect(hoja).toHaveCount(0);
  await expect(page.getByText('Gasto actualizado')).toBeVisible();

  await irA(page, 'Hoy');
  await expect(page.getByTestId('presupuesto-hoy')).toHaveText(monto('$ 102.103'));
});

test('H2.4: eliminar un ingreso y deshacer', async ({ page }) => {
  await irA(page, 'Movimientos');
  const movimientos = page.locator('app-movimientos-page');
  await movimientos.getByRole('button', { name: 'Ingresos' }).click();
  await movimientos.getByText('Sueldo').click();
  await page.locator('ion-modal').getByText('Eliminar').click();
  await page.locator('ion-alert').getByRole('button', { name: 'Eliminar' }).click();
  await expect(movimientos.getByText('Todavía no cargaste ingresos.')).toBeVisible();
  await page.locator('ion-toast').getByRole('button', { name: 'Deshacer' }).click();
  await expect(movimientos.getByTestId('total-ingresos')).toHaveText(monto('$ 3.000.000'));
});
