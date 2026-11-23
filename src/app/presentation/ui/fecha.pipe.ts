import { Pipe, PipeTransform } from '@angular/core';
import { FechaLocal } from '../../domain/shared/fecha-local';

/** `corta`: 12/11 · `con-dia`: jue 12/11 · `con-dia-largo`: jueves 12/11 (diseño funcional §2.5). */
export type FormatoFecha = 'corta' | 'con-dia' | 'con-dia-largo';

const DIAS = ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado'] as const;

@Pipe({ name: 'fecha' })
export class FechaPipe implements PipeTransform {
  transform(fecha: FechaLocal, formato: FormatoFecha = 'corta'): string {
    const dia = DIAS[fecha.diaDeLaSemana()] ?? '';
    switch (formato) {
      case 'corta':
        return fecha.ddmm();
      case 'con-dia':
        return `${dia.slice(0, 3)} ${fecha.ddmm()}`;
      case 'con-dia-largo':
        return `${dia} ${fecha.ddmm()}`;
    }
  }
}
