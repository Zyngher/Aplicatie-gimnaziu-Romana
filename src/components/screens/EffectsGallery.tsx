import { useState } from 'react';
import { getStickerCollection } from '../../lib/stickerCollection';
import { getStickerEffect } from '../../lib/stickerEffects';
import { LongPressEmoteOverlay } from '../LongPressEmoteOverlay';
import { StickerEffectStage } from '../StickerEffectStage';
import styles from './EffectsGallery.module.css';

type GalleryMode = 'grid' | 'focus';

export function EffectsGallery() {
  const collection = getStickerCollection();
  const allIds = collection.map((item) => item.character.id);

  const [mode, setMode] = useState<GalleryMode>('grid');
  const [globalReplayKey, setGlobalReplayKey] = useState(0);
  const [focusId, setFocusId] = useState<string>(collection[0]?.character.id ?? 'char-frogo-gnom');
  const [focusReplayKey, setFocusReplayKey] = useState(0);

  const focusItem =
    collection.find((item) => item.character.id === focusId) ?? collection[0] ?? null;

  return (
    <div className={styles.screen}>
      <div className={styles.topBar}>
        <nav className={styles.navLinks} aria-label="Pagini de previzualizare">
          <a className={styles.navLink} href="/">
            ← Aplicație
          </a>
          <a className={styles.navLink} href="/?demo=set1">
            Mod demo (9/9)
          </a>
          <a className={styles.navLink} href="/?preview=animatii">
            Atelier animații
          </a>
          <a className={styles.navLink} href="/?preview=rezumat">
            Prezentare lucrări
          </a>
        </nav>
        <span className={styles.devPill}>Verificare efecte unice · Mod dev</span>
      </div>

      <h1 className={styles.title}>Efecte de lumină și animații unice (9 / 9)</h1>
      <p className={styles.subtitle}>
        Fiecare sticker are acum propria aură de lumină, particule tematice și mișcare distinctă — atât la finalul setului, cât și când îl lansezi ca emote prin apăsare lungă pe ecran.
      </p>

      <div className={styles.controlsBar}>
        <div className={styles.modeToggle} role="group" aria-label="Mod vizualizare">
          <button
            type="button"
            aria-pressed={mode === 'grid'}
            className={mode === 'grid' ? styles.modeBtnActive : styles.modeBtn}
            onClick={() => setMode('grid')}
          >
            Grilă (toate 9)
          </button>
          <button
            type="button"
            aria-pressed={mode === 'focus'}
            className={mode === 'focus' ? styles.modeBtnActive : styles.modeBtn}
            onClick={() => setMode('focus')}
          >
            Mod Focus (1-câte-1 mare)
          </button>
        </div>

        <button
          type="button"
          className={styles.replayAllBtn}
          onClick={() => {
            if (mode === 'grid') {
              setGlobalReplayKey((k) => k + 1);
            } else {
              setFocusReplayKey((k) => k + 1);
            }
          }}
        >
          {mode === 'grid' ? 'Reia toate cele 9 animații' : 'Reia efectul'}
        </button>
      </div>

      {mode === 'grid' ? (
        <div className={styles.grid}>
          {collection.map((item, idx) => {
            const effect = getStickerEffect(item.character.id);
            return (
              <article key={item.character.id} className={styles.gridItem}>
                <div className={styles.itemTop}>
                  <span className={styles.setBadge}>Setul {idx + 1}</span>
                  <h2 className={styles.itemName}>{item.character.name}</h2>
                  <p className={styles.effectName}>{effect.effectTitle}</p>
                </div>

                <StickerEffectStage
                  character={item.character}
                  size="card"
                  replayKey={globalReplayKey}
                  interactive
                  ariaLabel={`Reia animația pentru ${item.character.name}`}
                />

                <dl className={styles.specList}>
                  <div className={styles.specRow}>
                    <dt>Lumină:</dt>
                    <dd>{effect.lightSummary}</dd>
                  </div>
                  <div className={styles.specRow}>
                    <dt>Mișcare:</dt>
                    <dd>{effect.motionSummary}</dd>
                  </div>
                </dl>
              </article>
            );
          })}
        </div>
      ) : (
        focusItem && (
          <div className={styles.focusWrap}>
            <div className={styles.focusPicker} role="group" aria-label="Alege personajul pentru inspectare">
              {collection.map((item) => {
                const isSelected = item.character.id === focusItem.character.id;
                return (
                  <button
                    key={item.character.id}
                    type="button"
                    aria-pressed={isSelected}
                    className={isSelected ? styles.focusPillActive : styles.focusPill}
                    onClick={() => {
                      setFocusId(item.character.id);
                      setFocusReplayKey((k) => k + 1);
                    }}
                  >
                    <img
                      className={styles.focusThumb}
                      src={item.character.celebrationAsset ?? item.character.avatarAsset}
                      alt=""
                      aria-hidden="true"
                    />
                    <span>{item.character.name}</span>
                  </button>
                );
              })}
            </div>

            {(() => {
              const activeEffect = getStickerEffect(focusItem.character.id);
              return (
                <div className={styles.focusStageWrap}>
                  <span className={styles.focusBadge}>{activeEffect.effectTitle}</span>
                  <StickerEffectStage
                    character={focusItem.character}
                    size="hero"
                    replayKey={focusReplayKey}
                    interactive
                    ariaLabel={`Reia animația pentru ${focusItem.character.name}`}
                  />
                  <h2 className={styles.focusTitle}>{focusItem.character.name}</h2>
                  <p className={styles.focusTagline}>„{focusItem.character.tagline}”</p>
                  <div className={styles.focusSpecs}>
                    <div className={styles.focusSpecCard}>
                      <strong>Efect de lumină</strong>
                      <p>{activeEffect.lightSummary}</p>
                    </div>
                    <div className={styles.focusSpecCard}>
                      <strong>Animație proprie</strong>
                      <p>{activeEffect.motionSummary}</p>
                    </div>
                  </div>
                  <p className={styles.focusHint}>
                    Apasă pe sticker pentru reluare · Click scurt pe spațiul liber pentru ultimul emote · Ține apăsat (~0,5s) pentru roata de emote-uri!
                  </p>
                </div>
              );
            })()}
          </div>
        )
      )}

      <LongPressEmoteOverlay unlockedOverrideIds={allIds} />
    </div>
  );
}
