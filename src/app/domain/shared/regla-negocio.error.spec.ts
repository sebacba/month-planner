import { ReglaNegocioError } from './regla-negocio.error';

describe('ReglaNegocioError', () => {
  it('lleva el código de la regla y el mensaje para el usuario', () => {
    const error = new ReglaNegocioError(
      'RN-04',
      'La fecha tiene que estar entre el 01/11 y el 14/11.',
    );
    expect(error).toBeInstanceOf(Error);
    expect(error.codigo).toBe('RN-04');
    expect(error.message).toBe('La fecha tiene que estar entre el 01/11 y el 14/11.');
    expect(error.name).toBe('ReglaNegocioError');
  });
});
