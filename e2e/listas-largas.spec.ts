import { expect, Locator, Page, test } from '@playwright/test';
import {
  abrirCerrado,
  abrirCierre,
  agregarFijo,
  cargarGasto,
  cargarIngreso,
  cerrarPeriodo,
  controlesCierre,
  deslizarDedo,
  iniciarPeriodo,
  irA,
  monto,
  montoExacto,
  mostrarPestana,
  paginaFijos,
  paginaHistorial,
  salirDePostCierre,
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

const CANTIDAD_DIAS = 60;

test('E2E-10 (Historial): un período de 60 días se desplaza y ningún día queda comprimido (O1, H5.3)', async ({
  page,
}) => {
  await iniciarPeriodo(page, '2026-11-01');
  await page.goto('/hoy?hoy=2026-12-30');
  await irA(page, 'Historial');
  const filas = paginaHistorial(page).getByTestId('historial-dia');
  await expect(filas).toHaveCount(CANTIDAD_DIAS);
  await expect(filas.first()).toContainText('mié 30/12');
  await expect(filas.last()).toContainText('dom 01/11');

  const alturas = await filas.evaluateAll((elementos) =>
    elementos.map((e) => e.getBoundingClientRect().height),
  );
  expect(Math.min(...alturas)).toBeGreaterThan(0);
  expect(Math.max(...alturas) - Math.min(...alturas)).toBeLessThan(1);

  await expect(filas.last()).not.toBeInViewport();
  await filas.last().scrollIntoViewIfNeeded();
  await expect(filas.last()).toBeInViewport({ ratio: 1 });
  await filas.first().scrollIntoViewIfNeeded();
  await expect(filas.first()).toBeInViewport({ ratio: 1 });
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

/** Posición del borde de arriba de la hoja. */
const bordeDe = async (hoja: Locator) => {
  const caja = await hoja.locator('.modal-wrapper').boundingBox();
  if (caja === null) throw new Error('La hoja no está a la vista.');
  return caja.y;
};

/**
 * Con el contenido desplazado, el dedo baja desde el medio para volver hacia arriba. Tiene que moverse
 * el contenido y no la hoja: si no, se cierra y se pierde lo elegido (RN-37). Se mide con el dedo apoyado,
 * porque un arrastre corto mueve la hoja y al soltar vuelve a su lugar.
 */
const volverConElDedo = async (page: Page, hoja: Locator, testigo: Locator) => {
  const alto = page.viewportSize()?.height ?? 0;
  const borde = await bordeDe(hoja);
  const antes = (await testigo.boundingBox())?.y ?? 0;
  await deslizarDedo(page, alto * 0.3, alto * 0.9, async () => {
    expect(await bordeDe(hoja), 'la hoja no se mueve con el dedo').toBeCloseTo(borde, 0);
  });
  await page.waitForTimeout(600);
  await expect(hoja).toBeVisible();
  expect(await bordeDe(hoja), 'la hoja sigue en su lugar').toBeCloseTo(borde, 0);
  const despues = (await testigo.boundingBox())?.y ?? 0;
  expect(despues, 'el contenido bajó con el dedo').toBeGreaterThan(antes + alto * 0.2);
};

/** Con la hoja recién abierta: el dedo llega hasta el último botón. */
const llegarConElDedo = async (page: Page, primero: Locator, ultimo: Locator) => {
  const alto = page.viewportSize()?.height ?? 0;
  await expect(ultimo).not.toBeInViewport();
  // La hoja entra con una animación: se espera a que esté quieta.
  await expect(primero).toBeInViewport({ ratio: 1 });
  await page.waitForTimeout(600);
  await expect(async () => {
    await deslizarDedo(page, alto * 0.85, alto * 0.25);
    await expect(ultimo).toBeInViewport({ ratio: 1, timeout: 300 });
  }).toPass({ timeout: 30_000 });
  // Termina el impulso del último deslizamiento.
  await page.waitForTimeout(600);
};

test('E2E-10 (P11): el detalle de un período de 60 días se recorre con el dedo sin que se cierre la hoja (O1, H6.3)', async ({
  page,
}) => {
  test.setTimeout(120_000);
  await iniciarPeriodo(page, '2026-11-01');
  await page.goto('/hoy?hoy=2026-12-30');
  await cerrarPeriodo(page);
  await salirDePostCierre(page, 'nuevo-periodo');
  await mostrarPestana(page, 'Historial');

  const hoja = await abrirCerrado(page);
  const filas = hoja.getByTestId('historial-dia');
  await expect(filas).toHaveCount(CANTIDAD_DIAS);
  await expect(filas.first()).toContainText('mié 30/12');
  await expect(filas.last()).toContainText('dom 01/11');
  const alturas = await filas.evaluateAll((elementos) =>
    elementos.map((e) => e.getBoundingClientRect().height),
  );
  expect(Math.min(...alturas)).toBeGreaterThan(0);
  expect(Math.max(...alturas) - Math.min(...alturas)).toBeLessThan(1);

  const cerrar = hoja.locator('ion-button', { hasText: 'Cerrar' });
  await llegarConElDedo(page, hoja.getByTestId('cerrado-resultado'), cerrar);
  await volverConElDedo(page, hoja, cerrar);
  await cerrar.click();
  await expect(hoja).toHaveCount(0);
});

const CATEGORIAS = [
  'Alimentos',
  'Transporte',
  'Salidas',
  'Hogar',
  'Salud',
  'Educación',
  'Ocio',
  'Otros',
];

test('E2E-10 (P13): con 8 categorías y 15 fijos sin monto real, se recorre con el dedo sin perder lo elegido (O1, H6.1)', async ({
  page,
}) => {
  test.setTimeout(120_000);
  await iniciarPeriodo(page, '2026-11-01');
  await page.getByText('+ Ingreso').click();
  await cargarIngreso(page, '300000', 'Sueldo');
  for (const [n, categoria] of CATEGORIAS.entries()) {
    await cargarGasto(page, { monto: `${(n + 1) * 1000}`, categoria });
  }
  await mostrarPestana(page, 'Fijos');
  for (let n = 1; n <= CANTIDAD_FIJOS; n++) {
    await agregarFijo(page, { concepto: `Fijo ${n}`, estimado: `${n * 1000}` });
  }
  await mostrarPestana(page, 'Hoy');

  const hoja = await abrirCierre(page);
  // 300.000 − 120.000 − 36.000.
  await expect(hoja.getByTestId('cierre-resultado')).toHaveText(montoExacto('$ 144.000'));
  await expect(hoja.getByTestId('cierre-categoria')).toHaveCount(CATEGORIAS.length);
  await expect(hoja.getByTestId('cierre-sin-real')).toContainText('15 fijos no tienen monto real');

  const { alEstimado, descartar, confirmacion, cerrar } = controlesCierre(page);
  await llegarConElDedo(page, hoja.getByTestId('advertencia-cierre'), cerrar);
  await alEstimado.check();
  await descartar.check();
  await confirmacion.check();
  await volverConElDedo(page, hoja, cerrar);
  await expect(alEstimado).toBeChecked();
  await expect(descartar).toBeChecked();
  await expect(confirmacion).toBeChecked();
  await cerrar.click();
  await expect(page).toHaveURL(/\/cierre$/);
});
