import { expect, test } from '@playwright/test';
import {
  abrirCerrado,
  cargarGasto,
  cargarIngreso,
  cerrarPeriodo,
  comprobarMontosDelDia,
  iniciarPeriodo,
  mostrarPestana,
  montoExacto,
  paginaHistorial,
  salirDePostCierre,
} from './ayudas';

test('E2E-13: varios cierres el mismo día → lista del último al primero, y el detalle llega hasta el cierre (RN-45, F08, N9)', async ({
  page,
}) => {
  await iniciarPeriodo(page, '2026-11-01');
  await page.getByText('+ Ingreso').click();
  await cargarIngreso(page, '300000', 'Sueldo');
  await cargarGasto(page, { monto: '4000' });

  // Tres cierres el 03/11. Los dos últimos tienen también el mismo inicio: solo los separa el orden.
  await page.goto('/hoy?hoy=2026-11-03');
  await cerrarPeriodo(page, { decision: 'arrastrar' });
  await salirDePostCierre(page, 'nuevo-periodo');
  await cargarGasto(page, { monto: '6000' });
  await cerrarPeriodo(page, { decision: 'descartar' });
  await salirDePostCierre(page, 'nuevo-periodo');
  await cerrarPeriodo(page, { decision: 'arrastrar' });
  await salirDePostCierre(page, 'nuevo-periodo');

  // Dos días después: el detalle de un cerrado no sigue creciendo.
  await page.goto('/historial?hoy=2026-11-05');
  const historial = paginaHistorial(page);
  await expect(historial.getByText('Períodos cerrados')).toBeVisible();
  await expect(historial.getByTestId('cantidad-cerrados')).toHaveText('3');
  const cerrados = historial.getByTestId('periodo-cerrado');
  await expect(cerrados).toHaveCount(3);
  for (const [posicion, nombre, decision, resultado] of [
    [0, 'Período del 03/11 al 03/11', 'Saldo arrastrado', '$ 0'],
    // 296.000 de arrastre − 6.000.
    [1, 'Período del 03/11 al 03/11', 'Saldo descartado', '$ 290.000'],
    // 300.000 − 4.000.
    [2, 'Período del 01/11 al 03/11', 'Saldo arrastrado', '$ 296.000'],
  ] as const) {
    const fila = cerrados.nth(posicion);
    await expect(fila).toContainText(nombre);
    await expect(fila).toContainText(decision);
    await expect(fila.getByText(montoExacto(resultado))).toBeVisible();
  }

  const hoja = await abrirCerrado(page, 2);
  await expect(hoja.getByRole('heading', { name: 'Período del 01/11 al 03/11' })).toBeVisible();
  await expect(hoja.getByTestId('cerrado-resultado')).toHaveText(montoExacto('$ 296.000'));
  await expect(hoja.getByTestId('cerrado-decision')).toHaveText('Arrastrado al período siguiente');
  await expect(hoja.getByText('Período cerrado, solo lectura.')).toBeVisible();
  await expect(hoja.getByTestId('conteo-ok')).toHaveText('3 en ritmo');
  await expect(hoja.getByTestId('conteo-warn')).toHaveText('0 al límite');
  await expect(hoja.getByTestId('conteo-bad')).toHaveText('0 excedidos');

  // Del cierre al inicio, repartido hasta el fin estimado que tenía (30/11).
  const dias = hoja.getByTestId('historial-dia');
  await expect(dias).toHaveCount(3);
  await expect(dias.nth(0)).toContainText('mar 03/11');
  await comprobarMontosDelDia(dias.nth(0), ['$ 10.571', '$ 0', '$ 10.571']); // 296.000 ÷ 28
  await expect(dias.nth(1)).toContainText('lun 02/11');
  await comprobarMontosDelDia(dias.nth(1), ['$ 10.207', '$ 0', '$ 10.207']); // 296.000 ÷ 29
  await expect(dias.nth(2)).toContainText('dom 01/11');
  await comprobarMontosDelDia(dias.nth(2), ['$ 10.000', '$ 4.000', '$ 6.000']); // 300.000 ÷ 30

  await hoja.getByText('Cerrar', { exact: true }).click();
  await expect(hoja).toHaveCount(0);
  await expect(page).toHaveURL(/\/historial/);

  await abrirCerrado(page, 1);
  await expect(hoja.getByTestId('cerrado-resultado')).toHaveText(montoExacto('$ 290.000'));
  await expect(hoja.getByTestId('cerrado-decision')).toHaveText('Descartado');
  await expect(dias).toHaveCount(1);
});

test('H6.3: sin períodos cerrados, Historial no muestra la sección', async ({ page }) => {
  await iniciarPeriodo(page, '2026-11-01');
  const historial = await mostrarPestana(page, 'Historial');
  await expect(historial.getByTestId('cerrar-periodo')).toBeVisible();
  await expect(historial.getByText('Períodos cerrados')).toHaveCount(0);
});
