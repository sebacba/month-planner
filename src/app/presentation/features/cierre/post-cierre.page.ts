import {
  ChangeDetectionStrategy,
  Component,
  computed,
  inject,
  OnInit,
  signal,
} from '@angular/core';
import { Router } from '@angular/router';
import { IonContent } from '@ionic/angular';
import { DecisionSaldo } from '../../../domain/calculo/formulas';
import { ReglaNegocioError } from '../../../domain/shared/regla-negocio.error';
import { PeriodoStore } from '../../state/periodo.store';
import { FechaPipe } from '../../ui/fecha.pipe';
import { MensajesService } from '../../ui/mensajes.service';
import { MontoPipe } from '../../ui/monto.pipe';

/** Lo que se eligió en P13 sobre el resultado (RN-28). */
const DECISIONES: Readonly<Record<DecisionSaldo, string>> = {
  arrastrar: 'pasarlo al período siguiente',
  descartar: 'descartarlo',
};

/** P14 — Después del cierre: la app queda bloqueada hasta elegir cómo seguir (RN-44). Sin pestañas. */
@Component({
  selector: 'app-post-cierre-page',
  imports: [IonContent, FechaPipe, MontoPipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <ion-content>
      <div class="pagina">
        <h1 class="display marca">Month Planner</h1>
        @if (cierre(); as c) {
          <section class="tarjeta">
            <h2 class="titulo texto-secundario">
              Cerraste el período del {{ c.inicio | fecha }} al {{ c.fechaCierre | fecha }}
            </h2>
            <p class="display monto resultado" data-testid="post-cierre-resultado" [class]="c.tono">
              {{ c.resultado | monto }}
            </p>
            <p class="detalle texto-secundario" data-testid="post-cierre-decision">
              Resultado del período. Elegiste {{ decisiones[c.decision] }}. Para seguir usando la
              app, elegí una opción.
            </p>
          </section>

          <button
            type="button"
            class="tarjeta opcion primaria"
            data-testid="nuevo-periodo"
            [disabled]="ocupado()"
            (click)="nuevoPeriodo()"
          >
            <strong class="titulo-opcion">Nuevo período</strong>
            @if (c.arrastreSiguiente === 0) {
              <span class="detalle"
                >Empieza hoy, {{ c.hoy | fecha }}, con los fijos de tu plantilla.</span
              >
            } @else {
              <span class="detalle"
                >Empieza hoy, {{ c.hoy | fecha }}, con los fijos de tu plantilla y
                <span class="sin-cortar">{{ c.arrastreSiguiente | monto }}</span> de arrastre.</span
              >
            }
          </button>

          <button
            type="button"
            class="tarjeta opcion"
            data-testid="reiniciar-periodo"
            [disabled]="ocupado()"
            (click)="reiniciarPeriodo()"
          >
            <strong class="titulo-opcion">Reiniciar período</strong>
            <span class="detalle texto-secundario"
              >Lo reabre tal como estaba, por si lo cerraste por error. Se descarta lo que elegiste
              sobre el saldo.</span
            >
          </button>
        }
      </div>
    </ion-content>
  `,
  styles: `
    .marca {
      font-size: 1.75rem;
      margin: 8px 0 24px;
    }
    .titulo {
      font-size: 1rem;
      font-weight: 400;
      margin: 0;
    }
    /* RN-24: un monto de 8 cifras negativo entra en una línea a 360 px. */
    .resultado {
      font-size: clamp(1.75rem, 9vw, 3rem);
      line-height: 1.1;
      margin: 12px 0;
      white-space: nowrap;
      color: var(--color-semaforo);
    }
    .detalle {
      line-height: 1.5;
      margin: 0;
    }
    .opcion {
      display: flex;
      flex-direction: column;
      gap: 6px;
      width: 100%;
      margin-top: 14px;
      box-shadow: none;
      color: var(--mp-ink);
      font: inherit;
      text-align: left;
      cursor: pointer;
    }
    .opcion:disabled {
      opacity: 0.5;
      cursor: default;
    }
    .primaria {
      background: var(--mp-brand);
      border-color: var(--mp-brand);
      color: var(--ion-color-primary-contrast);
    }
    .titulo-opcion {
      font-size: 1.15rem;
    }
    .sin-cortar {
      white-space: nowrap;
    }
  `,
})
export class PostCierrePage implements OnInit {
  private readonly store = inject(PeriodoStore);
  private readonly mensajes = inject(MensajesService);
  private readonly router = inject(Router);

  protected readonly decisiones = DECISIONES;
  protected readonly ocupado = signal(false);
  protected readonly cierre = computed(() => {
    const estado = this.store.estado();
    return estado?.tipo === 'post-cierre' ? estado : null;
  });

  ngOnInit(): void {
    void this.store.cargarEstado();
  }

  protected nuevoPeriodo(): Promise<void> {
    return this.seguir(async () => `${await this.store.iniciarPeriodo()} iniciado.`);
  }

  protected reiniciarPeriodo(): Promise<void> {
    return this.seguir(async () => {
      const nombre = await this.store.reiniciarPeriodo();
      return `Período reabierto: ${nombre.charAt(0).toLowerCase()}${nombre.slice(1)}.`;
    });
  }

  /**
   * Deja un período abierto y va a Hoy. El mensaje va después de navegar, para que se ubique encima
   * de la barra de pestañas.
   */
  private async seguir(accion: () => Promise<string>): Promise<void> {
    this.ocupado.set(true);
    try {
      const mensaje = await accion();
      await this.router.navigateByUrl('/hoy', { replaceUrl: true });
      void this.mensajes.mostrar(mensaje);
    } catch (error) {
      if (!(error instanceof ReglaNegocioError)) throw error;
      void this.mensajes.mostrar(error.message);
    } finally {
      this.ocupado.set(false);
    }
  }
}
