import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { ConteoSemaforos } from '../../domain/calculo/formulas';
import { SemaforoPillComponent } from './semaforo-pill.component';

/** Cuántos días hubo en cada estado del semáforo (RN-21), para P10 y P11. */
@Component({
  selector: 'app-conteo-semaforo',
  imports: [SemaforoPillComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="conteo">
      <app-semaforo-pill data-testid="conteo-ok" estado="ok" [texto]="conteo().ok + ' en ritmo'" />
      <app-semaforo-pill
        data-testid="conteo-warn"
        estado="warn"
        [texto]="conteo().warn + ' al límite'"
      />
      <app-semaforo-pill
        data-testid="conteo-bad"
        estado="bad"
        [texto]="conteo().bad + (conteo().bad === 1 ? ' excedido' : ' excedidos')"
      />
    </div>
  `,
  styles: `
    .conteo {
      display: flex;
      flex-wrap: wrap;
      gap: 8px;
      margin-top: 12px;
    }
  `,
})
export class ConteoSemaforoComponent {
  readonly conteo = input.required<ConteoSemaforos>();
}
