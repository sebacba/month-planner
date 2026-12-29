import { provideRouter } from '@angular/router';
import { provideIonicAngular } from '@ionic/angular';
import { fireEvent, render, screen, within } from '@testing-library/angular';
import { unPeriodoComoElDeLaVision } from '../../../../testing/builders/periodo.builder';
import { puertosEnMemoria } from '../../../../testing/puertos-en-memoria';
import { proveerPuertos } from '../../state/puertos';
import { HojasService } from '../../ui/hojas.service';
import { FinEstimadoComponent } from '../fin-estimado/fin-estimado.component';
import { HistorialPage } from './historial.page';

/** El ejemplo de la visión (§7), con hoy = 03/11. */
const renderizar = async (periodo = unPeriodoComoElDeLaVision()) => {
  const puertos = puertosEnMemoria('2026-11-03');
  await puertos.periodos.guardar(periodo.build());
  const hojas = { abrir: vi.fn().mockResolvedValue(false) };
  const vista = await render(HistorialPage, {
    providers: [
      provideIonicAngular({}),
      provideRouter([]),
      ...proveerPuertos(puertos),
      { provide: HojasService, useValue: hojas },
    ],
  });
  await screen.findByText('Día por día');
  return { ...vista, puertos, hojas };
};

const texto = (e: Element | null) => e?.textContent?.replace(/\s+/g, ' ').trim();
const fila = (dia: string) =>
  screen.getAllByTestId('historial-dia').find((f) => f.textContent?.includes(dia)) as HTMLElement;

// H5.3 — P10 Historial (F08): resumen, nota y tabla día por día.
describe('P10 — Historial', () => {
  it('F08: muestra el encabezado del período, el resumen, la nota y las columnas', async () => {
    await renderizar();
    expect(screen.getByRole('heading', { name: 'Período del 01/11 al 30/11' })).toBeInTheDocument();
    expect(screen.getByText('Día 3')).toBeInTheDocument();
    expect(
      screen.getByText(
        'Presupuesto del día = disponible al empezar el día ÷ días restantes. Si corregís un gasto, todo se recalcula.',
      ),
    ).toBeInTheDocument();
    expect(screen.getAllByRole('columnheader').map(texto)).toEqual([
      'Día',
      'Presup.',
      'Gasto',
      'Saldo',
    ]);
  });

  it('F08: una fila por día, de hoy al inicio del período', async () => {
    await renderizar();
    const dias = screen
      .getAllByTestId('historial-dia')
      .map((f) => /[a-zé]{3} \d{2}\/\d{2}/.exec(texto(f) ?? '')?.[0]);
    expect(dias).toEqual(['mar 03/11', 'lun 02/11', 'dom 01/11']);
  });

  it('RN-21 (N8): las píldoras cuentan los días de cada estado; "1 excedido" va en singular', async () => {
    await renderizar();
    expect(texto(screen.getByTestId('conteo-ok'))).toBe('2 en ritmo');
    expect(texto(screen.getByTestId('conteo-warn'))).toBe('0 al límite');
    expect(texto(screen.getByTestId('conteo-bad'))).toBe('1 excedido');
  });

  it.each`
    dias | fin             | gastoDel02
    ${0} | ${'2026-11-30'} | ${5_000}
    ${2} | ${'2026-12-10'} | ${7_000}
  `('N8: con $dias dice "$dias excedidos"', async ({ dias, fin, gastoDel02 }) => {
    await renderizar(unPeriodoComoElDeLaVision(gastoDel02).hasta(fin));
    expect(texto(screen.getByTestId('conteo-bad'))).toBe(`${dias} excedidos`);
  });

  it('RN-19, RN-21, RN-24: cada fila muestra presupuesto, gasto y saldo con su semáforo', async () => {
    await renderizar();
    const lunes = fila('lun 02/11');
    expect(within(lunes).getByTestId('dia-presupuesto')).toHaveTextContent(/^\$\s5\.034$/);
    expect(within(lunes).getByTestId('dia-gasto')).toHaveTextContent(/^\$\s7\.000$/);
    const saldo = within(lunes).getByTestId('dia-saldo');
    expect(saldo).toHaveTextContent(/^-\$\s1\.966$/);
    expect(saldo).toHaveClass('bad');
    // El estado no depende solo del color: va como texto oculto en la fila.
    expect(within(lunes).getByText('Te pasaste')).toBeInTheDocument();
    expect(within(fila('mar 03/11')).getByTestId('dia-saldo')).toHaveClass('ok');
    expect(within(fila('mar 03/11')).getByText('En ritmo')).toBeInTheDocument();
  });

  it('RN-42 (N3): tocar "Fin estimado 30/11" abre P12', async () => {
    const { hojas } = await renderizar();
    fireEvent.click(screen.getByRole('button', { name: 'Fin estimado 30/11' }));
    expect(hojas.abrir).toHaveBeenCalledExactlyOnceWith(FinEstimadoComponent, {
      hoy: expect.objectContaining({ iso: '2026-11-03' }),
      finEstimado: expect.objectContaining({ iso: '2026-11-30' }),
    });
  });

  it('F08: al volver a la pestaña se recalcula: si cambió el día, hay una fila más', async () => {
    const { fixture, puertos } = await renderizar();
    expect(screen.getAllByTestId('historial-dia')).toHaveLength(3);
    puertos.reloj.avanzar(1);
    fixture.componentInstance.ionViewWillEnter();
    await vi.waitFor(() => expect(screen.getAllByTestId('historial-dia')).toHaveLength(4));
    expect(texto(screen.getAllByTestId('historial-dia')[0] as HTMLElement)).toContain('mié 04/11');
  });

  it('N2: no ofrece cerrar el período ni muestra los períodos cerrados', async () => {
    await renderizar();
    expect(screen.queryByText(/Cerrar período/)).toBeNull();
    expect(screen.queryByText(/Períodos cerrados/i)).toBeNull();
  });
});
