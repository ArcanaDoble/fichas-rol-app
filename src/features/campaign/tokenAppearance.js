import { isYuuzuName } from '../../utils/karma';
import { resolveCampaignPersonality } from './personalities';

export const getCampaignArtKey = (activePersonality, name) =>
  (resolveCampaignPersonality(activePersonality) || resolveCampaignPersonality(name))?.id || 'default';

export const getCampaignFigure = (images, artKey, name) => {
  if (images?.[artKey]) return images[artKey];
  if (resolveCampaignPersonality(artKey)) return `/campaign-tokens/${artKey}.webp`;
  return isYuuzuName(name) ? '/campaign-tokens/yuuzu.webp' : '';
};

export const getCampaignPortrait = (character, artKey) => {
  const current = character?.avatar || character?.portraitSource || character?.image;
  const form = resolveCampaignPersonality(artKey);
  if (!form) return current || '';
  const saved = character?.personalityPortraits?.[artKey];
  const formPortrait = saved?.avatar || saved?.portraitSource || saved?.image;
  return (resolveCampaignPersonality(character?.name)?.id === artKey && current) || formPortrait || form.src;
};

export const getPieceAppearance = (token, characterId) =>
  characterId && token?.campaignMapAppearance?.characterId === characterId ? token.campaignMapAppearance : null;

// Keep the artwork chosen for this piece in the scenario. Later uploads to
// the character sheet must not repaint pieces already placed on other maps.
export const getCampaignMapVisual = (token, character, artKey, nextAppearance) => {
  const previous = getPieceAppearance(token, character.id);
  const appearance = nextAppearance || previous;
  const characterPortrait = getCampaignPortrait(character, artKey);
  const portrait = characterPortrait || token.portrait || (!previous && token.img) || '';
  if (!appearance) return { portrait, img: characterPortrait || token.img || '' };
  const figure = appearance.mode === 'token' && getCampaignFigure(appearance.images, artKey, character.name);
  return { portrait, img: figure || portrait, isCircular: !figure };
};

export const chooseCampaignMapAppearance = (token, character, artKey, mode, libraryImages) => {
  const previous = getPieceAppearance(token, character.id);
  const images = { ...libraryImages, ...previous?.images };
  if (mode === 'token') {
    const figure = getCampaignFigure({ ...previous?.images, ...libraryImages }, artKey, character.name);
    if (!figure) return null;
    images[artKey] = figure;
  }
  const campaignMapAppearance = { characterId: character.id, mode, images };
  return {
    campaignMapAppearance,
    ...getCampaignMapVisual(token, character, artKey, campaignMapAppearance),
  };
};
