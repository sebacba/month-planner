import { expect, test } from '@playwright/test';
import {
  agregarFijo,
  cargarGasto,
  cargarIngreso,
  cargarReal,
  cerrarPeriodo,
  filaFijo,
  iniciarPeriodo,
  mostrarPestana,
  montoExacto,
  paginaFijos,
  salirDePostCierre,
} from './ayudas';

/** Período del 01/11 al 30/11: sueldo $ 300.000, Alquiler pagado $ 148.000, Luz sin pagar y Café $ 5.000. */
test.beforeEach(async ({ page }) => {
  await iniciarPeriodo(page, '2026-11-01');
  await page.getByText('+ Ingreso').click();
  await cargarIngreso(page, '300000', 'Sueldo');
  await cargarGasto(page, { monto: '5000', concepto: 'Café' });
  await mostrarPestana(page, 'Fijos');
  await agregarFijo(page, { concepto: 'Alquiler', estimado: '140000' });
  await agregarFijo(page, { concepto: 'Luz', estimado: '20000' });
  await cargarReal(page, 'Alquiler', '148000');
});

test('E2E-08: cerrar por error y «Reiniciar» → el período vuelve como estaba y se puede seguir cargando (RN-44, N4)', async ({
  page,
}) => {
  await page.goto('/hoy?hoy=2026-11-10');
  const hoy = page.locator('app-hoy-page');
  // 300.000 − 148.000 − 20.000 − 5.000.
  await expect(hoy.getByTestId('disponible-periodo')).toHaveText(montoExacto('$ 127.000'));

  const postCierre = await cerrarPeriodo(page, { decision: 'descartar', alEstimado: true });
  await expect(
    postCierre.getByRole('heading', { name: 'Cerraste el período del 01/11 al 10/11' }),
  ).toBeVisible();
  await salirDePostCierre(page, 'reiniciar-periodo');
  await expect(
    page.getByText('Período reabierto: período del 01/11 al 30/11.', { exact: true }),
  ).toBeVisible();

  await expect(hoy.getByRole('heading', { name: 'Período del 01/11 al 30/11' })).toBeVisible();
  await expect(hoy.getByTestId('disponible-periodo')).toHaveText(montoExacto('$ 127.000'));
  await expect(hoy.getByTestId('dias-restantes')).toHaveText('21 (hasta el 30/11, incluye hoy)');

  const movimientos = await mostrarPestana(page, 'Movimientos');
  await expect(movimientos.getByTestId('gasto-item')).toHaveCount(1);
  await expect(movimientos.getByTestId('gasto-item')).toContainText('Café');
  await expect(movimientos.getByTestId('total-gastos')).toHaveText(montoExacto('$ 5.000'));
  await movimientos.getByRole('button', { name: 'Ingresos', exact: true }).click();
  await expect(movimientos.getByTestId('ingreso-item')).toHaveCount(1);
  await expect(movimientos.getByTestId('total-ingresos')).toHaveText(montoExacto('$ 300.000'));
  await expect(movimientos.getByTestId('arrastre-ingresos')).toHaveCount(0);

  await mostrarPestana(page, 'Fijos');
  await expect(paginaFijos(page).getByTestId('fijo-item')).toHaveCount(2);
  await expect(filaFijo(page, 'Alquiler').getByTestId('fijo-real')).toHaveText(
    montoExacto('$ 148.000'),
  );
  // N4: se cerró con el estimado, pero sigue pendiente.
  await expect(filaFijo(page, 'Luz').getByTestId('fijo-real')).toHaveText('—');

  const historial = await mostrarPestana(page, 'Historial');
  await expect(historial.getByTestId('historial-dia')).toHaveCount(10);
  await expect(historial.getByTestId('periodo-cerrado')).toHaveCount(0);

  await mostrarPestana(page, 'Hoy');
  await cargarGasto(page, { monto: '7000', concepto: 'Super' });
  await expect(hoy.getByTestId('disponible-periodo')).toHaveText(montoExacto('$ 120.000'));

  // Quedó guardado: al recargar sigue abierto.
  await page.reload();
  await expect(page).toHaveURL(/\/hoy$/);
  await expect(hoy.getByTestId('disponible-periodo')).toHaveText(montoExacto('$ 120.000'));
});

test('E2E-08, RN-42: al reiniciar con el fin estimado vencido, vuelve el aviso y todo el disponible queda para hoy', async ({
  page,
}) => {
  await page.goto('/hoy?hoy=2026-12-02');
  const postCierre = await cerrarPeriodo(page, { alEstimado: true });
  await expect(
    postCierre.getByRole('heading', { name: 'Cerraste el período del 01/11 al 02/12' }),
  ).toBeVisible();
  await salirDePostCierre(page, 'reiniciar-periodo');

  const hoy = page.locator('app-hoy-page');
  await expect(hoy.getByRole('heading', { name: 'Período del 01/11 al 30/11' })).toBeVisible();
  await expect(hoy.getByTestId('aviso-fin-estimado')).toHaveText(
    'Pasó el fin estimado (30/11). Todo el disponible queda para hoy. Cerrá el período o cambiá la fecha.',
  );
  await expect(hoy.getByTestId('dias-restantes')).toHaveText('1 (solo hoy)');
  await expect(hoy.getByTestId('presupuesto-hoy')).toHaveText(montoExacto('$ 127.000'));
});
