import React from 'react';
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import MasterMenu from '../MasterMenu';
import * as tableNavigation from '../../features/canvas/table3d/navigation';

afterEach(() => jest.restoreAllMocks());

test.each([
  ['localhost', true],
  ['127.0.0.1', true],
  ['[::1]', true],
  ['nomarol.web.app', false],
  ['base-de-datos-noma.web.app', false],
])('sets prototype menu visibility for %s', (hostname, visible) => {
  expect(tableNavigation.showCanvas3DInMasterMenu(hostname)).toBe(visible);
});

test('opens the original Patio in its own tab for both entries', () => {
  const open = jest.spyOn(window, 'open').mockReturnValue(null);
  tableNavigation.openPatio('master');
  tableNavigation.openPatio();
  expect(open.mock.calls).toEqual([
    ['/canvas-3d?direccion', '_blank', 'noopener'],
    ['/canvas-3d', '_blank', 'noopener'],
  ]);
});

test('retains direct Parry access and the existing tactical menu order on the public site', () => {
  jest.spyOn(tableNavigation, 'showCanvas3DInMasterMenu').mockReturnValue(false);
  const onSelect = jest.fn();
  render(<MasterMenu onSelect={onSelect} onBackToMain={jest.fn()} />);
  expect(screen.queryByText('Sistema de Velocidad')).not.toBeInTheDocument();
  expect(screen.getByText('Canvas')).toBeInTheDocument();
  expect(screen.getByText('Tablero')).toBeInTheDocument();
  expect(screen.queryByText('Canvas 3D')).not.toBeInTheDocument();
  const titles = screen.getAllByRole('heading', { level: 3 }).map(heading => heading.textContent);
  expect(titles.slice(titles.indexOf('Lista de Clases') + 1, titles.indexOf('Constructor de Cartas'))).toEqual(['Canvas', 'Tablero']);
  const parry = screen.getByText('Parry libre');
  fireEvent.click(parry);
  fireEvent.click(parry);
  expect(onSelect.mock.calls).toEqual([['parry-free'], ['parry-free']]);
});

test('keeps Canvas next to Tablero and appends only the 3D prototype on localhost', async () => {
  const onSelect = jest.fn();
  render(<MasterMenu onSelect={onSelect} onBackToMain={jest.fn()} />);
  const titles = screen.getAllByRole('heading', { level: 3 }).map(heading => heading.textContent);
  expect(titles.slice(titles.indexOf('Lista de Clases') + 1, titles.indexOf('Constructor de Cartas'))).toEqual(['Canvas', 'Tablero']);
  expect(titles.slice(-2)).toEqual(['Herramientas', 'Canvas 3D']);
  fireEvent.click(screen.getByRole('heading', { name: 'Canvas' }));
  await waitFor(() => expect(onSelect).toHaveBeenLastCalledWith('canvas'));
  const prototype = screen.getByRole('button', { name: /Canvas 3D/i });
  expect(prototype).toHaveAccessibleName(/Prototipo/);
  expect(within(prototype).queryByText('Nuevo')).not.toBeInTheDocument();
  fireEvent.click(prototype);
  await waitFor(() => expect(onSelect).toHaveBeenLastCalledWith('canvas3d'));
});
