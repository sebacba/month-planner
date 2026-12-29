import { ReglaNegocioError } from '../shared/regla-negocio.error';

/**
 * Lista cerrada de categorías (F06, RN-32), en el orden en que se muestran.
 * Solo el producto la puede cambiar, en una versión nueva.
 */
export const CATEGORIAS = Object.freeze([
  'Alimentos',
  'Transporte',
  'Salidas',
  'Hogar',
  'Salud',
  'Educación',
  'Ocio',
  'Otros',
] as const);

export type Categoria = (typeof CATEGORIAS)[number];

/** RN-16: categoría con la que arranca un gasto variable mientras no haya otra. */
export const CATEGORIA_POR_DEFECTO: Categoria = 'Otros';

/** P09 (D-N2): categoría con la que arranca un gasto fijo nuevo mientras no haya otra. */
export const CATEGORIA_POR_DEFECTO_FIJO: Categoria = 'Hogar';

const esCategoria = (valor: string): valor is Categoria =>
  (CATEGORIAS as readonly string[]).includes(valor);

/** RN-32, RN-33: convierte un texto en una categoría de la lista cerrada, o la rechaza. */
export const aCategoria = (valor: string): Categoria => {
  if (valor === '') throw new ReglaNegocioError('RN-33', 'Elegí una categoría.');
  if (!esCategoria(valor)) {
    throw new ReglaNegocioError('RN-32', `La categoría «${valor}» no existe.`);
  }
  return valor;
};
