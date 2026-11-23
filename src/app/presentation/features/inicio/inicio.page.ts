import {
  ChangeDetectionStrategy,
  Component,
  computed,
  inject,
  OnInit,
  signal,
} from '@angular/core';
import { Router } from '@angular/router';
import { IonButton, IonContent } from '@ionic/angular';
import { ReglaNegocioError } from '../../../domain/shared/regla-negocio.error';
import { PeriodoStore } from '../../state/periodo.store';
import { FechaPipe } from '../../ui/fecha.pipe';
import { MensajesService } from '../../ui/mensajes.service';

/** P01 — Primer uso: la única acción posible es «Iniciar período» (RN-43). Sin pestañas. */
@Component({
  selector: 'app-inicio-page',
  imports: [IonContent, IonButton, FechaPipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <ion-content>
      <div class="pagina">
        <h1 class="display marca">Month Planner</h1>
        @if (propuesta(); as p) {
          <section class="tarjeta inicio">
            <p class="texto-secundario">Hola</p>
            <h2 class="display titulo">Empezá tu primer período</h2>
            <p class="texto-secundario explicacion">
              Empieza hoy, {{ p.inicioPropuesto | fecha: 'con-dia-largo' }}. El presupuesto diario
              se reparte hasta el {{ p.finEstimadoPropuesto | fecha }}, una fecha que podés cambiar
              cuando quieras. El período termina cuando vos lo cerrás.
            </p>
            <ion-button expand="block" [disabled]="iniciando()" (click)="iniciar()">
              Iniciar período
            </ion-button>
          </section>
        }
      </div>
    </ion-content>
  `,
  styles: `
    .marca {
      font-size: 1.75rem;
      margin: 8px 0 24px;
    }
    .inicio .titulo {
      font-size: 2rem;
      line-height: 1.15;
      margin: 4px 0 12px;
    }
    .explicacion {
      line-height: 1.5;
      margin-bottom: 16px;
    }
  `,
})
export class InicioPage implements OnInit {
  private readonly store = inject(PeriodoStore);
  private readonly mensajes = inject(MensajesService);
  private readonly router = inject(Router);

  protected readonly iniciando = signal(false);
  protected readonly propuesta = computed(() => {
    const estado = this.store.estado();
    return estado?.tipo === 'sin-periodos' ? estado : null;
  });

  ngOnInit(): void {
    void this.store.cargarEstado();
  }

  protected async iniciar(): Promise<void> {
    this.iniciando.set(true);
    try {
      const nombre = await this.store.iniciarPeriodo();
      void this.mensajes.mostrar(`${nombre} iniciado.`);
      await this.router.navigateByUrl('/hoy', { replaceUrl: true });
    } catch (error) {
      if (!(error instanceof ReglaNegocioError)) throw error;
      void this.mensajes.mostrar(error.message);
    } finally {
      this.iniciando.set(false);
    }
  }
}
