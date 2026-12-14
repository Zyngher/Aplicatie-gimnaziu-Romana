import { getCharacterById, getManifest, getSetById } from './content-loader';
import { buildProgressKey, computeSetProgressPercent, getItemProgress } from './progress';
import type { ItemProgress, ProgressStore } from '../types/progress';

const PIN_PATTERN = /^\d{4}$/;
const STUDENT_CODE_PATTERN = /^[A-Z0-9]{6}$/;

export const STUDENT_CODE_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

export function normalizeNickname(raw: string): string {
  return raw.trim().replace(/\s+/g, ' ');
}

export function normalizeStudentUsername(raw: string): string {
  return raw
    .trim()
    .replace(/[şŞ]/g, 's')
    .replace(/[ţŢ]/g, 't')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/\s+/g, ' ');
}

export function validateStudentUsername(raw: string): string | null {
  const display = normalizeNickname(raw);
  const normalized = normalizeStudentUsername(raw);
  if (display.length < 2 || normalized.length < 2) {
    return 'Numele de utilizator trebuie să aibă cel puțin 2 caractere.';
  }
  if (display.length > 30 || normalized.length > 30) {
    return 'Numele de utilizator poate avea cel mult 30 de caractere.';
  }
  return null;
}

export function validateNickname(raw: string): string | null {
  const normalized = normalizeNickname(raw);
  if (!normalized) return 'Scrie un nume sau o poreclă pentru elev.';
  if (normalized.length > 30) return 'Numele poate avea cel mult 30 de caractere.';
  return null;
}

export function validatePin(raw: string): string | null {
  const trimmed = raw.trim();
  if (trimmed === '') return null;
  if (!PIN_PATTERN.test(trimmed)) return 'PIN-ul trebuie să aibă exact 4 cifre (sau lasă gol).';
  return null;
}

export function validateRequiredPin(raw: string): string | null {
  const trimmed = raw.trim();
  if (!PIN_PATTERN.test(trimmed)) return 'PIN-ul trebuie să aibă exact 4 cifre.';
  return null;
}

export function normalizeStudentCode(raw: string): string {
  return raw.replace(/[\s-]+/g, '').toUpperCase();
}

export function formatStudentCode(raw: string): string {
  const clean = normalizeStudentCode(raw);
  if (clean.length === 6) {
    return `${clean.slice(0, 3)}-${clean.slice(3)}`;
  }
  return clean;
}

export function validateStudentCode(raw: string): string | null {
  const clean = normalizeStudentCode(raw);
  if (!STUDENT_CODE_PATTERN.test(clean)) {
    return 'ID-ul profilului trebuie să aibă 6 caractere (ex. K7M-4P2).';
  }
  return null;
}

export function generateStudentCode(): string {
  const length = 6;
  const randomBytes = new Uint8Array(length);
  if (globalThis.crypto?.getRandomValues) {
    globalThis.crypto.getRandomValues(randomBytes);
  } else {
    for (let i = 0; i < length; i += 1) {
      randomBytes[i] = Math.floor(Math.random() * 256);
    }
  }
  let code = '';
  for (let i = 0; i < length; i += 1) {
    code += STUDENT_CODE_ALPHABET[randomBytes[i] % STUDENT_CODE_ALPHABET.length];
  }
  return formatStudentCode(code);
}

// Pure-TS SHA-256 fallback pentru medii fara crypto.subtle (ex. HTTP local ne-localhost / jsdom minimal),
// producand exact acelasi digest SHA-256 hex de 64 de caractere cerut de firestore.rules.
function sha256HexFallback(input: string): string {
  const K = [
    0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1, 0x923f82a4, 0xab1c5ed5,
    0xd807aa98, 0x12835b01, 0x243185be, 0x550c7dc3, 0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174,
    0xe49b69c1, 0xefbe4786, 0x0fc19dc6, 0x240ca1cc, 0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da,
    0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7, 0xc6e00bf3, 0xd5a79147, 0x06ca6351, 0x14292967,
    0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13, 0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85,
    0xa2bfe8a1, 0xa81a664b, 0xc24b8b70, 0xc76c51a3, 0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070,
    0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a, 0x5b9cca4f, 0x682e6ff3,
    0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208, 0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2,
  ];
  const bytes = new TextEncoder().encode(input);
  const bitLen = bytes.length * 8;
  const paddedLen = Math.ceil((bytes.length + 9) / 64) * 64;
  const padded = new Uint8Array(paddedLen);
  padded.set(bytes);
  padded[bytes.length] = 0x80;
  const view = new DataView(padded.buffer);
  view.setUint32(paddedLen - 8, Math.floor(bitLen / 0x100000000), false);
  view.setUint32(paddedLen - 4, bitLen >>> 0, false);

  const H = [
    0x6a09e667, 0xbb67ae85, 0x3c6ef372, 0xa54ff53a,
    0x510e527f, 0x9b05688c, 0x1f83d9ab, 0x5be0cd19,
  ];
  const W = new Uint32Array(64);
  const rotr = (x: number, n: number) => (x >>> n) | (x << (32 - n));

  for (let offset = 0; offset < paddedLen; offset += 64) {
    for (let i = 0; i < 16; i += 1) W[i] = view.getUint32(offset + i * 4, false);
    for (let i = 16; i < 64; i += 1) {
      const s0 = rotr(W[i - 15], 7) ^ rotr(W[i - 15], 18) ^ (W[i - 15] >>> 3);
      const s1 = rotr(W[i - 2], 17) ^ rotr(W[i - 2], 19) ^ (W[i - 2] >>> 10);
      W[i] = (W[i - 16] + s0 + W[i - 7] + s1) >>> 0;
    }
    let [a, b, c, d, e, f, g, h] = H;
    for (let i = 0; i < 64; i += 1) {
      const S1 = rotr(e, 6) ^ rotr(e, 11) ^ rotr(e, 25);
      const ch = (e & f) ^ (~e & g);
      const temp1 = (h + S1 + ch + K[i] + W[i]) >>> 0;
      const S0 = rotr(a, 2) ^ rotr(a, 13) ^ rotr(a, 22);
      const maj = (a & b) ^ (a & c) ^ (b & c);
      const temp2 = (S0 + maj) >>> 0;
      h = g;
      g = f;
      f = e;
      e = (d + temp1) >>> 0;
      d = c;
      c = b;
      b = a;
      a = (temp1 + temp2) >>> 0;
    }
    H[0] = (H[0] + a) >>> 0;
    H[1] = (H[1] + b) >>> 0;
    H[2] = (H[2] + c) >>> 0;
    H[3] = (H[3] + d) >>> 0;
    H[4] = (H[4] + e) >>> 0;
    H[5] = (H[5] + f) >>> 0;
    H[6] = (H[6] + g) >>> 0;
    H[7] = (H[7] + h) >>> 0;
  }

  return H.map((word) => word.toString(16).padStart(8, '0')).join('');
}

async function sha256Hex(payload: string): Promise<string> {
  const subtle = globalThis.crypto?.subtle;
  if (subtle) {
    const encoded = new TextEncoder().encode(payload);
    const buffer = await subtle.digest('SHA-256', encoded);
    return Array.from(new Uint8Array(buffer))
      .map((byte) => byte.toString(16).padStart(2, '0'))
      .join('');
  }
  return sha256HexFallback(payload);
}

export async function hashProfilePin(profileId: string, pin: string): Promise<string> {
  return sha256Hex(`${profileId}:${pin.trim()}`);
}

export async function verifyProfilePin(
  profileId: string,
  pin: string,
  expectedHash: string,
): Promise<boolean> {
  const actualHash = await hashProfilePin(profileId, pin);
  return actualHash === expectedHash;
}

export async function computeStudentVaultId(usernameOrCode: string, pin: string): Promise<string> {
  return sha256Hex(`${normalizeStudentUsername(usernameOrCode)}:${pin.trim()}`);
}

function mergeItemProgress(a: ItemProgress, b: ItemProgress): ItemProgress {
  const completedSet = new Set([...a.completedExerciseIds, ...b.completedExerciseIds]);
  const openTextSelfMarkedOk: Record<string, boolean> = { ...a.openTextSelfMarkedOk };
  for (const [exerciseId, ok] of Object.entries(b.openTextSelfMarkedOk)) {
    openTextSelfMarkedOk[exerciseId] = Boolean(openTextSelfMarkedOk[exerciseId] || ok);
  }
  const lastAccessedAt =
    a.lastAccessedAt >= b.lastAccessedAt ? a.lastAccessedAt : b.lastAccessedAt;
  return {
    completedExerciseIds: [...completedSet],
    openTextSelfMarkedOk,
    lastAccessedAt,
  };
}

export function mergeProgressStores(a: ProgressStore, b: ProgressStore): ProgressStore {
  const keys = new Set([...Object.keys(a), ...Object.keys(b)]);
  const merged: ProgressStore = {};
  for (const key of keys) {
    const itemA = a[key];
    const itemB = b[key];
    if (itemA && itemB) {
      merged[key] = mergeItemProgress(itemA, itemB);
    } else if (itemA) {
      merged[key] = itemA;
    } else if (itemB) {
      merged[key] = itemB;
    }
  }
  return merged;
}

export function hasAnyProgress(store: ProgressStore): boolean {
  return Object.values(store).some((item) => {
    const hasCompleted = Array.isArray(item.completedExerciseIds) && item.completedExerciseIds.length > 0;
    const hasOpenTextOk =
      item.openTextSelfMarkedOk !== null &&
      typeof item.openTextSelfMarkedOk === 'object' &&
      Object.values(item.openTextSelfMarkedOk).some(Boolean);
    return hasCompleted || hasOpenTextOk;
  });
}

export interface ProfileProgressSummary {
  completedSets: number;
  totalSets: number;
  unlockedStickers: number;
  totalStickers: number;
}

export function summarizeProfileProgress(progress: ProgressStore): ProfileProgressSummary {
  const manifest = getManifest();
  const authoredSets = manifest.sets.filter((entry) => entry.filePath !== null);
  let completedSets = 0;
  let unlockedStickers = 0;
  let totalStickers = 0;

  for (const entry of authoredSets) {
    const set = getSetById(entry.id);
    const key = buildProgressKey('ortograme', entry.id);
    const percent = computeSetProgressPercent(getItemProgress(progress, key), set.exercises.length);
    if (percent === 100) completedSets += 1;

    if (getCharacterById(entry.characterId)) {
      totalStickers += 1;
      if (percent === 100) unlockedStickers += 1;
    }
  }

  return {
    completedSets,
    totalSets: authoredSets.length,
    unlockedStickers,
    totalStickers,
  };
}
