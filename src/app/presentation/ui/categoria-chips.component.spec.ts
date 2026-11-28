import { signal } from '@angular/core';
import { fireEvent, render, screen } from '@testing-library/angular';
import { Categoria } from '../../domain/catalogo/categoria';
import { CategoriaChipsComponent } from './categoria-chips.component';

const renderizar = async (inicial: Categoria = 'Otros') => {
  const elegida = signal<Categoria>(inicial);
  await render(`<app-categoria-chips [(seleccionada)]="elegida" />`, {
    imports: [CategoriaChipsComponent],
    componentProperties: { elegida },
  });
  return { elegida };
};

describe('CategoriaChips', () => {
  it('RN-32: muestra las 8 categorías de la lista cerrada, en un grupo', async () => {
    await renderizar();
    const grupo = screen.getByRole('group', { name: 'Categoría' });
    const chips = Array.from(grupo.querySelectorAll('button')).map((b) => b.textContent?.trim());
    expect(chips).toEqual([
      'Alimentos',
      'Transporte',
      'Salidas',
      'Hogar',
      'Salud',
      'Educación',
      'Ocio',
      'Otros',
    ]);
  });

  it('marca la categoría elegida', async () => {
    await renderizar('Salud');
    expect(screen.getByRole('button', { name: 'Salud' })).toHaveAttribute('aria-pressed', 'true');
    expect(screen.getByRole('button', { name: 'Otros' })).toHaveAttribute('aria-pressed', 'false');
  });

  it('tocar un chip cambia la categoría elegida', async () => {
    const { elegida } = await renderizar();
    fireEvent.click(screen.getByRole('button', { name: 'Transporte' }));
    expect(elegida()).toBe('Transporte');
    expect(screen.getByRole('button', { name: 'Transporte' })).toHaveAttribute(
      'aria-pressed',
      'true',
    );
  });

  it('RN-32: no hay forma de crear categorías', async () => {
    await renderizar();
    expect(screen.queryByRole('textbox')).toBeNull();
    expect(screen.getAllByRole('button')).toHaveLength(8);
  });
});
