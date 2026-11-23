import { Pipe, PipeTransform } from '@angular/core';

/** Espacio duro: el signo "$" nunca queda solo al final de una línea. */
const ESPACIO = ' ';

/**
 * Formato de montos para mostrar (RN-24, diseño funcional §2.5): pesos sin decimales y con separador de miles.
 * Redondea al peso más cercano (los medios, alejándose de cero) y nunca muestra "-$ 0".
 * Es solo formato: no hace cuentas de negocio.
 */
@Pipe({ name: 'monto' })
export class MontoPipe implements PipeTransform {
  transform(centavos: number): string {
    const pesos = Math.round(Math.abs(centavos) / 100);
    const signo = centavos < 0 && pesos > 0 ? '-' : '';
    const conMiles = String(pesos).replace(/\B(?=(\d{3})+(?!\d))/g, '.');
    return `${signo}$${ESPACIO}${conMiles}`;
  }
}
