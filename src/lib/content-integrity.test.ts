import { describe, it, expect } from 'vitest';
import { getManifest as getOrtogrameManifest, getSetById, getCharacterById } from './content-loader';
import { getManifest as getSynAntManifest, getTopicById } from './synant-content-loader';

describe('integritate manifest ↔ conținut (schema-continut §8.6)', () => {
  it('toate seturile din manifestul Ortograme sunt consecutive, existente și au referințe valide', () => {
    const manifest = getOrtogrameManifest();
    const orders = manifest.sets.map((s) => s.order);
    expect(orders).toEqual(manifest.sets.map((_, i) => i + 1));

    for (const entry of manifest.sets) {
      if (entry.characterId !== null) {
        expect(getCharacterById(entry.characterId), `personaj lipsă pentru ${entry.id}`).not.toBeNull();
      }
      if (entry.filePath === null) continue;

      const set = getSetById(entry.id);
      expect(set.id).toBe(entry.id);
      expect(set.title).toBe(entry.title);
      expect(set.exercises.length).toBeGreaterThan(0);

      const pairIds = new Set(set.pairs.map((p) => p.id));
      for (const ex of set.exercises) {
        for (const targetId of ex.targetIds) {
          expect(pairIds.has(targetId), `targetId invalid ${targetId} în ${set.id}/${ex.id}`).toBe(true);
        }
      }
    }
  });

  it('toate temele din manifestul Sinonime/Antonime sunt consecutive, existente și au referințe valide', () => {
    const manifest = getSynAntManifest();
    const orders = manifest.topics.map((t) => t.order);
    expect(orders).toEqual(manifest.topics.map((_, i) => i + 1));

    for (const entry of manifest.topics) {
      if (entry.filePath === null) continue;

      const topic = getTopicById(entry.id);
      expect(topic.id).toBe(entry.id);
      expect(topic.title).toBe(entry.title);
      expect(topic.exercises.length).toBeGreaterThan(0);

      const focusWordIds = new Set(topic.focusWords.map((w) => w.id));
      for (const ex of topic.exercises) {
        for (const targetId of ex.targetIds) {
          expect(focusWordIds.has(targetId), `targetId invalid ${targetId} în ${topic.id}/${ex.id}`).toBe(true);
        }
      }
    }
  });
});
