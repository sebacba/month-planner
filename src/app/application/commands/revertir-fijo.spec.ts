import { unPeriodo } from '../../../testing/builders/periodo.builder';
import { puertosEnMemoria } from '../../../testing/puertos-en-memoria';
import { OmitirFijo } from './omitir-fijo';
import { RevertirFijo } from './revertir-fijo';

const preparar = async (conPeriodo = true) => {
  const puertos = puertosEnMemoria('2026-11-14');
  if (conPeriodo) {
    await puertos.periodos.guardar(
      unPeriodo()
        .id('p')
        .conFijo((f) => f.concepto('Alquiler').estimado(140_000))
        .conFijo((f) => f.concepto('Gimnasio').estimado(9_000).omitido())
        .build(),
    );
  }
  const { periodos, reloj, uow } = puertos;
  const fijo = async (id: string) => (await periodos.abierto())?.fijos.find((f) => f.id === id);
  return {
    ...puertos,
    fijo,
    omitir: new OmitirFijo(periodos, reloj, uow),
    revertir: new RevertirFijo(periodos, uow),
  };
};

// H4.4 — «Incluir este mes» y «Deshacer» del omitir (RN-09).
describe('RevertirFijo', () => {
  it('RN-09: «Incluir este mes» vuelve a pendiente un fijo omitido y lo guarda', async () => {
    const { revertir, fijo } = await preparar();
    const f = await revertir.ejecutar('fijo-2');
    expect(f.concepto.texto).toBe('Gimnasio');
    expect((await fijo('fijo-2'))?.estado).toEqual({ tipo: 'pendiente' });
  });

  it('RN-09: «Deshacer» el omitir deja el fijo como estaba', async () => {
    const { omitir, revertir, fijo } = await preparar();
    await omitir.ejecutar('fijo-1');
    await revertir.ejecutar('fijo-1');
    expect((await fijo('fijo-1'))?.estado).toEqual({ tipo: 'pendiente' });
    expect((await fijo('fijo-1'))?.estimado.centavos).toBe(14_000_000);
  });

  it('RN-09: un fijo pendiente no se puede revertir', async () => {
    const { revertir } = await preparar();
    await expect(revertir.ejecutar('fijo-1')).rejects.toMatchObject({ codigo: 'RN-09' });
  });

  it('RN-43: sin un período abierto no se pueden revertir fijos', async () => {
    const { revertir } = await preparar(false);
    await expect(revertir.ejecutar('fijo-2')).rejects.toMatchObject({ codigo: 'RN-43' });
  });
});
