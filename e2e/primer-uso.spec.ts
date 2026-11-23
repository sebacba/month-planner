import { expect, Page, test } from '@playwright/test';

/** Los montos llevan un espacio duro entre "$" y el número. */
const monto = (texto: string) => new RegExp(texto.replace('$ ', '\\$\\s').replace(/\./g, '\\.'));

const iniciarPeriodo = async (page: Page, hoy: string) => {
  await page.goto(`/?hoy=${hoy}`);
  await expect(page).toHaveURL(/\/inicio/);
  await page.getByText('Iniciar período').click();
  await expect(page).toHaveURL(/\/hoy$/);
};

/** P04: al abrir la hoja, el foco va solo al monto. Se espera eso antes de escribir, como el usuario. */
const montoEnfocado = async (page: Page) => {
  const campo = page.locator('ion-modal').getByLabel('Monto');
  await expect(campo).toBeFocused();
  return campo;
};

const cargarIngreso = async (page: Page, montoEscrito: string, concepto: string) => {
  const hoja = page.locator('ion-modal');
  if (montoEscrito !== '') await (await montoEnfocado(page)).pressSequentially(montoEscrito);
  await hoja.getByLabel('Concepto').fill(concepto);
  await hoja.getByText('Guardar ingreso').click();
  await expect(hoja).toHaveCount(0);
};

test('E2E-07: en el primer uso solo se ve «Iniciar período» y no se puede navegar', async ({
  page,
}) => {
  await page.goto('/?hoy=2026-11-01');
  await expect(page).toHaveURL(/\/inicio$/);
  await expect(page.getByText('Empezá tu primer período')).toBeVisible();
  await expect(page.getByText(/se reparte hasta el 30\/11/)).toBeVisible();
  await expect(page.locator('ion-tab-bar')).toHaveCount(0);

  await page.goto('/movimientos');
  await expect(page).toHaveURL(/\/inicio$/);

  await page.getByText('Iniciar período').click();
  await expect(page).toHaveURL(/\/hoy$/);
  await expect(page.getByText('Período del 01/11 al 30/11 iniciado.')).toBeVisible();
  await expect(page.locator('ion-tab-bar')).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Período del 01/11 al 30/11' })).toBeVisible();
});

test('E2E-01 (parcial): iniciar → aviso de ingresos → cargar el sueldo → "Hoy podés gastar"', async ({
  page,
}) => {
  await iniciarPeriodo(page, '2026-11-01');
  await expect(page.getByText('Cargá tus ingresos del mes.')).toBeVisible();
  await expect(page.getByText('Hoy podés gastar')).toHaveCount(0);

  await page.getByText('Cargá tus ingresos del mes.').click();
  const campoMonto = await montoEnfocado(page);
  await campoMonto.pressSequentially('3000000');
  await expect(campoMonto).toHaveValue('3.000.000');
  await cargarIngreso(page, '', 'Sueldo');

  await expect(page.getByText(monto('Ingreso de $ 3.000.000 guardado'))).toBeVisible();
  await expect(page.getByText('Cargá tus ingresos del mes.')).toHaveCount(0);
  await expect(page.getByText('Hoy podés gastar')).toBeVisible();
  await expect(page.getByTestId('puedo-gastar')).toHaveText(monto('$ 100.000'));
  await expect(page.getByText('En ritmo')).toBeVisible();

  await page.getByText('Ver cómo se calcula ›').click();
  const desglose = page.locator('ion-modal');
  await expect(desglose.getByText('Cómo se calcula hoy')).toBeVisible();
  await expect(desglose.getByText('Días hasta el fin estimado (30/11, incluye hoy)')).toBeVisible();
  await desglose.getByText('Entendido').click();
  await expect(desglose).toHaveCount(0);
});

test('H1.5: los datos sobreviven al recargar', async ({ page }) => {
  await iniciarPeriodo(page, '2026-11-01');
  await page.getByText('+ Ingreso').click();
  await cargarIngreso(page, '3000000', 'Sueldo');
  await expect(page.getByTestId('puedo-gastar')).toHaveText(monto('$ 100.000'));

  await page.reload();
  await expect(page).toHaveURL(/\/hoy$/);
  await expect(page.getByTestId('puedo-gastar')).toHaveText(monto('$ 100.000'));
});

test('DT-7: con la fecha simulada de un día después, bajan los días restantes', async ({
  page,
}) => {
  await iniciarPeriodo(page, '2026-11-01');
  await page.getByText('+ Ingreso').click();
  await cargarIngreso(page, '3000000', 'Sueldo');

  await page.goto('/hoy?hoy=2026-11-02');
  await expect(page.getByText('Día 2')).toBeVisible();
  await expect(page.getByTestId('dias-restantes')).toContainText('29');
  await expect(page.getByTestId('puedo-gastar')).toHaveText(monto('$ 103.448'));
});

test('P04: valida monto, concepto y fecha con los mensajes del catálogo', async ({ page }) => {
  await iniciarPeriodo(page, '2026-11-10');
  await page.getByText('+ Ingreso').click();
  const hoja = page.locator('ion-modal');
  const campoMonto = await montoEnfocado(page);

  await hoja.getByText('Guardar ingreso').click();
  await expect(hoja.getByText('Ingresá un monto mayor a cero.')).toBeVisible();

  await campoMonto.pressSequentially('1000');
  await hoja.getByText('Guardar ingreso').click();
  await expect(hoja.getByText('Escribí un concepto, por ejemplo «Sueldo».')).toBeVisible();

  await hoja.getByLabel('Concepto').fill('Venta');
  await hoja.getByLabel('Fecha').fill('2026-11-05');
  await hoja.getByText('Guardar ingreso').click();
  await expect(hoja.getByText('La fecha tiene que estar entre el 10/11 y el 10/11.')).toBeVisible();
});
