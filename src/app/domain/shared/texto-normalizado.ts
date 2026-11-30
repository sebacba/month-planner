/** Marcas diacríticas combinables (tildes y diéresis) que deja `normalize('NFD')`. */
const MARCAS_DIACRITICAS = /[̀-ͯ]/g;

/** RN-37, RN-39: el texto sin los espacios de los extremos y con los repetidos reducidos a uno. */
export const limpiarTexto = (texto: string): string => texto.trim().replace(/\s+/g, ' ');

/**
 * RN-34: forma de un texto para compararlo con otro. Lo limpia, lo pasa a minúsculas y le quita
 * las tildes (á é í ó ú ü). La ñ se conserva (decisión 1): se separa antes de quitar las marcas.
 */
export const normalizarTexto = (texto: string): string =>
  limpiarTexto(texto)
    .toLowerCase()
    .normalize('NFC')
    .split('ñ')
    .map((parte) => parte.normalize('NFD').replace(MARCAS_DIACRITICAS, ''))
    .join('ñ');
