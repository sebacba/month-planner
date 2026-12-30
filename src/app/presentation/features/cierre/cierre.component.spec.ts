import { provideRouter, Router } from '@angular/router';
import { ModalController, provideIonicAngular } from '@ionic/angular';
import { fireEvent, render, screen, within } from '@testing-library/angular';
import { unPeriodo, unPeriodoComoElDeLaVision } from '../../../../testing/builders/periodo.builder';
import { puertosEnMemoria } from '../../../../testing/puertos-en-memoria';
import { PeriodoStore } from '../../state/periodo.store';
import { proveerPuertos } from '../../state/puertos';
import { MensajesService } from '../../ui/mensajes.service';
import { CierreComponent } from './cierre.component';

/** La hoja abierta el 14/11. El ejemplo de la visión (§7) tiene un fijo sin monto real: Alquiler. */
const renderizar = async (periodo = unPeriodoComoElDeLaVision()) => {
  const puertos = puertosEnMemoria('2026-11-14');
  await puertos.periodos.guardar(periodo.build());
  /** Lo que hace la hoja al salir, en orden. */
  const pasos: string[] = [];
  const mensajes = {
    mostrar: vi.fn(),
    descartar: vi.fn(async () => {
      pasos.push(`descartar el mensaje (${store.estado()?.tipo})`);
    }),
  };
  const modal = {
    dismiss: vi.fn(async (guardado: boolean) => {
      await new Promise((resolver) => setTimeout(resolver));
      pasos.push(`hoja cerrada (${guardado})`);
      return true;
    }),
  };
  const vista = await render(CierreComponent, {
    providers: [
      provideIonicAngular({}),
      provideRouter([]),
      ...proveerPuertos(puertos),
      { provide: MensajesService, useValue: mensajes },
      { provide: ModalController, useValue: modal },
    ],
  });
  const store = vista.fixture.debugElement.injector.get(PeriodoStore);
  const navegar = vi
    .spyOn(vista.fixture.debugElement.injector.get(Router), 'navigateByUrl')
    .mockImplementation(async (url) => {
      pasos.push(`ir a ${String(url)}`);
      return true;
    });
  await screen.findByTestId('rango-cierre');
  const guardado = async () => {
    const p = await puertos.periodos.porId('periodo-1');
    if (p === null) throw new Error('No está el período');
    return p;
  };
  return { ...vista, puertos, mensajes, modal, navegar, pasos, store, guardado };
};

const texto = (e: Element | null) => e?.textContent?.replace(/\s+/g, ' ').trim();
const valor = (id: string) => texto(screen.getByTestId(id));
const cerrar = () => fireEvent.click(screen.getByTestId('confirmar-cierre'));
const confirmacion = () =>
  screen.getByLabelText('Sí, quiero cerrar el período del 01/11 al 30/11.');
const casillaUnFijo = () =>
  screen.getByLabelText('Cerrar ese fijo con su monto estimado ($ 140.000)');
const decision = () => screen.getByRole('radiogroup', { name: '¿Qué hacemos con el resultado?' });
const opcion = (nombre: RegExp) => within(decision()).getByRole('radio', { name: nombre });
const vaAntes = (a: Element, b: Element) =>
  Boolean(a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING);

const conSueldo = () => unPeriodo().conIngreso('2026-11-01', 300_000);
/** Dos fijos sin monto real, uno pagado y uno omitido. */
const conDosSinReal = () =>
  conSueldo()
    .conFijo((f) => f.concepto('Alquiler').estimado(140_000))
    .conFijo((f) => f.concepto('Internet').estimado(25_000).pagado(20_000, '2026-11-05'))
    .conFijo((f) => f.concepto('Gimnasio').estimado(9_000).omitido())
    .conFijo((f) => f.concepto('Luz').estimado(10_000));

// H6.1 — P13 (F09, RN-26 a RN-28).
describe('P13 — Cerrar período', () => {
  describe('encabezado', () => {
    it('RN-26: advierte que cerrar no es de todos los días, sin anunciarlo como error', async () => {
      await renderizar();
      expect(
        screen.getByRole('heading', { name: 'Cerrar el período del 01/11 al 30/11' }),
      ).toBeInTheDocument();
      expect(valor('advertencia-cierre')).toBe(
        'Cuidado: cerrar no es un paso de todos los días. Cerrá el período cuando termina tu mes, por ejemplo al cobrar. Después no vas a poder cargar movimientos hasta que elijas «Nuevo período» o «Reiniciar».',
      );
      expect(screen.queryByRole('alert')).toBeNull();
    });

    it('RN-26: dice que el período va del inicio a hoy', async () => {
      await renderizar();
      expect(valor('rango-cierre')).toBe('El período va del 01/11 a hoy, 14/11.');
    });
  });

  describe('resumen', () => {
    it('RN-28: muestra la cuenta del resultado paso a paso', async () => {
      await renderizar(unPeriodoComoElDeLaVision().conArrastre(1_000));
      for (const etiqueta of [
        'Arrastre inicial',
        'Ingresos',
        'Gastos fijos',
        'Gastos variables',
        'Resultado',
      ]) {
        expect(screen.getByText(etiqueta)).toBeInTheDocument();
      }
      expect(valor('cierre-arrastre')).toBe('$ 1.000');
      expect(valor('cierre-ingresos')).toBe('$ 300.000');
      // Alquiler al estimado (140.000) y Luz al real (8.000); los estimados suman 150.000.
      expect(valor('cierre-fijos')).toBe('$ 148.000');
      expect(valor('cierre-fijos-estimado')).toBe('(estimado $ 150.000)');
      expect(valor('cierre-variables')).toBe('$ 11.000');
      // 1.000 + 300.000 − 148.000 − 11.000
      expect(valor('cierre-resultado')).toBe('$ 142.000');
    });

    it.each`
      caso          | gasto      | resultado      | tono
      ${'positivo'} | ${100_000} | ${'$ 200.000'} | ${'ok'}
      ${'cero'}     | ${300_000} | ${'$ 0'}       | ${'ok'}
      ${'negativo'} | ${305_000} | ${'-$ 5.000'}  | ${'bad'}
    `('N6: un resultado $caso se ve en "$tono"', async ({ gasto, resultado, tono }) => {
      await renderizar(conSueldo().conGasto('2026-11-02', gasto));
      expect(valor('cierre-resultado')).toBe(resultado);
      expect(screen.getByTestId('cierre-resultado')).toHaveClass(tono);
    });

    it('F09: los gastos por categoría, de mayor a menor, con su barra', async () => {
      await renderizar(
        conSueldo()
          .conGasto('2026-11-02', 3_000, null, 'Salud')
          .conGasto('2026-11-02', 4_000, 'Uber', 'Transporte')
          .conGasto('2026-11-09', 2_000, 'Nafta', 'Transporte'),
      );
      expect(screen.getByText('Gastos variables por categoría')).toBeInTheDocument();
      const filas = screen.getAllByTestId('cierre-categoria');
      expect(filas).toHaveLength(2);
      expect(filas[0]).toHaveTextContent(/Transporte\s*\$\s6\.000/);
      expect(filas[1]).toHaveTextContent(/Salud\s*\$\s3\.000/);
      const barras = filas.map((f) => f.querySelector<HTMLElement>('[style*="width"]'));
      expect(barras.map((b) => b?.style.width)).toEqual(['100%', '50%']);
      // El monto ya va como texto: la barra no se lee.
      for (const barra of barras) expect(barra?.closest('[aria-hidden="true"]')).not.toBeNull();
    });

    it('F09: sin gastos variables, no muestra las categorías', async () => {
      await renderizar(conSueldo());
      expect(screen.queryByText('Gastos variables por categoría')).toBeNull();
      expect(screen.queryAllByTestId('cierre-categoria')).toEqual([]);
    });

    it('RN-17: si cambia un movimiento con la hoja abierta, el resumen se actualiza', async () => {
      const { store } = await renderizar();
      expect(valor('cierre-resultado')).toBe('$ 141.000');
      await store.eliminarGasto('gasto-2');
      await vi.waitFor(() => expect(valor('cierre-resultado')).toBe('$ 148.000'));
      expect(valor('cierre-variables')).toBe('$ 4.000');
    });
  });

  describe('RN-27: fijos sin monto real', () => {
    it('si todos tienen monto real, no hay aviso ni casilla', async () => {
      await renderizar(conSueldo().conFijo((f) => f.pagado(8_000, '2026-11-03')));
      expect(screen.queryByTestId('cierre-sin-real')).toBeNull();
      expect(screen.queryByText('Resolver en Fijos')).toBeNull();
      expect(screen.getAllByRole('checkbox')).toEqual([confirmacion()]);
    });

    it('N13: con uno solo, el aviso y la casilla van en singular', async () => {
      await renderizar();
      expect(valor('cierre-sin-real')).toBe(
        '1 fijo no tiene monto real (Alquiler). Podés cargarlo o cerrar con el estimado.',
      );
      expect(casillaUnFijo()).not.toBeChecked();
    });

    it('con dos, los nombra y suma sus estimados, sin los pagados ni los omitidos', async () => {
      await renderizar(conDosSinReal());
      expect(valor('cierre-sin-real')).toBe(
        '2 fijos no tienen monto real (Alquiler, Luz). Podés cargarlo o cerrar con el estimado.',
      );
      expect(
        screen.getByLabelText('Cerrar esos fijos con su monto estimado ($ 150.000)'),
      ).not.toBeChecked();
    });

    it('N5: "Resolver en Fijos" cierra la hoja y después lleva a Fijos, sin cerrar el período', async () => {
      const { modal, navegar, mensajes, pasos, guardado } = await renderizar();
      fireEvent.click(screen.getByText('Resolver en Fijos'));
      await vi.waitFor(() => expect(navegar).toHaveBeenCalled());
      expect(modal.dismiss).toHaveBeenCalledExactlyOnceWith(false);
      expect(pasos).toEqual(['hoja cerrada (false)', 'ir a /fijos']);
      expect(mensajes.descartar).not.toHaveBeenCalled();
      expect((await guardado()).estaAbierto()).toBe(true);
    });
  });

  describe('RN-28: qué hacer con el resultado', () => {
    it('propone pasarlo al período siguiente', async () => {
      await renderizar();
      expect(within(decision()).getAllByRole('radio')).toHaveLength(2);
      expect(opcion(/^Pasarlo al período siguiente/)).toBeChecked();
      expect(opcion(/^Descartarlo/)).not.toBeChecked();
      expect(screen.getByText('El período siguiente empieza desde cero.')).toBeInTheDocument();
    });

    it.each`
      gasto      | efecto
      ${100_000} | ${'$ 200.000 se suman al disponible del próximo período.'}
      ${305_000} | ${'$ 5.000 se restan al disponible del próximo período.'}
      ${300_000} | ${'No cambia el disponible del próximo período.'}
    `('RN-25, N6: con $ $gasto gastados dice "$efecto"', async ({ gasto, efecto }) => {
      await renderizar(conSueldo().conGasto('2026-11-02', gasto));
      expect(valor('cierre-efecto')).toBe(efecto);
      expect(within(decision()).getAllByRole('radio')).toHaveLength(2);
    });
  });

  describe('validaciones', () => {
    /** El error se ve (uno solo), la hoja sigue abierta y el período también. */
    const comprobarError = async (
      { modal, navegar, guardado }: Awaited<ReturnType<typeof renderizar>>,
      mensaje: string,
    ) => {
      await vi.waitFor(() => expect(texto(screen.getByRole('alert'))).toBe(mensaje));
      expect(modal.dismiss).not.toHaveBeenCalled();
      expect(navegar).not.toHaveBeenCalled();
      expect((await guardado()).estaAbierto()).toBe(true);
      return screen.getByRole('alert');
    };

    it('RN-27, RN-26: pide cada casilla en su lugar, de a una, y el error se va al marcarla', async () => {
      const r = await renderizar();
      cerrar();
      const errorFijos = await comprobarError(
        r,
        'Cargá el monto real de ese fijo o confirmá que se cierre con el estimado.',
      );
      expect(vaAntes(casillaUnFijo(), errorFijos)).toBe(true);
      expect(vaAntes(errorFijos, decision())).toBe(true);

      fireEvent.click(casillaUnFijo());
      expect(screen.queryByRole('alert')).toBeNull();

      cerrar();
      const errorConfirmacion = await comprobarError(
        r,
        'Marcá la confirmación para cerrar el período.',
      );
      expect(vaAntes(confirmacion(), errorConfirmacion)).toBe(true);
      expect(vaAntes(errorConfirmacion, screen.getByTestId('confirmar-cierre'))).toBe(true);

      fireEvent.click(confirmacion());
      expect(screen.queryByRole('alert')).toBeNull();
    });

    it('RN-27: con más de un fijo sin monto real, el error va en plural', async () => {
      const r = await renderizar(conDosSinReal());
      fireEvent.click(confirmacion());
      cerrar();
      await comprobarError(
        r,
        'Cargá el monto real de esos fijos o confirmá que se cierren con el estimado.',
      );
    });

    it('RN-43: si el período ya se cerró en otro lado, el error va arriba del botón', async () => {
      const { puertos, modal, navegar } = await renderizar();
      await puertos.periodos.guardar(unPeriodoComoElDeLaVision().cerradoEl('2026-11-14').build());
      fireEvent.click(casillaUnFijo());
      fireEvent.click(confirmacion());
      cerrar();
      const error = await screen.findByRole('alert');
      expect(texto(error)).toBe('No hay un período abierto.');
      expect(vaAntes(confirmacion(), error)).toBe(true);
      expect(vaAntes(error, screen.getByTestId('confirmar-cierre'))).toBe(true);
      expect(modal.dismiss).not.toHaveBeenCalled();
      expect(navegar).not.toHaveBeenCalled();
    });
  });

  describe('cerrar', () => {
    it('RN-26, RN-28, N7: cierra, saca el «Deshacer», baja la hoja y recién ahí va a P14', async () => {
      const { navegar, modal, pasos, guardado } = await renderizar();
      fireEvent.click(casillaUnFijo());
      fireEvent.click(confirmacion());
      cerrar();
      await vi.waitFor(() => expect(navegar).toHaveBeenCalled());
      expect(pasos).toEqual([
        'descartar el mensaje (post-cierre)',
        'hoja cerrada (true)',
        'ir a /cierre',
      ]);
      expect(modal.dismiss).toHaveBeenCalledExactlyOnceWith(true);
      expect(navegar).toHaveBeenCalledExactlyOnceWith('/cierre', { replaceUrl: true });
      const { estado } = await guardado();
      expect(estado).toMatchObject({
        tipo: 'cerrado',
        fechaCierre: { iso: '2026-11-14' },
        resultado: { centavos: 14_100_000 },
        decision: 'arrastrar',
      });
    });

    it('RN-28: con "Descartarlo", guarda esa decisión', async () => {
      const { navegar, guardado } = await renderizar(conSueldo());
      fireEvent.click(opcion(/^Descartarlo/));
      expect(opcion(/^Pasarlo al período siguiente/)).not.toBeChecked();
      fireEvent.click(confirmacion());
      cerrar();
      await vi.waitFor(() => expect(navegar).toHaveBeenCalled());
      expect((await guardado()).estado).toMatchObject({ tipo: 'cerrado', decision: 'descartar' });
    });

    it('RN-26: si el día cambió con la hoja abierta, cierra con el día real', async () => {
      const { puertos, navegar, guardado } = await renderizar(conSueldo());
      puertos.reloj.avanzar(1);
      fireEvent.click(confirmacion());
      cerrar();
      await vi.waitFor(() => expect(navegar).toHaveBeenCalled());
      expect((await guardado()).estado).toMatchObject({ fechaCierre: { iso: '2026-11-15' } });
    });

    it('mientras guarda, el botón queda deshabilitado', async () => {
      const { store, navegar } = await renderizar(conSueldo());
      let terminar!: () => void;
      vi.spyOn(store, 'cerrarPeriodo').mockReturnValue(
        new Promise((resolver) => (terminar = resolver)),
      );
      expect(screen.getByTestId('confirmar-cierre')).toHaveProperty('disabled', false);
      fireEvent.click(confirmacion());
      cerrar();
      await vi.waitFor(() =>
        expect(screen.getByTestId('confirmar-cierre')).toHaveProperty('disabled', true),
      );
      expect(store.cerrarPeriodo).toHaveBeenCalledExactlyOnceWith({
        decision: 'arrastrar',
        fijosAlEstimado: false,
        confirmado: true,
      });
      terminar();
      await vi.waitFor(() => expect(navegar).toHaveBeenCalled());
    });
  });
});
