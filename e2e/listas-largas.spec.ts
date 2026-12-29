import { expect, test } from '@playwright/test';
import {
  agregarFijo,
  cargarGasto,
  cargarIngreso,
  iniciarPeriodo,
  irA,
  monto,
  paginaFijos,
} from './ayudas';

const CANTIDAD = 20;

test('E2E-10 (Movimientos): una lista larga se desplaza y ningún gasto queda comprimido (O1)', async ({
  page,
}) => {
  test.setTimeout(120_000);
  await iniciarPeriodo(page, '2026-11-01');
  await page.getByText('+ Ingreso').click();
  await cargarIngreso(page, '3000000', 'Sueldo');
  await page.goto('/hoy?hoy=2026-11-10');
  for (let n = 1; n <= CANTIDAD; n++) {
    const dia = String(1 + (n % 10)).padStart(2, '0');
    await cargarGasto(page, {
      monto: `${n * 100}`,
      concepto: `Gasto ${n}`,
      fecha: `2026-11-${dia}`,
    });
  }

  await irA(page, 'Movimientos');
  // Ionic deja Hoy en el DOM, oculta: se cuentan solo las filas de Movimientos.
  const filas = page.locator('app-movimientos-page').getByTestId('gasto-item');
  await expect(filas).toHaveCount(CANTIDAD);

  // Todas las filas tienen la misma altura: ninguna se aplastó para entrar en la pantalla.
  const alturas = await filas.evaluateAll((elementos) =>
    elementos.map((e) => e.getBoundingClientRect().height),
  );
  expect(Math.min(...alturas)).toBeGreaterThanOrEqual(56);
  expect(Math.max(...alturas) - Math.min(...alturas)).toBeLessThan(1);

  // La última fila no entra al principio, pero se llega desplazando y se ve completa.
  const ultima = filas.last();
  await expect(ultima).not.toBeInViewport();
  await ultima.scrollIntoViewIfNeeded();
  await expect(ultima).toBeInViewport({ ratio: 1 });
});

const CANTIDAD_FIJOS = 15;

test('E2E-10 (Fijos): una tabla larga se desplaza y ningún fijo queda comprimido (O1, H4.6)', async ({
  page,
}) => {
  test.setTimeout(120_000);
  await iniciarPeriodo(page, '2026-11-01');
  await irA(page, 'Fijos');
  for (let n = 1; n <= CANTIDAD_FIJOS; n++) {
    await agregarFijo(page, { concepto: `Fijo ${n}`, estimado: `${n * 1000}` });
  }

  // Ionic deja las otras pestañas en el DOM, ocultas: se cuentan solo las filas de Fijos.
  const filas = paginaFijos(page).getByTestId('fijo-item');
  await expect(filas).toHaveCount(CANTIDAD_FIJOS);

  // Todas las filas tienen la misma altura: ninguna se aplastó para entrar en la pantalla.
  const alturas = await filas.evaluateAll((elementos) =>
    elementos.map((e) => e.getBoundingClientRect().height),
  );
  expect(Math.min(...alturas)).toBeGreaterThanOrEqual(44);
  expect(Math.max(...alturas) - Math.min(...alturas)).toBeLessThan(1);

  // La última fila no entra al principio, pero se llega desplazando y se ve completa,
  // igual que la fila Total.
  // «Agregar gasto fijo» está debajo de la tabla: después de cargar, la página queda al final.
  await paginaFijos(page)
    .locator('ion-content')
    .evaluate((contenido) =>
      (contenido as HTMLElement & { scrollToTop(ms: number): Promise<void> }).scrollToTop(0),
    );
  const ultima = filas.last();
  await expect(ultima).not.toBeInViewport();
  await ultima.scrollIntoViewIfNeeded();
  await expect(ultima).toBeInViewport({ ratio: 1 });
  const total = paginaFijos(page).getByTestId('total-fijos');
  await total.scrollIntoViewIfNeeded();
  await expect(total).toBeInViewport({ ratio: 1 });
  await expect(paginaFijos(page).getByTestId('total-estimado')).toHaveText(monto('$ 120.000'));
});
