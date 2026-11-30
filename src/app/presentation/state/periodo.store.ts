import { inject, Injectable, signal } from '@angular/core';
import { EditarGasto } from '../../application/commands/editar-gasto';
import { EditarIngreso } from '../../application/commands/editar-ingreso';
import { EliminarGasto } from '../../application/commands/eliminar-gasto';
import { EliminarIngreso } from '../../application/commands/eliminar-ingreso';
import { IniciarPeriodo } from '../../application/commands/iniciar-periodo';
import { RegistrarGasto } from '../../application/commands/registrar-gasto';
import { RegistrarIngreso } from '../../application/commands/registrar-ingreso';
import { RestaurarGasto } from '../../application/commands/restaurar-gasto';
import { RestaurarIngreso } from '../../application/commands/restaurar-ingreso';
import { MovimientosDto } from '../../application/dto/movimientos.dto';
import { EdicionGastoDto, NuevoGastoDto } from '../../application/dto/nuevo-gasto.dto';
import { EdicionIngresoDto, NuevoIngresoDto } from '../../application/dto/nuevo-ingreso.dto';
import { SugerenciasDto } from '../../application/dto/sugerencia.dto';
import { PanelHoyDto } from '../../application/dto/panel-hoy.dto';
import { EstadoApp, EstadoAppQuery } from '../../application/queries/estado-app.query';
import { MovimientosQuery } from '../../application/queries/movimientos.query';
import { PanelHoyQuery } from '../../application/queries/panel-hoy.query';
import { SugerirConceptosQuery } from '../../application/queries/sugerir-conceptos.query';
import { TipoConcepto } from '../../domain/catalogo/catalogo-conceptos';
import { GastoVariable } from '../../domain/periodo/gasto-variable';
import { Ingreso } from '../../domain/periodo/ingreso';
import {
  CATALOGO_REPOSITORY,
  ID_GENERATOR,
  PERIODO_REPOSITORY,
  RELOJ,
  UNIT_OF_WORK,
} from './puertos';

/** RN-31: deshace la eliminación que la devolvió. */
export type Deshacer = () => Promise<void>;

/**
 * Fachada de la UI (arquitectura §6.5): invoca los casos de uso y expone el estado con signals.
 * No hace cuentas: las cifras llegan calculadas desde la capa de aplicación.
 * Después de cada cambio recalcula Hoy y Movimientos al instante (RN-17).
 */
@Injectable({ providedIn: 'root' })
export class PeriodoStore {
  private readonly periodos = inject(PERIODO_REPOSITORY);
  private readonly catalogos = inject(CATALOGO_REPOSITORY);
  private readonly reloj = inject(RELOJ);
  private readonly ids = inject(ID_GENERATOR);
  private readonly uow = inject(UNIT_OF_WORK);

  private readonly estadoApp = new EstadoAppQuery(this.periodos, this.reloj);
  private readonly panelHoy = new PanelHoyQuery(this.periodos, this.reloj);
  private readonly movimientosQuery = new MovimientosQuery(this.periodos, this.reloj);
  private readonly sugerirConceptosQuery = new SugerirConceptosQuery(this.periodos, this.catalogos);
  private readonly iniciarPeriodoUc = new IniciarPeriodo(
    this.periodos,
    this.reloj,
    this.ids,
    this.uow,
  );
  private readonly registrarIngresoUc = new RegistrarIngreso(
    this.periodos,
    this.catalogos,
    this.reloj,
    this.ids,
    this.uow,
  );
  private readonly editarIngresoUc = new EditarIngreso(
    this.periodos,
    this.catalogos,
    this.reloj,
    this.uow,
  );
  private readonly eliminarIngresoUc = new EliminarIngreso(this.periodos, this.uow);
  private readonly restaurarIngresoUc = new RestaurarIngreso(this.periodos, this.uow);
  private readonly registrarGastoUc = new RegistrarGasto(
    this.periodos,
    this.catalogos,
    this.reloj,
    this.ids,
    this.uow,
  );
  private readonly editarGastoUc = new EditarGasto(
    this.periodos,
    this.catalogos,
    this.reloj,
    this.uow,
  );
  private readonly eliminarGastoUc = new EliminarGasto(this.periodos, this.uow);
  private readonly restaurarGastoUc = new RestaurarGasto(this.periodos, this.uow);

  private readonly _estado = signal<EstadoApp | null>(null);
  private readonly _panel = signal<PanelHoyDto | null>(null);
  private readonly _movimientos = signal<MovimientosDto | null>(null);

  /** Qué pantalla corresponde mostrar (RN-43). */
  readonly estado = this._estado.asReadonly();
  /** Panel Hoy (P02) del período abierto. */
  readonly panel = this._panel.asReadonly();
  /** Movimientos (P06) del período abierto. */
  readonly movimientos = this._movimientos.asReadonly();

  async cargarEstado(): Promise<EstadoApp> {
    const estado = await this.estadoApp.ejecutar();
    this._estado.set(estado);
    return estado;
  }

  async recargarPanel(): Promise<void> {
    this._panel.set(await this.panelHoy.ejecutar());
  }

  async recargarMovimientos(): Promise<void> {
    this._movimientos.set(await this.movimientosQuery.ejecutar());
  }

  /** «Iniciar período». Devuelve el nombre del período creado (RN-45). */
  async iniciarPeriodo(): Promise<string> {
    const periodo = await this.iniciarPeriodoUc.ejecutar();
    await Promise.all([this.cargarEstado(), this.recargar()]);
    return periodo.nombre();
  }

  /**
   * P04: registra un ingreso y recalcula al instante.
   * Los errores de negocio (`ReglaNegocioError`) llegan a la hoja.
   */
  async registrarIngreso(dto: NuevoIngresoDto): Promise<Ingreso> {
    return this.yRecargar(this.registrarIngresoUc.ejecutar(dto));
  }

  /** P04 en edición (RN-17). */
  async editarIngreso(id: string, dto: EdicionIngresoDto): Promise<Ingreso> {
    return this.yRecargar(this.editarIngresoUc.ejecutar(id, dto));
  }

  /** RN-31: elimina un ingreso y devuelve cómo deshacerlo. */
  async eliminarIngreso(id: string): Promise<Deshacer> {
    const eliminado = await this.yRecargar(this.eliminarIngresoUc.ejecutar(id));
    return () => this.yRecargar(this.restaurarIngresoUc.ejecutar(eliminado));
  }

  /** P05: registra un gasto y recalcula al instante. */
  async registrarGasto(dto: NuevoGastoDto): Promise<GastoVariable> {
    return this.yRecargar(this.registrarGastoUc.ejecutar(dto));
  }

  /** P05 en edición (RN-17). */
  async editarGasto(id: string, dto: EdicionGastoDto): Promise<GastoVariable> {
    return this.yRecargar(this.editarGastoUc.ejecutar(id, dto));
  }

  /** RN-31: elimina un gasto y devuelve cómo deshacerlo. */
  async eliminarGasto(id: string): Promise<Deshacer> {
    const eliminado = await this.yRecargar(this.eliminarGastoUc.ejecutar(id));
    return () => this.yRecargar(this.restaurarGastoUc.ejecutar(eliminado));
  }

  /** Autocompletado del concepto (P04, P05): sugerencias del catálogo del tipo, con usos y categoría (RN-16, RN-35 a RN-38). */
  sugerirConceptos(tipo: TipoConcepto, texto: string): Promise<SugerenciasDto> {
    return this.sugerirConceptosQuery.ejecutar(tipo, texto);
  }

  private async recargar(): Promise<void> {
    await Promise.all([this.recargarPanel(), this.recargarMovimientos()]);
  }

  /** Espera el cambio y, si salió bien, recalcula Hoy y Movimientos. */
  private async yRecargar<T>(cambio: Promise<T>): Promise<T> {
    const resultado = await cambio;
    await this.recargar();
    return resultado;
  }
}
