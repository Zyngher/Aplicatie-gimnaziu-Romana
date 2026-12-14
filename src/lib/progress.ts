import type { ItemProgress, ProgressStore } from '../types/progress';

const GUEST_STORAGE_KEY = 'evaluarea-ro:progress:v1';

let activeNamespace: string | null = null;
const progressListeners = new Set<(store: ProgressStore) => void>();

function activeStorageKey(): string {
  return activeNamespace === null ? GUEST_STORAGE_KEY : `${GUEST_STORAGE_KEY}:${activeNamespace}`;
}

function readProgressFromKey(storageKey: string): ProgressStore {
  try {
    const raw = window.localStorage.getItem(storageKey);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    if (typeof parsed !== 'object' || parsed === null) return {};
    return parsed as ProgressStore;
  } catch {
    return {};
  }
}

function writeProgressToKey(storageKey: string, store: ProgressStore): void {
  try {
    window.localStorage.setItem(storageKey, JSON.stringify(store));
  } catch {
    // localStorage indisponibil (mod privat etc.) — progresul rămâne doar în memorie pentru sesiunea curentă
  }
}

function notifyProgressListeners(store: ProgressStore): void {
  for (const listener of progressListeners) {
    listener(store);
  }
}

export function setActiveProgressNamespace(namespace: string | null): void {
  activeNamespace = namespace;
}

export function replaceActiveProgress(store: ProgressStore): void {
  writeProgressToKey(activeStorageKey(), store);
}

export function loadGuestProgress(): ProgressStore {
  return readProgressFromKey(GUEST_STORAGE_KEY);
}

export function clearGuestProgress(): void {
  try {
    window.localStorage.removeItem(GUEST_STORAGE_KEY);
  } catch {
    // localStorage indisponibil
  }
}

export function subscribeProgressChanges(listener: (store: ProgressStore) => void): () => void {
  progressListeners.add(listener);
  return () => {
    progressListeners.delete(listener);
  };
}

/**
 * Construieste cheia canonica de progres pentru o pereche unitate/set, folosita atat ca
 * cheie in ProgressStore cat si la apelurile getSetProgressPercent. Centralizat aici (nu
 * duplicat in fiecare ecran) ca sa nu poata aparea un format divergent (alt separator, alta
 * ordine) care ar fragmenta silentios progresul unui elev intre chei diferite pentru acelasi set.
 */
export function buildProgressKey(unitId: string, setId: string): string {
  return `${unitId}:${setId}`;
}

function emptyItemProgress(): ItemProgress {
  return { completedExerciseIds: [], openTextSelfMarkedOk: {}, lastAccessedAt: new Date().toISOString() };
}

export function loadProgress(): ProgressStore {
  return readProgressFromKey(activeStorageKey());
}

function saveProgress(store: ProgressStore): void {
  writeProgressToKey(activeStorageKey(), store);
}

export function getItemProgress(store: ProgressStore, key: string): ItemProgress {
  const raw = store[key];
  if (!raw) return emptyItemProgress();
  // Validare de formă: o intrare scrisă parțial (ex. o salvare întreruptă la depășirea
  // cotei) sau dintr-o versiune de schemă viitoare poate exista în localStorage fără
  // câmpurile așteptate. Fără verificarea asta, computeSetProgressPercent aruncă la
  // Object.entries(undefined) și aplicația se blochează fără nicio cale de recuperare
  // (vezi fix #8 din review-ul final).
  if (!Array.isArray(raw.completedExerciseIds)) return emptyItemProgress();
  if (typeof raw.openTextSelfMarkedOk !== 'object' || raw.openTextSelfMarkedOk === null) {
    return emptyItemProgress();
  }
  return raw;
}

export function markExerciseCompleted(key: string, exerciseId: string): ProgressStore {
  const store = loadProgress();
  const current = getItemProgress(store, key);
  const completedExerciseIds = current.completedExerciseIds.includes(exerciseId)
    ? current.completedExerciseIds
    : [...current.completedExerciseIds, exerciseId];
  const next: ProgressStore = {
    ...store,
    [key]: { ...current, completedExerciseIds, lastAccessedAt: new Date().toISOString() },
  };
  saveProgress(next);
  notifyProgressListeners(next);
  return next;
}

export function markOpenTextSelfCheck(key: string, exerciseId: string, ok: boolean): ProgressStore {
  const store = loadProgress();
  const current = getItemProgress(store, key);
  const next: ProgressStore = {
    ...store,
    [key]: {
      ...current,
      openTextSelfMarkedOk: { ...current.openTextSelfMarkedOk, [exerciseId]: ok },
      lastAccessedAt: new Date().toISOString(),
    },
  };
  saveProgress(next);
  notifyProgressListeners(next);
  return next;
}

/**
 * Reuneste completedExerciseIds cu exercitiile openText auto-evaluate ca "ok" de elev, intr-un
 * singur set — definitia canonica a "exercitiu rezolvat", consumata atat de calculul de procent
 * cat si de orice afisare vizuala a starii de completare (ex. bife pe lista de exercitii), ca sa
 * nu poata diverge silentios intre cele doua.
 */
export function getCompletedExerciseIds(item: ItemProgress): Set<string> {
  const openTextOkIds = Object.entries(item.openTextSelfMarkedOk)
    .filter(([, ok]) => ok)
    .map(([id]) => id);
  return new Set([...item.completedExerciseIds, ...openTextOkIds]);
}

export function computeSetProgressPercent(item: ItemProgress, totalExerciseCount: number): number {
  if (totalExerciseCount <= 0) return 0;
  const allCompletedIds = getCompletedExerciseIds(item);
  return Math.round((allCompletedIds.size / totalExerciseCount) * 100);
}

export function getSetProgressPercent(key: string, totalExerciseCount: number): number {
  const store = loadProgress();
  const item = getItemProgress(store, key);
  return computeSetProgressPercent(item, totalExerciseCount);
}
