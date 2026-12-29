import { expect, Locator, Page, test } from '@playwright/test';
import {
  agregarFijo,
  cerrarHojaSinGuardar,
  filaFijo,
  iniciarPeriodo,
  irA,
  monto,
  paginaFijos,
} from './ayudas';

/** WCAG AA para texto normal. */
const CONTRASTE_TEXTO = 4.5;
/** WCAG AA para los bordes y las formas que delimitan un componente. */
const CONTRASTE_FORMA = 3;

interface Colores {
  /** Contraste entre el texto y su fondo. */
  texto: number;
  /** Contraste del fondo o del borde (el que más se note) con el fondo de la app. */
  forma: number;
  /** El texto es más claro que su fondo. */
  fondoOscuro: boolean;
}

/**
 * Mide los colores ya pintados. Superpone en un canvas los fondos de los ancestros (también a través
 * del shadow DOM de Ionic), así cuentan las transparencias y los colores de `color-mix`.
 */
const medirColores = (elemento: Locator): Promise<Colores> =>
  elemento.evaluate((nodo) => {
    const lienzo = document.createElement('canvas');
    lienzo.width = lienzo.height = 1;
    const pincel = lienzo.getContext('2d', { willReadFrequently: true });
    if (!pincel) throw new Error('No se pudo crear el canvas para medir colores');

    const luminancia = (capas: string[]): number => {
      for (const capa of ['#fff', ...capas]) {
        pincel.fillStyle = capa;
        pincel.fillRect(0, 0, 1, 1);
      }
      const [r, g, b] = [...pincel.getImageData(0, 0, 1, 1).data].slice(0, 3).map((canal) => {
        const c = canal / 255;
        return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
      });
      return 0.2126 * r + 0.7152 * g + 0.0722 * b;
    };
    const contraste = (a: number, b: number) => (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);

    const fondos: string[] = [];
    for (let e: Element | null = nodo; e;) {
      fondos.unshift(getComputedStyle(e).backgroundColor);
      const raiz = e.getRootNode();
      e = e.parentElement ?? (raiz instanceof ShadowRoot ? raiz.host : null);
    }
    const estilo = getComputedStyle(nodo);
    const fondo = luminancia(fondos);
    const texto = luminancia([...fondos, estilo.color]);
    const app = luminancia([getComputedStyle(document.body).backgroundColor]);
    const borde =
      parseFloat(estilo.borderTopWidth) > 0
        ? luminancia([...fondos, estilo.borderTopColor])
        : fondo;
    return {
      texto: contraste(texto, fondo),
      forma: Math.max(contraste(fondo, app), contraste(borde, app)),
      fondoOscuro: texto > fondo,
    };
  });

/** La banda visible del mensaje temporal, cuando terminó de aparecer (entra con una transparencia). */
const mensajeVisible = async (page: Page, texto: string | RegExp): Promise<Locator> => {
  const banda = page.locator('ion-toast .toast-wrapper').filter({ hasText: texto });
  await expect(banda).toHaveCSS('opacity', '1');
  return banda;
};

const comprobarBanda = async (banda: Locator) => {
  const colores = await medirColores(banda);
  expect.soft(colores.fondoOscuro, 'la banda es oscura').toBe(true);
  expect
    .soft(colores.forma, 'la banda se distingue del fondo de la app')
    .toBeGreaterThanOrEqual(CONTRASTE_FORMA);
  const texto = await medirColores(banda.locator('.toast-message'));
  expect
    .soft(texto.texto, 'contraste del texto del mensaje')
    .toBeGreaterThanOrEqual(CONTRASTE_TEXTO);
};

for (const modo of ['light', 'dark'] as const) {
  test.describe(`contraste en modo ${modo === 'light' ? 'claro' : 'oscuro'}`, () => {
    test.use({ colorScheme: modo });

    test.beforeEach(async ({ page }) => {
      await iniciarPeriodo(page, '2026-11-01');
    });

    test('§2.4: el mensaje temporal es una banda oscura y se lee', async ({ page }) => {
      await irA(page, 'Fijos');
      await agregarFijo(page, { concepto: 'Alquiler', estimado: '140000' });
      await comprobarBanda(await mensajeVisible(page, 'Alquiler agregado a los fijos'));
    });

    test('§2.4, RN-31: «Deshacer» se lee en el mensaje temporal', async ({ page }) => {
      await irA(page, 'Fijos');
      await agregarFijo(page, { concepto: 'Alquiler', estimado: '140000' });
      await filaFijo(page, 'Alquiler').click();
      await page.locator('ion-modal').getByText('Omitir este mes').click();

      const banda = await mensajeVisible(page, monto('Alquiler omitido. Se liberan $ 140.000.'));
      await comprobarBanda(banda);
      const deshacer = await medirColores(banda.getByRole('button', { name: 'Deshacer' }));
      expect
        .soft(deshacer.texto, 'contraste de «Deshacer»')
        .toBeGreaterThanOrEqual(CONTRASTE_TEXTO);
    });

    test('§2.4: la categoría elegida se lee en P05 y en P09', async ({ page }) => {
      const elegida = page.locator('ion-modal').locator('.chip[aria-pressed="true"]');

      await page.getByRole('button', { name: '+ Gasto' }).click();
      await expect(elegida).toBeVisible();
      expect
        .soft((await medirColores(elegida)).texto, 'contraste del chip elegido en P05')
        .toBeGreaterThanOrEqual(CONTRASTE_TEXTO);
      await cerrarHojaSinGuardar(page);

      await irA(page, 'Fijos');
      await paginaFijos(page).getByText('Agregar gasto fijo').click();
      await expect(elegida).toHaveText('Hogar');
      expect
        .soft((await medirColores(elegida)).texto, 'contraste del chip elegido en P09')
        .toBeGreaterThanOrEqual(CONTRASTE_TEXTO);
    });
  });
}
