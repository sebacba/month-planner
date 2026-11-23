import { inject, Injectable, signal } from '@angular/core';
import { IniciarPeriodo } from '../../application/commands/iniciar-periodo';
import { RegistrarIngreso } from '../../application/commands/registrar-ingreso';
import { NuevoIngresoDto } from '../../application/dto/nuevo-ingreso.dto';
import { PanelHoyDto } from '../../application/dto/panel-hoy.dto';
import { EstadoApp, EstadoAppQuery } from '../../application/queries/estado-app.query';
import { PanelHoyQuery } from '../../application/queries/panel-hoy.query';
import { Ingreso } from '../../domain/periodo/ingreso';
import { ID_GENERATOR, PERIODO_REPOSITORY, RELOJ, UNIT_OF_WORK } from './puertos';

/**
 * Fachada de la UI (arquitectura §6.5): invoca los casos de uso y expone el estado con signals.
 * No hace cuentas: las cifras llegan calculadas desde la capa de aplicación.
 */
@Injectable({ providedIn: 'root' })
export class PeriodoStore {
  private readonly periodos = inject(PERIODO_REPOSITORY);
  private readonly reloj = inject(RELOJ);
  private readonly ids = inject(ID_GENERATOR);
  private readonly uow = inject(UNIT_OF_WORK);

  private readonly estadoApp = new EstadoAppQuery(this.periodos, this.reloj);
  private readonly panelHoy = new PanelHoyQuery(this.periodos, this.reloj);
  private readonly iniciarPeriodoUc = new IniciarPeriodo(
    this.periodos,
    this.reloj,
    this.ids,
    this.uow,
  );
  private readonly registrarIngresoUc = new RegistrarIngreso(
    this.periodos,
    this.reloj,
    this.ids,
    this.uow,
  );

  private readonly _estado = signal<EstadoApp | null>(null);
  private readonly _panel = signal<PanelHoyDto | null>(null);

  /** Qué pantalla corresponde mostrar (RN-43). */
  readonly estado = this._estado.asReadonly();
  /** Panel Hoy (P02) del período abierto. */
  readonly panel = this._panel.asReadonly();

  async cargarEstado(): Promise<EstadoApp> {
    const estado = await this.estadoApp.ejecutar();
    this._estado.set(estado);
    return estado;
  }

  async recargarPanel(): Promise<void> {
    this._panel.set(await this.panelHoy.ejecutar());
  }

  /** «Iniciar período». Devuelve el nombre del período creado (RN-45). */
  async iniciarPeriodo(): Promise<string> {
    const periodo = await this.iniciarPeriodoUc.ejecutar();
    await Promise.all([this.cargarEstado(), this.recargarPanel()]);
    return periodo.nombre();
  }

  /**
   * P04: registra un ingreso y recalcula el panel al instante.
   * Los errores de negocio (`ReglaNegocioError`) llegan a la hoja.
   */
  async registrarIngreso(dto: NuevoIngresoDto): Promise<Ingreso> {
    const ingreso = await this.registrarIngresoUc.ejecutar(dto);
    await this.recargarPanel();
    return ingreso;
  }
}
