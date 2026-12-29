import { expect, test } from '@playwright/test';
import {
  agregarFijo,
  cambiarFin,
  cargarGasto,
  cargarIngreso,
  comprobarFila,
  filaHistorial,
  iniciarPeriodo,
  irA,
  montoEnfocado,
  paginaHistorial,
} from './ayudas';

test('H5.3, RN-17: corregir un gasto viejo desde Movimientos recalcula el historial', async ({
  page,
}) => {
  await iniciarPeriodo(page, '2026-11-01');
  await page.getByText('+ Ingreso').click();
  await cargarIngreso(page, '300000', 'Sueldo');
  await page.goto('/hoy?hoy=2026-11-04');
  await cargarGasto(page, { monto: '4000', concepto: 'Farmacia', fecha: '2026-11-01' });
  await cargarGasto(page, { monto: '7000', concepto: 'Super', fecha: '2026-11-02' });
  await cargarGasto(page, { monto: '3000', concepto: 'Café', fecha: '2026-11-04' });

  // Se entra por el enlace de «Últimos días».
  await page.getByText('Historial ›').click();
  await expect(page).toHaveURL(/\/historial$/);
  const historial = paginaHistorial(page);
  await expect(historial.getByTestId('historial-dia')).toHaveCount(4);
  await comprobarFila(page, 'mié 04/11', ['$ 10.704', '$ 3.000', '$ 7.704']);
  // El 03/11 no tuvo gastos y también tiene su fila.
  await comprobarFila(page, 'mar 03/11', ['$ 10.321', '$ 0', '$ 10.321']);
  await comprobarFila(page, 'lun 02/11', ['$ 10.207', '$ 7.000', '$ 3.207']);
  await comprobarFila(page, 'dom 01/11', ['$ 10.000', '$ 4.000', '$ 6.000']);
  await expect(historial.getByTestId('conteo-bad')).toHaveText('0 excedidos');

  await irA(page, 'Movimientos');
  await page.locator('app-movimientos-page').getByText('Farmacia').click();
  const hoja = page.locator('ion-modal');
  await hoja.getByLabel('Monto').fill('');
  await hoja.getByLabel('Monto').pressSequentially('12000');
  await hoja.getByText('Guardar cambios').click();
  await expect(hoja).toHaveCount(0);

  await irA(page, 'Historial');
  await comprobarFila(page, 'dom 01/11', ['$ 10.000', '$ 12.000', '-$ 2.000']);
  await comprobarFila(page, 'lun 02/11', ['$ 9.931', '$ 7.000', '$ 2.931']);
  await comprobarFila(page, 'mar 03/11', ['$ 10.036', '$ 0', '$ 10.036']);
  await comprobarFila(page, 'mié 04/11', ['$ 10.407', '$ 3.000', '$ 7.407']);
  await expect(historial.getByTestId('conteo-ok')).toHaveText('3 en ritmo');
  await expect(historial.getByTestId('conteo-bad')).toHaveText('1 excedido');
});

test('H5.3, RN-24: con la pantalla angosta, los montos de 8 cifras entran sin cortarse ni pisarse', async ({
  page,
}) => {
  await iniciarPeriodo(page, '2026-11-01');
  await page.getByText('+ Ingreso').click();
  await cargarIngreso(page, '100000', 'Sueldo');
  await irA(page, 'Fijos');
  await agregarFijo(page, { concepto: 'Alquiler', estimado: '12445678' });
  await irA(page, 'Hoy');
  await page.getByRole('button', { name: '+ Gasto' }).click();
  await (await montoEnfocado(page)).pressSequentially('12345678');
  await page.locator('ion-modal').getByText('Guardar gasto').click();
  await expect(page.locator('ion-modal')).toHaveCount(0);

  await irA(page, 'Historial');
  // Hoy tiene el mismo enlace y sigue visible durante la transición.
  await expect(page.locator('app-hoy-page')).toBeHidden();
  // Con el fin estimado en hoy, el presupuesto es todo el disponible: el peor caso de la tabla.
  await cambiarFin(page, '2026-11-01');
  await comprobarFila(page, 'dom 01/11', ['-$ 12.345.678', '$ 12.345.678', '-$ 24.691.356']);

  const medidas = await filaHistorial(page, 'dom 01/11').evaluate((fila) => {
    /** Lugar que ocupa el texto pintado, aunque se salga de su celda. */
    const textoDe = (elemento: Element) => {
      const rango = document.createRange();
      rango.selectNodeContents(elemento);
      const { left, right, height } = rango.getBoundingClientRect();
      return { left, right, height };
    };
    const dia = fila.querySelector('th, td');
    const montos = ['dia-presupuesto', 'dia-gasto', 'dia-saldo'].map((id) =>
      fila.querySelector(`[data-testid="${id}"]`),
    );
    const tabla = fila.closest('table');
    if (dia === null || tabla === null) throw new Error('El historial no es una tabla.');
    const contenido = fila.closest('ion-content')?.shadowRoot?.querySelector('.inner-scroll');
    return {
      textos: [dia, ...montos].map((e) => {
        if (e === null) throw new Error('Falta un monto en la fila.');
        const linea = parseFloat(getComputedStyle(e).fontSize) * 2;
        return { ...textoDe(e), linea };
      }),
      tabla: {
        left: tabla.getBoundingClientRect().left,
        right: tabla.getBoundingClientRect().right,
      },
      desplazamiento: contenido ? contenido.scrollWidth - contenido.clientWidth : null,
      ancho: window.innerWidth,
    };
  });

  let anterior = medidas.tabla.left;
  for (const { left, right, height, linea } of medidas.textos) {
    expect.soft(left, 'no pisa la columna anterior').toBeGreaterThanOrEqual(anterior);
    expect.soft(height, 'queda en una sola línea').toBeLessThan(linea);
    anterior = right;
  }
  expect.soft(anterior, 'no se sale de la tabla').toBeLessThanOrEqual(medidas.tabla.right);
  expect.soft(medidas.tabla.left).toBeGreaterThanOrEqual(0);
  expect.soft(medidas.tabla.right, 'la tabla entra').toBeLessThanOrEqual(medidas.ancho);
  expect.soft(medidas.desplazamiento, 'sin desplazamiento horizontal').toBe(0);
});
