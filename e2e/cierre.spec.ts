import { expect, Page, test } from '@playwright/test';
import {
  abrirCerrado,
  abrirCierre,
  agregarFijo,
  cambiarFin,
  cargarGasto,
  cargarIngreso,
  cargarReal,
  cerrarPeriodo,
  comprobarAnchoDeFila,
  comprobarEnUnaLinea,
  comprobarMontosDelDia,
  comprobarQueNoSeSale,
  confirmarCierre,
  controlesCierre,
  filaFijo,
  iniciarPeriodo,
  mostrarPestana,
  montoExacto,
  paginaFijos,
  paginaPostCierre,
  salirDePostCierre,
  soloSeVe,
} from './ayudas';

const paginaHoy = (page: Page) => page.locator('app-hoy-page');

/** Período del 01/11 al 30/11 con un sueldo cargado el 01/11. */
const conSueldo = async (page: Page, sueldo: string) => {
  await iniciarPeriodo(page, '2026-11-01');
  await page.getByText('+ Ingreso').click();
  await cargarIngreso(page, sueldo, 'Sueldo');
};

test('E2E-05: cierre con arrastre → período nuevo con los fijos de la plantilla y el arrastre (RN-07, RN-25 a RN-28, H4.1)', async ({
  page,
}) => {
  await conSueldo(page, '300000');
  await cargarGasto(page, { monto: '4000' });
  await mostrarPestana(page, 'Fijos');
  await agregarFijo(page, { concepto: 'Alquiler', estimado: '140000' });

  await page.goto('/hoy?hoy=2026-11-30');
  const hoja = await abrirCierre(page);
  await expect(hoja.getByTestId('rango-cierre')).toHaveText(
    'El período va del 01/11 a hoy, 30/11.',
  );
  // 0 + 300.000 − 140.000 (estimado) − 4.000.
  await expect(hoja.getByTestId('cierre-arrastre')).toHaveText(montoExacto('$ 0'));
  await expect(hoja.getByTestId('cierre-ingresos')).toHaveText(montoExacto('$ 300.000'));
  await expect(hoja.getByTestId('cierre-fijos')).toHaveText(montoExacto('$ 140.000'));
  await expect(hoja.getByTestId('cierre-variables')).toHaveText(montoExacto('$ 4.000'));
  await expect(hoja.getByTestId('cierre-resultado')).toHaveText(montoExacto('$ 156.000'));
  await expect(hoja.getByTestId('cierre-efecto')).toHaveText(
    '$ 156.000 se suman al disponible del próximo período.',
  );

  // Las dos casillas son obligatorias: el error de cada una aparece de a uno.
  const { alEstimado, confirmacion, arrastrar, cerrar } = controlesCierre(page);
  const error = hoja.getByRole('alert');
  await expect(arrastrar).toBeChecked();
  await cerrar.click();
  await expect(error).toHaveText(
    'Cargá el monto real de ese fijo o confirmá que se cierre con el estimado.',
  );
  await alEstimado.check();
  await expect(error).toHaveCount(0);
  await cerrar.click();
  await expect(error).toHaveText('Marcá la confirmación para cerrar el período.');
  await confirmacion.check();
  await expect(error).toHaveCount(0);
  await cerrar.click();

  await expect(page).toHaveURL(/\/cierre$/);
  await expect(page.locator('ion-modal')).toHaveCount(0);
  const postCierre = paginaPostCierre(page);
  await expect(
    postCierre.getByRole('heading', { name: 'Cerraste el período del 01/11 al 30/11' }),
  ).toBeVisible();
  await expect(postCierre.getByTestId('post-cierre-resultado')).toHaveText(
    montoExacto('$ 156.000'),
  );
  await expect(postCierre.getByTestId('nuevo-periodo')).toContainText(
    'Empieza hoy, 30/11, con los fijos de tu plantilla y $ 156.000 de arrastre.',
  );
  await expect(page.locator('ion-tab-bar')).toHaveCount(0);

  await salirDePostCierre(page, 'nuevo-periodo');
  await expect(page.getByText('Período del 30/11 al 29/12 iniciado.')).toBeVisible();
  const hoy = paginaHoy(page);
  await expect(hoy.getByRole('heading', { name: 'Período del 30/11 al 29/12' })).toBeVisible();
  // 156.000 de arrastre − 140.000 del alquiler. Sin ingresos no hay tarjeta principal (N2).
  await expect(hoy.getByTestId('disponible-periodo')).toHaveText(montoExacto('$ 16.000'));
  await expect(hoy.getByText('Hoy podés gastar')).toHaveCount(0);

  await mostrarPestana(page, 'Fijos');
  await expect(paginaFijos(page).getByTestId('fijo-item')).toHaveCount(1);
  await expect(filaFijo(page, 'Alquiler').getByTestId('fijo-estimado')).toHaveText(
    montoExacto('$ 140.000'),
  );
  await expect(filaFijo(page, 'Alquiler').getByTestId('fijo-real')).toHaveText('—');

  const movimientos = await mostrarPestana(page, 'Movimientos');
  await movimientos.getByRole('button', { name: 'Ingresos', exact: true }).click();
  await expect(movimientos.getByTestId('arrastre-ingresos')).toHaveText(
    'Además, este período arrancó con $ 156.000 de arrastre del período anterior.',
  );
  await expect(movimientos.getByTestId('total-ingresos')).toHaveText(montoExacto('$ 0'));

  await mostrarPestana(page, 'Hoy');
  await hoy.getByText('+ Ingreso').click();
  await cargarIngreso(page, '300000', 'Sueldo');
  // (156.000 + 300.000 − 140.000) ÷ 30 días.
  await expect(hoy.getByTestId('presupuesto-hoy')).toHaveText(montoExacto('$ 10.533'));
  await hoy.getByText('Ver cómo se calcula ›').click();
  await expect(
    page
      .locator('ion-modal')
      .locator('tr', { hasText: 'Arrastre del período anterior' })
      .locator('td')
      .last(),
  ).toHaveText(montoExacto('$ 156.000'));
});

test('H4.1, RN-07, RN-25: al descartar, el período nuevo trae solo los fijos de la plantilla, con su estimado', async ({
  page,
}) => {
  await conSueldo(page, '300000');
  await mostrarPestana(page, 'Fijos');
  await agregarFijo(page, { concepto: 'Alquiler', estimado: '140000' });
  await agregarFijo(page, { concepto: 'Regalo', estimado: '10000', plantilla: false });
  await cargarReal(page, 'Alquiler', '150000');
  await mostrarPestana(page, 'Hoy');

  const postCierre = await cerrarPeriodo(page, { decision: 'descartar', alEstimado: true });
  // 300.000 − 150.000 (real) − 10.000 (estimado).
  await expect(postCierre.getByTestId('post-cierre-resultado')).toHaveText(
    montoExacto('$ 140.000'),
  );
  await expect(postCierre.getByTestId('post-cierre-decision')).toContainText(
    'Elegiste descartarlo.',
  );
  await salirDePostCierre(page, 'nuevo-periodo');

  await expect(paginaHoy(page).getByTestId('disponible-periodo')).toHaveText(
    montoExacto('-$ 140.000'),
  );
  await mostrarPestana(page, 'Fijos');
  await expect(paginaFijos(page).getByTestId('fijo-item')).toHaveCount(1);
  await expect(filaFijo(page, 'Alquiler').getByTestId('fijo-estimado')).toHaveText(
    montoExacto('$ 140.000'),
  );
  await expect(filaFijo(page, 'Alquiler').getByTestId('fijo-real')).toHaveText('—');
  const movimientos = await mostrarPestana(page, 'Movimientos');
  await movimientos.getByRole('button', { name: 'Ingresos', exact: true }).click();
  await expect(movimientos.getByText('Todavía no cargaste ingresos.')).toBeVisible();
  await expect(movimientos.getByTestId('arrastre-ingresos')).toHaveCount(0);
});

test('E2E-11: después de cerrar, la app queda en P14 aunque se toque Atrás, se recargue o se escriba otra dirección (RN-44)', async ({
  page,
}) => {
  await conSueldo(page, '300000');
  // Varias pestañas visitadas: hay historial del navegador y páginas en la caché de Ionic.
  for (const pestana of ['Movimientos', 'Fijos', 'Historial', 'Hoy'] as const) {
    await mostrarPestana(page, pestana);
  }
  await cerrarPeriodo(page);

  const sigueBloqueada = async () => {
    await expect(page).toHaveURL(/\/cierre$/);
    await expect(paginaPostCierre(page).getByTestId('nuevo-periodo')).toBeVisible();
    await expect(paginaPostCierre(page).getByTestId('reiniciar-periodo')).toBeVisible();
    await expect(page.locator('ion-tab-bar')).toHaveCount(0);
  };
  await sigueBloqueada();
  for (let vez = 1; vez <= 3; vez++) {
    await page.goBack();
    await sigueBloqueada();
  }
  await page.reload();
  await sigueBloqueada();
  for (const direccion of ['/hoy', '/historial', '/movimientos', '/fijos', '/inicio', '/']) {
    await page.goto(direccion);
    await sigueBloqueada();
  }

  // Al revés también: con el período nuevo abierto, Atrás no vuelve a P14.
  await salirDePostCierre(page, 'nuevo-periodo');
  await page.goBack();
  await expect(page).toHaveURL(/\/hoy$/);
  await soloSeVe(page, 'Hoy');
  await expect(paginaPostCierre(page)).toHaveCount(0);
});

test('E2E-12: un resultado negativo arrastrado resta en el período nuevo (RN-25, RN-28, RN-41)', async ({
  page,
}) => {
  await conSueldo(page, '100000');
  await cargarGasto(page, { monto: '130000' });
  await page.goto('/hoy?hoy=2026-11-30');

  const hoja = await abrirCierre(page);
  const resultado = hoja.getByTestId('cierre-resultado');
  await expect(resultado).toHaveText(montoExacto('-$ 30.000'));
  await expect(resultado).toHaveClass(/\bbad\b/);
  await expect(hoja.getByTestId('cierre-efecto')).toHaveText(
    '$ 30.000 se restan al disponible del próximo período.',
  );
  const postCierre = await confirmarCierre(page);
  await expect(postCierre.getByTestId('post-cierre-resultado')).toHaveText(
    montoExacto('-$ 30.000'),
  );
  await expect(postCierre.getByTestId('nuevo-periodo')).toContainText(
    'con los fijos de tu plantilla y -$ 30.000 de arrastre.',
  );

  await salirDePostCierre(page, 'nuevo-periodo');
  const hoy = paginaHoy(page);
  await expect(hoy.getByTestId('disponible-periodo')).toHaveText(montoExacto('-$ 30.000'));
  // N3: sin ingresos va solo su aviso, sin la alerta de disponible negativo.
  await expect(hoy.getByText('Cargá tus ingresos del mes.')).toBeVisible();
  await expect(hoy.getByRole('alert')).toHaveCount(0);

  await hoy.getByText('+ Ingreso').click();
  await cargarIngreso(page, '20000', 'Venta');
  // 20.000 − 30.000: con el primer ingreso, la alerta ocupa el lugar del aviso.
  await expect(hoy.getByTestId('disponible-periodo')).toHaveText(montoExacto('-$ 10.000'));
  await expect(hoy.getByText('Cargá tus ingresos del mes.')).toHaveCount(0);
  await expect(hoy.getByRole('alert')).toContainText('Disponible negativo.');
});

test('RN-27, N5: «Resolver en Fijos» lleva a Fijos desde Hoy y desde Historial, y P13 vuelve a empezar de cero', async ({
  page,
}) => {
  await conSueldo(page, '300000');
  await mostrarPestana(page, 'Fijos');
  await agregarFijo(page, { concepto: 'Alquiler', estimado: '140000' });
  await agregarFijo(page, { concepto: 'Luz', estimado: '20000' });
  const hoja = page.locator('ion-modal');
  const { alEstimado, confirmacion, arrastrar, descartar } = controlesCierre(page);

  for (const pestana of ['Hoy', 'Historial'] as const) {
    await mostrarPestana(page, pestana);
    await abrirCierre(page);
    await expect(hoja.getByTestId('cierre-sin-real')).toHaveText(
      '2 fijos no tienen monto real (Alquiler, Luz). Podés cargarlo o cerrar con el estimado.',
    );
    // En la segunda vuelta, nada de lo elegido en la primera quedó marcado.
    await expect(alEstimado).not.toBeChecked();
    await expect(confirmacion).not.toBeChecked();
    await expect(arrastrar).toBeChecked();
    await expect(descartar).not.toBeChecked();

    await alEstimado.check();
    await descartar.check();
    await confirmacion.check();
    await hoja.getByText('Resolver en Fijos').click();
    await expect(hoja).toHaveCount(0);
    await expect(page).toHaveURL(/\/fijos$/);
    await soloSeVe(page, 'Fijos');
  }

  await cargarReal(page, 'Alquiler', '150000');
  await cargarReal(page, 'Luz', '18000');
  await mostrarPestana(page, 'Historial');
  await abrirCierre(page);
  // 300.000 − 150.000 − 18.000. Con todos los montos reales, no hay nada para confirmar.
  await expect(hoja.getByTestId('cierre-resultado')).toHaveText(montoExacto('$ 132.000'));
  await expect(hoja.getByTestId('cierre-sin-real')).toHaveCount(0);
  await expect(alEstimado).toHaveCount(0);
  await expect(confirmacion).not.toBeChecked();
});

test('N7, RN-31: al cerrar, el mensaje con «Deshacer» desaparece y lo eliminado no vuelve, tampoco al reiniciar', async ({
  page,
}) => {
  // El mensaje dura 6 s. Acá dura un minuto, para que solo pueda irse porque se cerró el período.
  await page.addInitScript(() => {
    const original = window.setTimeout.bind(window);
    window.setTimeout = ((fn: () => void, ms?: number) =>
      original(fn, ms === 6000 ? 60_000 : ms)) as typeof window.setTimeout;
  });
  await conSueldo(page, '300000');
  await cargarGasto(page, { monto: '5000', concepto: 'Café' });
  const movimientos = await mostrarPestana(page, 'Movimientos');
  await movimientos.getByText('Café').click();
  await page.locator('ion-modal').getByText('Eliminar').click();
  await page.locator('ion-alert').getByRole('button', { name: 'Eliminar' }).click();
  await expect(page.locator('ion-modal')).toHaveCount(0);
  const mensaje = page.locator('ion-toast').filter({ hasText: 'Gasto eliminado' });
  await expect(mensaje).toBeVisible();

  // Con el teclado: mientras dura, el mensaje puede tapar lo que está al pie de Hoy y de P13.
  const hoy = await mostrarPestana(page, 'Hoy');
  await hoy.getByTestId('cerrar-periodo').locator('button').press('Enter');
  const { confirmacion, cerrar } = controlesCierre(page);
  await confirmacion.press('Space');
  await expect(confirmacion).toBeChecked();
  await expect(mensaje).toBeVisible();
  await cerrar.locator('button').press('Enter');
  await expect(page).toHaveURL(/\/cierre$/);
  const postCierre = paginaPostCierre(page);
  await expect(mensaje).toHaveCount(0);
  await expect(postCierre.getByTestId('post-cierre-resultado')).toHaveText(
    montoExacto('$ 300.000'),
  );

  await salirDePostCierre(page, 'reiniciar-periodo');
  await expect(mensaje).toHaveCount(0);
  await mostrarPestana(page, 'Movimientos');
  await expect(movimientos.getByText('Todavía no hay gastos en este período.')).toBeVisible();
  await expect(movimientos.getByText('Café')).toHaveCount(0);
});

test('RN-24: con la pantalla angosta, los montos de 8 cifras y negativos entran en P13, P14, P10 y P11', async ({
  page,
}) => {
  await conSueldo(page, '100000');
  await mostrarPestana(page, 'Fijos');
  await agregarFijo(page, { concepto: 'Alquiler', estimado: '12445678' });
  await mostrarPestana(page, 'Hoy');
  await cargarGasto(page, { monto: '12345678' });
  // Con el fin estimado en hoy, el presupuesto es todo el disponible: el peor caso de la tabla.
  await cambiarFin(page, '2026-11-01');

  const hoja = await abrirCierre(page);
  const montosDeP13 = [
    'cierre-arrastre',
    'cierre-ingresos',
    'cierre-fijos-estimado',
    'cierre-fijos',
    'cierre-variables',
    'cierre-resultado',
  ].map((id) => hoja.getByTestId(id));
  // 100.000 − 12.445.678 − 12.345.678.
  await expect(hoja.getByTestId('cierre-resultado')).toHaveText(montoExacto('-$ 24.691.356'));
  await comprobarEnUnaLinea([
    ...montosDeP13,
    hoja.getByTestId('cierre-categoria').getByText('$ 12.345.678'),
  ]);

  const postCierre = await confirmarCierre(page, { alEstimado: true });
  const grande = postCierre.getByTestId('post-cierre-resultado');
  await expect(grande).toHaveText(montoExacto('-$ 24.691.356'));
  await comprobarEnUnaLinea([grande]);
  await salirDePostCierre(page, 'nuevo-periodo');

  const historial = await mostrarPestana(page, 'Historial');
  const cerrado = historial.getByTestId('periodo-cerrado');
  await comprobarEnUnaLinea([cerrado.getByText('-$ 24.691.356')]);
  await abrirCerrado(page);
  await comprobarEnUnaLinea([hoja.getByTestId('cerrado-resultado')]);
  const fila = hoja.getByTestId('historial-dia');
  await expect(fila).toHaveCount(1);
  await comprobarMontosDelDia(fila, ['-$ 12.345.678', '$ 12.345.678', '-$ 24.691.356']);
  await comprobarAnchoDeFila(fila);
  await hoja.getByText('Cerrar', { exact: true }).click();
  await expect(hoja).toHaveCount(0);

  // P13 del período nuevo: ahora el negativo de 8 cifras es el arrastre.
  await abrirCierre(page);
  await expect(hoja.getByTestId('cierre-arrastre')).toHaveText(montoExacto('-$ 24.691.356'));
  // −24.691.356 − 12.445.678.
  await expect(hoja.getByTestId('cierre-resultado')).toHaveText(montoExacto('-$ 37.137.034'));
  await comprobarEnUnaLinea(montosDeP13);
});

test('P13: un nombre de fijo largo y sin espacios se parte dentro del aviso, sin salirse', async ({
  page,
}) => {
  // 40 caracteres: el máximo de RN-39.
  const largo = 'ExpensasExtraordinariasDelConsorcioDeLaC';
  await iniciarPeriodo(page, '2026-11-01');
  await mostrarPestana(page, 'Fijos');
  await agregarFijo(page, { concepto: largo, estimado: '10000' });
  await mostrarPestana(page, 'Hoy');
  const hoja = await abrirCierre(page);
  const aviso = hoja.getByTestId('cierre-sin-real');
  await expect(aviso).toContainText(`1 fijo no tiene monto real (${largo}).`);
  await comprobarQueNoSeSale(aviso.locator('span'));
});
