import { expect, test } from '@playwright/test';
import {
  abrirFinEstimado,
  cambiarFin,
  cargarGasto,
  cargarIngreso,
  comprobarFila,
  iniciarPeriodo,
  irA,
  montoExacto,
  paginaHistorial,
} from './ayudas';

const AVISO =
  'Pasó el fin estimado (30/11). Todo el disponible queda para hoy. Cerrá el período o cambiá la fecha.';

/** Período del 01/11 al 30/11, con un sueldo de $ 300.000 y un gasto de $ 4.000 el 01/11. */
test.beforeEach(async ({ page }) => {
  await iniciarPeriodo(page, '2026-11-01');
  await page.getByText('+ Ingreso').click();
  await cargarIngreso(page, '300000', 'Sueldo');
  await cargarGasto(page, { monto: '4000' });
});

test('E2E-09: cambiar el fin estimado recalcula el presupuesto y todo el historial (RN-17, RN-42, RN-45)', async ({
  page,
}) => {
  await page.goto('/hoy?hoy=2026-11-02');
  const hoy = page.locator('app-hoy-page');
  // (300.000 − 4.000) ÷ 29 días.
  await expect(hoy.getByTestId('presupuesto-hoy')).toHaveText(montoExacto('$ 10.207'));

  await cambiarFin(page, '2026-12-10');
  await expect(page.getByText('El presupuesto ahora se reparte hasta el 10/12.')).toBeVisible();
  await expect(hoy.getByRole('heading', { name: 'Período del 01/11 al 10/12' })).toBeVisible();
  await expect(hoy.getByTestId('dias-restantes')).toContainText('39');
  // 296.000 ÷ 39 días.
  await expect(hoy.getByTestId('presupuesto-hoy')).toHaveText(montoExacto('$ 7.590'));

  await irA(page, 'Historial');
  const historial = paginaHistorial(page);
  await expect(
    historial.getByRole('heading', { name: 'Período del 01/11 al 10/12' }),
  ).toBeVisible();
  await comprobarFila(page, 'lun 02/11', ['$ 7.590', '$ 0', '$ 7.590']);
  // 300.000 ÷ 40 días: también cambió el día que ya había pasado.
  await comprobarFila(page, 'dom 01/11', ['$ 7.500', '$ 4.000', '$ 3.500']);
  await expect(historial.getByTestId('conteo-ok')).toHaveText('2 en ritmo');
});

test('H5.1, RN-42: una fecha pasada o vacía muestra el error debajo del campo; se corrige y guarda', async ({
  page,
}) => {
  await page.goto('/hoy?hoy=2026-11-03');
  const hoja = await abrirFinEstimado(page);
  const campo = hoja.getByLabel('Fecha');
  const error = hoja.getByRole('alert');

  for (const invalida of ['2026-11-02', '']) {
    await campo.fill(invalida);
    await expect(error).toHaveCount(0);
    await hoja.getByText('Guardar', { exact: true }).click();
    await expect(error).toHaveText('Elegí una fecha desde hoy, 03/11, en adelante.');
    const [cajaCampo, cajaError] = [await campo.boundingBox(), await error.boundingBox()];
    expect(cajaError?.y).toBeGreaterThanOrEqual((cajaCampo?.y ?? 0) + (cajaCampo?.height ?? 0));
  }

  await campo.fill('2026-11-03');
  await hoja.getByText('Guardar', { exact: true }).click();
  await expect(hoja).toHaveCount(0);
  await expect(page.getByTestId('dias-restantes')).toHaveText('1 (hasta el 03/11, incluye hoy)');
});

test('H5.1, RN-42: el fin estimado nuevo sobrevive al recargar', async ({ page }) => {
  await cambiarFin(page, '2026-12-10');
  await expect(page.getByRole('heading', { name: 'Período del 01/11 al 10/12' })).toBeVisible();

  await page.reload();
  await expect(page).toHaveURL(/\/hoy$/);
  await expect(page.getByRole('heading', { name: 'Período del 01/11 al 10/12' })).toBeVisible();
  await expect(page.getByTestId('presupuesto-hoy')).toHaveText(montoExacto('$ 7.500'));
});

test('H5.1: con la pantalla baja, el campo, el error y «Guardar» de P12 se ven enteros', async ({
  page,
}) => {
  const hoja = await abrirFinEstimado(page);
  await hoja.getByLabel('Fecha').fill('');
  await hoja.getByText('Guardar', { exact: true }).click();
  await expect(hoja.getByRole('alert')).toBeInViewport({ ratio: 1 });
  await expect(hoja.getByLabel('Fecha')).toBeInViewport({ ratio: 1 });
  await expect(hoja.locator('ion-button', { hasText: 'Guardar' })).toBeInViewport({ ratio: 1 });
});

test('H5.2, RN-42: si pasó el fin estimado, Hoy avisa y al cambiarlo el aviso se va', async ({
  page,
}) => {
  await page.goto('/hoy?hoy=2026-12-02');
  const aviso = page.getByTestId('aviso-fin-estimado');
  await expect(aviso).toHaveText(AVISO);
  await expect(page.getByTestId('dias-restantes')).toHaveText('1 (solo hoy)');
  await expect(page.getByTestId('presupuesto-hoy')).toHaveText(montoExacto('$ 296.000'));

  await aviso.click();
  const hoja = page.locator('ion-modal');
  await hoja.getByLabel('Fecha').fill('2026-12-10');
  await hoja.getByText('Guardar', { exact: true }).click();
  await expect(hoja).toHaveCount(0);
  await expect(aviso).toHaveCount(0);
  await expect(page.getByTestId('dias-restantes')).toHaveText('9 (hasta el 10/12, incluye hoy)');
  // 296.000 ÷ 9 días.
  await expect(page.getByTestId('presupuesto-hoy')).toHaveText(montoExacto('$ 32.889'));
});
