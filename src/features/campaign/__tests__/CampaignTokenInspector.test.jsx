import React from 'react';
import { act, fireEvent, render, screen, within } from '@testing-library/react';
import { onSnapshot, setDoc } from 'firebase/firestore';
import { TokenInspectorPanel } from '../../tactical-shared/components/sidebar/TokenInspectorPanel';
import { uploadFile } from '../../../utils/storage';

jest.mock('../../../firebase', () => ({ db: {} }));
jest.mock('../../../utils/storage', () => ({ uploadFile: jest.fn() }));
jest.mock('firebase/firestore', () => ({
  doc: (_, ...segments) => segments.join('/'),
  collection: (_, ...segments) => segments.join('/'),
  onSnapshot: jest.fn(),
  setDoc: jest.fn(),
}));

const character = { id: 'personaje', name: 'Yuuzu', owner: 'Rai', avatar: '/retratos/yuuzu.webp' };
const token = { id: 'pieza', layer: 'TOKEN', profileType: 'campaignCharacter', name: 'Yuuzu', linkedCharacterId: character.id,
  controlledBy: ['Rai'], portrait: character.avatar, img: character.avatar, isCircular: true, width: 50, height: 50 };
const baseProps = {
  activeTab: 'INSPECTOR', activeScenario: { id: 'mapa', rulesSystem: 'campaign', items: [token] },
  selectedTokenIds: [token.id], availableCharacters: [character], existingPlayers: [], gridConfig: { cellWidth: 50, cellHeight: 50 },
  TokenResourcesComponent: () => null, EquipmentSectionComponent: () => null,
};
const renderPanel = props => <TokenInspectorPanel {...baseProps} {...props} />;
beforeEach(() => {
  onSnapshot.mockImplementation((ref, callback) => { callback({ data: () => ({}), forEach: () => {} }); return jest.fn(); });
  setDoc.mockResolvedValue(undefined);
});

test('an open inspector follows the selected token as the next scenario loads', () => {
  const nextScenario = { id: 'otro-mapa', rulesSystem: 'campaign' };
  const { rerender } = render(renderPanel({}));
  expect(screen.getByRole('heading', { name: 'Yuuzu' })).toBeInTheDocument();

  for (const activeScenario of [nextScenario, null, { ...nextScenario, items: [] }]) {
    rerender(renderPanel({ activeScenario }));
    expect(screen.queryByRole('heading', { name: 'Yuuzu' })).not.toBeInTheDocument();
  }

  const newToken = { ...token, id: 'otra-pieza', name: 'Vito' };
  const loadedScenario = { ...nextScenario, items: [newToken] };
  rerender(renderPanel({ activeScenario: nextScenario, selectedTokenIds: [newToken.id] }));
  rerender(renderPanel({ activeScenario: loadedScenario, selectedTokenIds: [newToken.id] }));
  expect(screen.getByRole('heading', { name: 'Vito' })).toBeInTheDocument();

  rerender(renderPanel({ activeScenario: loadedScenario, selectedTokenIds: [token.id] }));
  expect(screen.queryByRole('heading', { name: 'Vito' })).not.toBeInTheDocument();
});

test('the inspector shows the assigned portrait even with a different map figure and supports older circular tokens', () => {
  const inspect = piece => renderPanel({
    activeScenario: { ...baseProps.activeScenario, items: [piece] },
    selectedTokenIds: [piece.id],
  });
  const figure = '/campaign-tokens/yuuzu.webp';
  const view = render(inspect({ ...token, isCircular: false, img: figure }));
  const header = () => screen.getByRole('heading', { name: 'Yuuzu' }).closest('header');
  expect(header()).toHaveClass('token-inspector-portrait');
  expect(header().querySelector('img')).toHaveAttribute('src', character.avatar);

  view.rerender(inspect({ ...token, portrait: undefined, img: '/retrato-antiguo.png' }));
  expect(header()).toHaveClass('token-inspector-portrait');
  expect(header().querySelector('img')).toHaveAttribute('src', '/retrato-antiguo.png');

  view.rerender(inspect({ ...token, isCircular: false, portrait: undefined, img: figure }));
  expect(header()).not.toHaveClass('token-inspector-portrait');
  expect(header().querySelector('img')).toHaveAttribute('src', figure);
});

test('the owner and the master can choose a figure in the inspector, another player cannot', () => {
  const updateItem = jest.fn();
  const view = render(renderPanel({ isPlayerView: true, playerName: 'Álvaro', updateItem }));
  expect(screen.queryByRole('region', { name: 'Aspecto en este escenario' })).not.toBeInTheDocument();
  view.rerender(renderPanel({ isPlayerView: true, playerName: 'Rai', updateItem }));
  const panel = screen.getByRole('region', { name: 'Aspecto en este escenario' });
  expect(within(panel).getByRole('button', { name: 'Retrato' })).toHaveAttribute('aria-pressed', 'true');
  fireEvent.click(within(panel).getByRole('button', { name: 'Token', exact: true }));
  expect(updateItem).toHaveBeenCalledWith(token.id, expect.objectContaining({
    img: '/campaign-tokens/yuuzu.webp', portrait: character.avatar, isCircular: false,
  }), true, expect.any(String));
  view.rerender(renderPanel({ isMaster: true, updateItem }));
  expect(screen.getByRole('button', { name: 'Subir token' })).toBeInTheDocument();
  view.rerender(renderPanel({ isMaster: true, updateItem, activeScenario: { ...baseProps.activeScenario, rulesSystem: 'roguelite' } }));
  expect(screen.queryByRole('heading', { name: 'Aspecto en este escenario' })).not.toBeInTheDocument();
});

test('upload saves an ordinary character’s reusable art and applies it only to the selected piece', async () => {
  const actor = { ...character, name: 'Nico' };
  const updateItem = jest.fn();
  uploadFile.mockResolvedValue('/figure.webp');
  render(renderPanel({ isMaster: true, updateItem, availableCharacters: [actor] }));
  const panel = screen.getByRole('region', { name: 'Aspecto en este escenario' });
  expect(within(panel).getAllByRole('button', { name: 'Subir token' })).toHaveLength(1);
  await act(async () => fireEvent.change(within(panel).getByLabelText('Imagen del token de Nico'), {
    target: { files: [new File(['figura'], 'figura.png', { type: 'image/png' })] },
  }));
  expect(setDoc).toHaveBeenCalledWith('characters/personaje/canvas/appearance', { default: '/figure.webp' }, { merge: true });
  expect(updateItem).toHaveBeenCalledTimes(1);
  expect(updateItem).toHaveBeenCalledWith(token.id, {
    campaignMapAppearance: { characterId: actor.id, mode: 'token', images: { default: '/figure.webp' } },
    img: '/figure.webp', isCircular: false, portrait: actor.avatar,
  }, true, expect.any(String));
});

test('leaving the scenario during an upload never applies it to a piece on the next map', async () => {
  let finish;
  uploadFile.mockImplementation(() => new Promise(resolve => { finish = resolve; }));
  const updateItem = jest.fn();
  const props = { isMaster: true, updateItem };
  const view = render(renderPanel(props));
  fireEvent.change(screen.getByLabelText('Imagen del token de Yuuzu'), {
    target: { files: [new File(['figura'], 'figura.webp', { type: 'image/webp' })] },
  });
  view.rerender(renderPanel({ ...props, activeScenario: { ...baseProps.activeScenario, id: 'otro-mapa' } }));
  await act(async () => finish('/guardado.webp'));
  expect(setDoc).toHaveBeenCalledWith('characters/personaje/canvas/appearance', { default: '/guardado.webp' }, { merge: true });
  expect(updateItem).not.toHaveBeenCalled();
});
