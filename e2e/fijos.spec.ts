import { expect, Page, test } from '@playwright/test';
import {
  agregarFijo,
  cargarIngreso,
  cargarReal,
  filaFijo,
  iniciarPeriodo,
  irA,
  monto,
  paginaFijos,
} from './ayudas';

const AVISO_INGRESOS = 'Cargá tus ingresos del mes.';
const AVISO_FIJOS = 'Cargá tus gastos fijos del mes.';

/** Ionic deja las otras pestañas en el DOM, ocultas: se busca dentro de Hoy (DT-22). */
const paginaHoy = (page: Page) => page.locator('app-hoy-page');

/** Período del 01/11 al 30/11 con un sueldo de $ 3.000.000, ya en la pestaña Fijos. */
const conSueldoEnFijos = async (page: Page, sueldo = '3000000') => {
  await iniciarPeriodo(page, '2026-11-01');
  await page.getByText('+ Ingreso').click();
  await cargarIngreso(page, sueldo, 'Sueldo');
  await irA(page, 'Fijos');
  await expect(page).toHaveURL(/\/fijos$/);
};

test('E2E-01 (completo): avisos de ingresos y fijos → sueldo y un fijo → desaparecen → "Hoy podés gastar"', async ({
  page,
}) => {
  await iniciarPeriodo(page, '2026-11-01');
  const hoy = paginaHoy(page);
  await expect(hoy.getByText(AVISO_INGRESOS)).toBeVisible();
  await expect(hoy.getByText(AVISO_FIJOS)).toBeVisible();
  await expect(hoy.getByText('Hoy podés gastar')).toHaveCount(0);

  await hoy.getByText(AVISO_INGRESOS).click();
  await cargarIngreso(page, '3000000', 'Sueldo');
  await expect(hoy.getByText(AVISO_INGRESOS)).toHaveCount(0);
  await expect(hoy.getByText(AVISO_FIJOS)).toBeVisible();

  // En Hoy, el aviso de fijos lleva a la pestaña Fijos; ahí, el aviso abre P09.
  await hoy.getByText(AVISO_FIJOS).click();
  await expect(page).toHaveURL(/\/fijos$/);
  const fijos = paginaFijos(page);
  await expect(fijos.getByText(AVISO_FIJOS)).toBeVisible();
  await fijos.getByText(AVISO_FIJOS).click();
  const hoja = page.locator('ion-modal');
  await expect(hoja.getByText('Nuevo gasto fijo')).toBeVisible();
  await expect(hoja.getByRole('button', { name: 'Hogar', exact: true })).toHaveAttribute(
    'aria-pressed',
    'true',
  );
  await expect(hoja.getByLabel(/Agregarlo también a la plantilla/)).toBeChecked();
  await hoja.getByLabel('Concepto').fill('Alquiler');
  await hoja.getByLabel('Monto estimado').pressSequentially('900000');
  await expect(hoja.getByLabel('Monto estimado')).toHaveValue('900.000');
  await hoja.getByText('Agregar gasto fijo').click();
  await expect(hoja).toHaveCount(0);

  await expect(page.getByText('Alquiler agregado a los fijos')).toBeVisible();
  await expect(fijos.getByText(AVISO_FIJOS)).toHaveCount(0);
  await expect(filaFijo(page, 'Alquiler')).toBeVisible();

  await irA(page, 'Hoy');
  await expect(hoy.getByText(AVISO_FIJOS)).toHaveCount(0);
  await expect(hoy.getByText(AVISO_INGRESOS)).toHaveCount(0);
  await expect(hoy.getByText('Hoy podés gastar')).toBeVisible();
  // (3.000.000 − 900.000) ÷ 30 días
  await expect(hoy.getByTestId('puedo-gastar')).toHaveText(monto('$ 70.000'));
});

test('E2E-04: cargar un real menor al estimado → el total real se actualiza y el presupuesto sube', async ({
  page,
}) => {
  await conSueldoEnFijos(page);
  await agregarFijo(page, { concepto: 'Luz', estimado: '100000' });
  const fijos = paginaFijos(page);
  await expect(fijos.getByTestId('total-estimado')).toHaveText(monto('$ 100.000'));
  await expect(fijos.getByTestId('total-real')).toHaveText(monto('$ 0'));
  await expect(filaFijo(page, 'Luz').getByTestId('fijo-real')).toHaveText('—');

  await irA(page, 'Hoy');
  // (3.000.000 − 100.000) ÷ 30 días
  await expect(paginaHoy(page).getByTestId('puedo-gastar')).toHaveText(monto('$ 96.667'));

  await irA(page, 'Fijos');
  await cargarReal(page, 'Luz', '80000');
  await expect(
    page.getByText(monto('Luz: $ 20.000 menos de lo estimado, que vuelven a tu disponible.')),
  ).toBeVisible();
  await expect(filaFijo(page, 'Luz').getByTestId('fijo-real')).toHaveText(monto('$ 80.000'));
  await expect(fijos.getByTestId('total-real')).toHaveText(monto('$ 80.000'));
  await expect(fijos.getByTestId('total-estimado')).toHaveText(monto('$ 100.000'));
  await expect(fijos.getByTestId('nota-fijos')).toContainText(
    monto('Hoy se descuentan $ 80.000 del disponible'),
  );

  await irA(page, 'Hoy');
  // (3.000.000 − 80.000) ÷ 30 días: el presupuesto subió.
  await expect(paginaHoy(page).getByTestId('puedo-gastar')).toHaveText(monto('$ 97.333'));

  // P03 muestra la línea de fijos con el comprometido.
  await paginaHoy(page).getByText('Ver cómo se calcula ›').click();
  const desglose = page.locator('ion-modal');
  await expect(desglose.locator('tr', { hasText: 'Gastos fijos comprometidos' })).toContainText(
    monto('$ 80.000'),
  );
});

test('H4.4: borrar el monto real vuelve a contar el estimado', async ({ page }) => {
  await conSueldoEnFijos(page);
  await agregarFijo(page, { concepto: 'Luz', estimado: '100000' });
  await cargarReal(page, 'Luz', '80000');
  await expect(filaFijo(page, 'Luz').getByTestId('fijo-real')).toHaveText(monto('$ 80.000'));

  await cargarReal(page, 'Luz', '');
  await expect(page.getByText('Luz guardado.')).toBeVisible();
  await expect(filaFijo(page, 'Luz').getByTestId('fijo-real')).toHaveText('—');
  await expect(paginaFijos(page).getByTestId('nota-fijos')).toContainText(
    monto('Hoy se descuentan $ 100.000 del disponible'),
  );
});

test('H4.4: omitir con «Deshacer» y después «Incluir este mes»', async ({ page }) => {
  await conSueldoEnFijos(page);
  await agregarFijo(page, { concepto: 'Alquiler', estimado: '1400000' });
  const hoja = page.locator('ion-modal');
  const real = filaFijo(page, 'Alquiler').getByTestId('fijo-real');

  await filaFijo(page, 'Alquiler').click();
  await hoja.getByText('Omitir este mes').click();
  await expect(hoja).toHaveCount(0);
  await expect(page.getByText(monto('Alquiler omitido. Se liberan $ 1.400.000.'))).toBeVisible();
  await expect(real).toHaveText('Omitido');
  await page.locator('ion-toast').getByRole('button', { name: 'Deshacer' }).click();
  await expect(real).toHaveText('—');

  await filaFijo(page, 'Alquiler').click();
  await hoja.getByText('Omitir este mes').click();
  await expect(real).toHaveText('Omitido');
  await expect(paginaFijos(page).getByTestId('total-estimado')).toHaveText(monto('$ 0'));

  await filaFijo(page, 'Alquiler').click();
  await expect(hoja.getByLabel('Monto real')).toHaveCount(0);
  await hoja.getByText('Incluir este mes').click();
  await expect(hoja).toHaveCount(0);
  await expect(page.getByText('Alquiler vuelve a contar este mes.')).toBeVisible();
  await expect(real).toHaveText('—');
  await expect(paginaFijos(page).getByTestId('total-estimado')).toHaveText(monto('$ 1.400.000'));
});

test('H4.5, RN-22: si los fijos superan los ingresos, la alerta muestra esa causa', async ({
  page,
}) => {
  await conSueldoEnFijos(page, '100000');
  await agregarFijo(page, { concepto: 'Alquiler', estimado: '150000' });
  await irA(page, 'Hoy');
  await expect(paginaHoy(page).getByRole('alert')).toHaveText(
    'Disponible negativo. Tus gastos fijos superan tus ingresos.',
  );
});

test('H4.3: P09 valida el concepto y el estimado con los mensajes del catálogo (§6.2)', async ({
  page,
}) => {
  await conSueldoEnFijos(page);
  await paginaFijos(page).getByText('Agregar gasto fijo').click();
  const hoja = page.locator('ion-modal');
  await hoja.getByText('Agregar gasto fijo').click();
  await expect(hoja.getByText('Escribí un concepto para el gasto fijo.')).toBeVisible();

  await hoja.getByLabel('Concepto').fill('Internet');
  await hoja.getByText('Agregar gasto fijo').click();
  await expect(hoja.getByText('Ingresá el monto estimado (puede ser cero).')).toBeVisible();
});

test('H4.6: con la pantalla angosta, la tabla de tres columnas se lee bien', async ({ page }) => {
  await conSueldoEnFijos(page);
  const largo = 'Cuota del préstamo personal del banco xy';
  expect(largo.length).toBeLessThanOrEqual(40);
  await agregarFijo(page, { concepto: largo, estimado: '1234567' });
  const fila = filaFijo(page, largo);
  await expect(fila).toBeVisible();

  // Los montos no se cortan: cada celda muestra todo su contenido y queda dentro de la pantalla.
  for (const celda of [fila.getByTestId('fijo-estimado'), fila.getByTestId('fijo-real')]) {
    const { cabe, dentro } = await celda.evaluate((e) => ({
      cabe: e.scrollWidth <= e.clientWidth,
      dentro: e.getBoundingClientRect().right <= window.innerWidth,
    }));
    expect(cabe).toBe(true);
    expect(dentro).toBe(true);
  }
  await expect(fila.getByTestId('fijo-estimado')).toHaveText(monto('$ 1.234.567'));
  // El concepto largo se parte en varias líneas en lugar de empujar los montos.
  await expect(fila.getByTestId('fijo-concepto')).toHaveText(largo);
});
