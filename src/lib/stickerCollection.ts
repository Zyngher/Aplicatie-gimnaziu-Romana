import type { GuideCharacter } from '../types/content';
import { getCharacterById, getManifest, getSetById } from './content-loader';
import { buildProgressKey, getSetProgressPercent } from './progress';

export interface StickerCollectionItem {
  setId: string;
  setTitle: string;
  character: GuideCharacter;
  unlocked: boolean;
  percent: number;
}

const LAST_UNLOCKED_KEY = 'evaluarea-ro:last-unlocked-sticker';
const LAST_EMOTE_KEY = 'evaluarea-ro:last-emote-id';
const EMOTE_TIP_SEEN_KEY = 'evaluarea-ro:emote-target-tip-v2';

export function getStickerCollection(): StickerCollectionItem[] {
  const manifest = getManifest();
  return [...manifest.sets]
    .sort((a, b) => a.order - b.order)
    .flatMap((entry) => {
      const character = getCharacterById(entry.characterId);
      if (!character) return [];
      const percent =
        entry.filePath !== null
          ? getSetProgressPercent(buildProgressKey('ortograme', entry.id), getSetById(entry.id).exercises.length)
          : 0;
      return [{
        setId: entry.id,
        setTitle: entry.title,
        character,
        unlocked: percent === 100,
        percent,
      }];
    });
}

export function markRecentlyUnlockedSticker(characterId: string): void {
  try {
    window.sessionStorage.setItem(LAST_UNLOCKED_KEY, characterId);
  } catch {
    // Ignore storage unavailability (e.g. restricted browser contexts).
  }
}

export function getRecentlyUnlockedSticker(): string | null {
  try {
    return window.sessionStorage.getItem(LAST_UNLOCKED_KEY);
  } catch {
    return null;
  }
}

export interface EmoteWheelItem {
  id: string;
  label: string;
  src: string;
  character: GuideCharacter;
  unlocked: boolean;
  unlockHint: string;
}

export function getEmoteWheelItems(unlockedOverrideIds?: readonly string[]): EmoteWheelItem[] {
  const overrideSet = unlockedOverrideIds ? new Set(unlockedOverrideIds) : null;

  return getStickerCollection().map((item) => {
    const unlocked = overrideSet ? overrideSet.has(item.character.id) : item.unlocked;
    return {
      id: item.character.id,
      label: item.character.name,
      src: unlocked
        ? (item.character.celebrationAsset ?? item.character.avatarAsset)
        : item.character.avatarAsset,
      character: item.character,
      unlocked,
      unlockHint: `Termină 100% setul „${item.setTitle}” ca să câștigi stickerul ${item.character.name}!`,
    };
  });
}

export function saveLastSelectedEmoteId(characterId: string): void {
  try {
    window.localStorage.setItem(LAST_EMOTE_KEY, characterId);
  } catch {
    // Ignore storage unavailability (e.g. restricted browser contexts).
  }
}

export function getLastSelectedEmoteId(): string | null {
  try {
    return window.localStorage.getItem(LAST_EMOTE_KEY);
  } catch {
    return null;
  }
}

export function hasSeenEmoteTip(): boolean {
  try {
    return window.localStorage.getItem(EMOTE_TIP_SEEN_KEY) === '1';
  } catch {
    return false;
  }
}

export function markEmoteTipSeen(): void {
  try {
    window.localStorage.setItem(EMOTE_TIP_SEEN_KEY, '1');
  } catch {
    // Ignore storage unavailability (e.g. restricted browser contexts).
  }
}

export function resolveQuickEmote(unlockedOverrideIds?: readonly string[]): EmoteWheelItem | null {
  const unlocked = getEmoteWheelItems(unlockedOverrideIds).filter((item) => item.unlocked);
  if (unlocked.length === 0) return null;

  const lastSelectedId = getLastSelectedEmoteId();
  if (lastSelectedId) {
    const found = unlocked.find((item) => item.id === lastSelectedId);
    if (found) return found;
  }

  const recentId = getRecentlyUnlockedSticker();
  if (recentId) {
    const recent = unlocked.find((item) => item.id === recentId);
    if (recent) return recent;
  }

  return unlocked[unlocked.length - 1] ?? null;
}
