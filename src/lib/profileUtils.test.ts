import { describe, it, expect } from 'vitest';
import {
  computeStudentVaultId,
  formatStudentCode,
  generateStudentCode,
  hasAnyProgress,
  hashProfilePin,
  mergeProgressStores,
  normalizeNickname,
  normalizeStudentCode,
  normalizeStudentUsername,
  summarizeProfileProgress,
  validateNickname,
  validatePin,
  validateRequiredPin,
  validateStudentCode,
  validateStudentUsername,
  verifyProfilePin,
} from './profileUtils';
import { getManifest } from './content-loader';
import { getStickerCollection } from './stickerCollection';
import type { ProgressStore } from '../types/progress';

describe('normalizeNickname & validateNickname', () => {
  it('curata spatiile multiple si marginile', () => {
    expect(normalizeNickname('  Andrei   Pop  ')).toBe('Andrei Pop');
  });

  it('respinge nume gol sau peste 30 caractere', () => {
    expect(validateNickname('   ')).not.toBeNull();
    expect(validateNickname('a'.repeat(31))).not.toBeNull();
    expect(validateNickname('Maria I.')).toBeNull();
  });
});

describe('validatePin', () => {
  it('accepta gol (fara PIN) sau exact 4 cifre', () => {
    expect(validatePin('')).toBeNull();
    expect(validatePin('  ')).toBeNull();
    expect(validatePin('0429')).toBeNull();
    expect(validatePin('123')).not.toBeNull();
    expect(validatePin('12ab')).not.toBeNull();
    expect(validatePin('12345')).not.toBeNull();
  });
});

describe('hashProfilePin & verifyProfilePin', () => {
  it('produce un hash SHA-256 hex de 64 caractere si verifica corect', async () => {
    const hash = await hashProfilePin('prof-1', '1234');
    expect(hash).toMatch(/^[0-9a-f]{64}$/);
    expect(await verifyProfilePin('prof-1', '1234', hash)).toBe(true);
    expect(await verifyProfilePin('prof-1', '9999', hash)).toBe(false);
    expect(await verifyProfilePin('prof-2', '1234', hash)).toBe(false);
  });
});

describe('username normalization & computeStudentVaultId', () => {
  it('normalizeaza numele de utilizator (diacritice romanesti, majuscule si spatii)', () => {
    expect(normalizeStudentUsername('  Pop  Dorin  ')).toBe('pop dorin');
    expect(normalizeStudentUsername('Ștefan Bălan-Țăranu')).toBe('stefan balan-taranu');
    expect(normalizeStudentUsername('Ştefan Ţară')).toBe('stefan tara');
    expect(validateStudentUsername('A')).not.toBeNull();
    expect(validateStudentUsername('Pop Dorin')).toBeNull();
    expect(validateRequiredPin('')).not.toBeNull();
    expect(validateRequiredPin('1234')).toBeNull();
  });

  it('calculeaza acelasi vaultId pentru acelasi nume indiferent de majuscule/diacritice/spatii', async () => {
    const v1 = await computeStudentVaultId('Pop Dorin', '1234');
    const v2 = await computeStudentVaultId('  POP   DORIN ', '1234');
    const v3 = await computeStudentVaultId('Pop Dorin', '0000');
    expect(v1).toMatch(/^[0-9a-f]{64}$/);
    expect(v1).toBe(v2);
    expect(v1).not.toBe(v3);
  });

  it('pastreaza compatibilitatea helperelor legacy pentru coduri', () => {
    const code = generateStudentCode();
    expect(code).toMatch(/^[A-Z0-9]{3}-[A-Z0-9]{3}$/);
    expect(validateStudentCode(code)).toBeNull();
    expect(normalizeStudentCode(' k7m 4p2 ')).toBe('K7M4P2');
    expect(formatStudentCode('k7m4p2')).toBe('K7M-4P2');
  });
});

describe('mergeProgressStores & hasAnyProgress', () => {
  it('uneste progresul fara duplicate si pastreaza bifa openText=true', () => {
    const a: ProgressStore = {
      'ortograme:set-01': {
        completedExerciseIds: ['ex-1', 'ex-2'],
        openTextSelfMarkedOk: { 'ex-open': false },
        lastAccessedAt: '2026-12-01T10:00:00.000Z',
      },
    };
    const b: ProgressStore = {
      'ortograme:set-01': {
        completedExerciseIds: ['ex-2', 'ex-3'],
        openTextSelfMarkedOk: { 'ex-open': true },
        lastAccessedAt: '2026-12-02T10:00:00.000Z',
      },
      'ortograme:set-02': {
        completedExerciseIds: ['ex-4'],
        openTextSelfMarkedOk: {},
        lastAccessedAt: '2026-12-03T10:00:00.000Z',
      },
    };

    const merged = mergeProgressStores(a, b);
    expect(merged['ortograme:set-01'].completedExerciseIds).toEqual(['ex-1', 'ex-2', 'ex-3']);
    expect(merged['ortograme:set-01'].openTextSelfMarkedOk['ex-open']).toBe(true);
    expect(merged['ortograme:set-01'].lastAccessedAt).toBe('2026-12-02T10:00:00.000Z');
    expect(merged['ortograme:set-02'].completedExerciseIds).toEqual(['ex-4']);
  });

  it('hasAnyProgress detecteaza corect progresul gol vs non-gol', () => {
    expect(hasAnyProgress({})).toBe(false);
    expect(
      hasAnyProgress({
        'ortograme:set-01': {
          completedExerciseIds: [],
          openTextSelfMarkedOk: { x: false },
          lastAccessedAt: '2026-12-01T00:00:00.000Z',
        },
      }),
    ).toBe(false);
    expect(
      hasAnyProgress({
        'ortograme:set-01': {
          completedExerciseIds: ['ex-1'],
          openTextSelfMarkedOk: {},
          lastAccessedAt: '2026-12-01T00:00:00.000Z',
        },
      }),
    ).toBe(true);
  });

  it('summarizeProfileProgress raporteaza structura corecta pentru progres gol', () => {
    const summary = summarizeProfileProgress({});
    expect(summary.completedSets).toBe(0);
    expect(summary.totalSets).toBe(getManifest().sets.length);
    expect(summary.unlockedStickers).toBe(0);
    expect(summary.totalStickers).toBe(getStickerCollection().length);
    expect(summary.totalStickers).toBe(9);
  });
});
