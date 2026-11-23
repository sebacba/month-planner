/**
 * Carga de montos en formato es-AR (diseño funcional §2.5, O2): punto para los miles y coma para los decimales.
 * Acepta `2.800.000`, `2800000` y `12500,50`. Es solo formato de entrada: no hay cuentas de negocio.
 */

const FORMATO_VALIDO = /^(?:\d{1,3}(?:\.\d{3})+|\d*)(?:,\d{0,2})?$/;
const DECIMALES_MAXIMOS = 2;

const agruparMiles = (entero: string): string => entero.replace(/\B(?=(\d{3})+(?!\d))/g, '.');

/** Texto escrito → centavos, o `null` si no es un monto válido. */
export const parsearMonto = (texto: string): number | null => {
  const limpio = texto.trim();
  if (!FORMATO_VALIDO.test(limpio) || !/\d/.test(limpio)) return null;
  const [entero = '', decimales = ''] = limpio.replace(/\./g, '').split(',');
  return Number(entero || '0') * 100 + Number(decimales.padEnd(DECIMALES_MAXIMOS, '0'));
};

/**
 * Normaliza lo que se va escribiendo: deja solo dígitos y una coma, como máximo 2 decimales,
 * sin ceros a la izquierda y con los miles agrupados.
 */
export const formatearMientrasSeEscribe = (texto: string): string => {
  const soloValidos = texto.replace(/[^\d,]/g, '');
  const coma = soloValidos.indexOf(',');
  const entero = (coma === -1 ? soloValidos : soloValidos.slice(0, coma)).replace(/^0+(?=\d)/, '');
  if (coma === -1) return agruparMiles(entero);
  const decimales = soloValidos
    .slice(coma + 1)
    .replace(/,/g, '')
    .slice(0, DECIMALES_MAXIMOS);
  return `${agruparMiles(entero || '0')},${decimales}`;
};

/** Centavos → texto para el campo (`1250050` → `12.500,50`). */
export const textoDesdeCentavos = (centavos: number): string => {
  const entero = Math.trunc(centavos / 100);
  const resto = centavos % 100;
  const decimales = resto === 0 ? '' : `,${String(resto).padStart(2, '0')}`;
  return `${agruparMiles(String(entero))}${decimales}`;
};

const esSignificativo = (caracter: string): boolean => /[\d,]/.test(caracter);

/**
 * Posición del cursor después de reformatear: queda detrás del mismo dígito,
 * contando solo dígitos y coma (los puntos de miles se mueven solos).
 */
export const posicionDelCursor = (anterior: string, cursor: number, nuevo: string): number => {
  const significativos = [...anterior.slice(0, cursor)].filter(esSignificativo).length;
  if (significativos === 0) return 0;
  let vistos = 0;
  for (let i = 0; i < nuevo.length; i++) {
    if (esSignificativo(nuevo.charAt(i))) vistos++;
    if (vistos === significativos) return i + 1;
  }
  return nuevo.length;
};
