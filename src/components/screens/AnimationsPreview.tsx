import { useState, type CSSProperties } from 'react';
import { getStickerCollection } from '../../lib/stickerCollection';
import { getStickerEffect } from '../../lib/stickerEffects';
import { LongPressEmoteOverlay } from '../LongPressEmoteOverlay';
import { StickerEffectStage } from '../StickerEffectStage';
import setStyles from './SetComplete.module.css';
import exStyles from './ExerciseScreen.module.css';
import homeStyles from './Home.module.css';
import styles from './AnimationsPreview.module.css';

type CSSVars = CSSProperties & Record<`--${string}`, string>;

type EmoteSimulationMode = 'none' | 'three' | 'all';

export function AnimationsPreview() {
  const collection = getStickerCollection();
  const characters = collection.map((item) => item.character);
  const allIds = characters.map((c) => c.id);
  const simulationIds: Record<EmoteSimulationMode, readonly string[]> = {
    none: [],
    three: allIds.slice(0, 3),
    all: allIds,
  };

  const [selectedCharId, setSelectedCharId] = useState<string>(characters[0]?.id ?? 'char-frogo-gnom');
  const [showcaseKey, setShowcaseKey] = useState(0);
  const [reactionKey, setReactionKey] = useState(0);
  const [traySelectedId, setTraySelectedId] = useState<string | null>(
    characters[0]?.id ?? 'char-frogo-gnom',
  );
  const [jumpCount, setJumpCount] = useState(0);
  const [emoteSimMode, setEmoteSimMode] = useState<EmoteSimulationMode>('all');

  const activeCharacter =
    characters.find((c) => c.id === selectedCharId) ?? characters[0];

  if (!activeCharacter) {
    return (
      <div className={styles.screen}>
        <p>Nu s-au găsit personaje de previzualizat.</p>
      </div>
    );
  }

  const demoUnlockedCount =
    emoteSimMode === 'none'
      ? 0
      : emoteSimMode === 'three'
        ? Math.min(3, collection.length)
        : collection.length;
  const trayItems = collection.map((entry, index) => ({
    char: entry.character,
    unlocked: index < demoUnlockedCount,
    percent: index < demoUnlockedCount ? 100 : 60,
    setTitle: entry.setTitle,
  }));
  const demoProgressPct =
    trayItems.length > 0 ? Math.round((demoUnlockedCount / trayItems.length) * 100) : 0;
  const nextLockedDemo = trayItems.find((item) => !item.unlocked) ?? null;
  const selectedTrayItem = trayItems.find((item) => item.char.id === traySelectedId) ?? null;
  const activeEffect = getStickerEffect(activeCharacter.id);

  return (
    <div className={styles.screen}>
      <div className={styles.topBar}>
        <a className={styles.backLink} href="/">
          ← Înapoi la aplicație
        </a>
        <a className={styles.backLink} href="/?demo=set1">
          Testează în aplicația reală →
        </a>
        <a className={styles.backLink} href="/?preview=efecte">
          Compară toate 9 efectele →
        </a>
        <span className={styles.devPill}>Previzualizare dev (fără salvare progres)</span>
      </div>

      <h1 className={styles.title}>Previzualizare animații stickere</h1>
      <p className={styles.subtitle}>
        Animațiile stau acum liber direct pe foaia de caiet, fără chenar. Alege personajul sau testează orice efect mai jos.
      </p>

      <div className={styles.longPressHint}>
        <p className={styles.longPressText}>
          <strong>Emote-uri (click scurt sau apăsare lungă):</strong> Click scurt pe spațiul liber lansează ultimul emote selectat; ține apăsat (~0,5s) ca să alegi altul din roată:
        </p>
        <div className={styles.simToggle} role="group" aria-label="Simulare emote-uri câștigate">
          <button
            type="button"
            aria-pressed={emoteSimMode === 'none'}
            className={emoteSimMode === 'none' ? styles.simBtnActive : styles.simBtn}
            onClick={() => setEmoteSimMode('none')}
          >
            0 câștigate (elev nou)
          </button>
          <button
            type="button"
            aria-pressed={emoteSimMode === 'three'}
            className={emoteSimMode === 'three' ? styles.simBtnActive : styles.simBtn}
            onClick={() => setEmoteSimMode('three')}
          >
            3 câștigate
          </button>
          <button
            type="button"
            aria-pressed={emoteSimMode === 'all'}
            className={emoteSimMode === 'all' ? styles.simBtnActive : styles.simBtn}
            onClick={() => setEmoteSimMode('all')}
          >
            Toate {trayItems.length} câștigate
          </button>
        </div>
      </div>

      <div className={styles.characterSwitcher} role="group" aria-label="Alege personajul">
        {characters.map((char) => {
          const isCurrent = char.id === activeCharacter.id;
          return (
            <button
              key={char.id}
              type="button"
              aria-pressed={isCurrent}
              className={isCurrent ? styles.charButtonActive : styles.charButton}
              onClick={() => {
                setSelectedCharId(char.id);
                setShowcaseKey((k) => k + 1);
                setReactionKey((k) => k + 1);
              }}
            >
              <img
                className={styles.charThumb}
                src={char.celebrationAsset ?? char.avatarAsset}
                alt=""
                aria-hidden="true"
              />
              <span>{char.name}</span>
            </button>
          );
        })}
      </div>

      <section className={styles.previewSectionHero} aria-labelledby="sec-complete-100">
        <div className={styles.sectionHeader}>
          <div>
            <h2 id="sec-complete-100" className={styles.sectionTitle}>
              1. Final de set (100% — {activeEffect.effectTitle})
            </h2>
            <p className={styles.sectionDesc}>
              {activeEffect.lightSummary} · {activeEffect.motionSummary}.
            </p>
          </div>
          <button
            type="button"
            className={styles.replayButton}
            onClick={() => {
              setShowcaseKey((k) => k + 1);
            }}
          >
            Reia animația (efect + ștampilă)
          </button>
        </div>

        <div key={showcaseKey} className={styles.stageCenter}>
          <section
            className={setStyles.stickerShowcase}
            style={{ '--sticker-theme': activeCharacter.themeColorHex } as CSSVars}
            aria-label="Recompensa ta"
          >
            <span className={setStyles.unlockBadge}>★ Sticker nou deblocat! ★</span>
            <StickerEffectStage
              character={activeCharacter}
              size="hero"
              replayKey={showcaseKey}
              interactive
              ariaLabel={`Sărbătorește din nou cu ${activeCharacter.name}`}
            />

            <p className={setStyles.stickerUnlockText}>
              Ai deblocat stickerul: <strong>{activeCharacter.name}</strong>!
            </p>
            <p className={setStyles.stickerTagline}>„{activeCharacter.tagline}”</p>
            <p className={setStyles.tapHint}>
              Apasă pe sticker pentru încă o săritură · Ține apăsat pe ecran pentru emote-uri!
            </p>

            <div className={setStyles.collectionStrip}>
              <div className={setStyles.collectionHeader}>
                <span>
                  Colecția ta: <strong>{demoUnlockedCount} / {trayItems.length}</strong> stickere
                </span>
              </div>
              <div className={setStyles.collectionBarTrack} aria-hidden="true">
                <div className={setStyles.collectionBarFill} style={{ width: `${demoProgressPct}%` }} />
              </div>
              <div className={setStyles.miniStickerRow} aria-hidden="true">
                {trayItems.map((item) => (
                  <span
                    key={item.char.id}
                    className={
                      item.unlocked ? setStyles.miniStickerUnlocked : setStyles.miniStickerLocked
                    }
                  >
                    <img
                      className={setStyles.miniStickerImg}
                      src={
                        item.unlocked
                          ? (item.char.celebrationAsset ?? item.char.avatarAsset)
                          : item.char.avatarAsset
                      }
                      alt=""
                    />
                  </span>
                ))}
              </div>
              <p className={setStyles.collectionNext}>
                {nextLockedDemo
                  ? `Următorul sticker: ${nextLockedDemo.char.name} (setul „${nextLockedDemo.setTitle}”)`
                  : 'Super! Ai colecționat toate stickerele disponibile!'}
              </p>
            </div>
          </section>

          <div className={setStyles.stamp}>Bravo!</div>
        </div>
      </section>

      <section className={styles.previewSection} aria-labelledby="sec-complete-teaser">
        <div className={styles.sectionHeader}>
          <div>
            <h2 id="sec-complete-teaser" className={styles.sectionTitle}>
              2. Final de set (Sub 100% — Teaser motivant)
            </h2>
            <p className={styles.sectionDesc}>
              Cum vede elevul premiul când mai are puțin până la 100%.
            </p>
          </div>
        </div>

        <section className={setStyles.stickerTeaser} aria-label="Sticker de deblocat">
          <div className={setStyles.teaserAvatarWrap}>
            <img
              className={setStyles.teaserImg}
              src={activeCharacter.avatarAsset}
              alt=""
              aria-hidden="true"
            />
          </div>
          <div className={setStyles.teaserBody}>
            <p className={setStyles.teaserTitle}>
              Ești aproape! Ajungi la 100% în acest set ca să îl câștigi pe{' '}
              <strong>{activeCharacter.name}</strong>.
            </p>
            <div className={setStyles.collectionBarTrack} aria-hidden="true">
              <div className={setStyles.collectionBarFill} style={{ width: '60%' }} />
            </div>
          </div>
        </section>
      </section>

      <section className={styles.previewSection} aria-labelledby="sec-reaction">
        <div className={styles.sectionHeader}>
          <div>
            <h2 id="sec-reaction" className={styles.sectionTitle}>
              3. Reacție la răspuns corect (în timpul exercițiilor)
            </h2>
            <p className={styles.sectionDesc}>
              Salt elastic cu 4 scântei colorate + indiciul de dinaintea dezvăluirii finale.
            </p>
          </div>
          <button
            type="button"
            className={styles.replayButton}
            onClick={() => setReactionKey((k) => k + 1)}
          >
            Declanșează „Corect!”
          </button>
        </div>

        <div key={reactionKey} className={styles.reactionBox}>
          <p className={exStyles.feedbackCorrect}>
            Corect!
            <span className={exStyles.reactionWrap} aria-hidden="true">
              <span className={`${exStyles.reactionSparkle} ${exStyles.sparkleTopLeft}`} />
              <span className={`${exStyles.reactionSparkle} ${exStyles.sparkleTopRight}`} />
              <span className={`${exStyles.reactionSparkle} ${exStyles.sparkleBottomLeft}`} />
              <span className={`${exStyles.reactionSparkle} ${exStyles.sparkleBottomRight}`} />
              <img
                className={exStyles.reactionSticker}
                src={activeCharacter.celebrationAsset ?? activeCharacter.avatarAsset}
                alt=""
                aria-hidden="true"
              />
            </span>
          </p>
          <p className={exStyles.lastStepHint}>
            Ultimul exercițiu — apasă Continuă ca să-l vezi pe {activeCharacter.name}!
          </p>
        </div>
      </section>

      <section className={styles.previewSection} aria-labelledby="sec-home-tray">
        <div className={styles.sectionHeader}>
          <div>
            <h2 id="sec-home-tray" className={styles.sectionTitle}>
              4. Raftul interactiv „Stickerele tale” (pagina principală)
            </h2>
            <p className={styles.sectionDesc}>
              Apasă pe stickere ({demoUnlockedCount} deblocate cu ecuson „Nou!”, {trayItems.length - demoUnlockedCount} blocate) ca să vezi săritura și mesajul.
            </p>
          </div>
        </div>

        <section className={homeStyles.stickerTray} aria-label="Stickerele tale">
          <div className={homeStyles.stickerTrayHeader}>
            <p className={homeStyles.stickerTrayTitle}>
              Stickerele tale ({demoUnlockedCount} / {trayItems.length})
            </p>
            <div className={homeStyles.trayBarTrack} aria-hidden="true">
              <div className={homeStyles.trayBarFill} style={{ width: `${demoProgressPct}%` }} />
            </div>
          </div>
          <div className={homeStyles.stickerList}>
            {trayItems.map((item) => {
              const isSelected = traySelectedId === item.char.id;
              const isRecent = item.unlocked && item.char.id === characters[0]?.id;
              return (
                <button
                  key={item.char.id}
                  type="button"
                  aria-pressed={isSelected}
                  className={item.unlocked ? homeStyles.stickerBadge : homeStyles.stickerBadgeLocked}
                  onClick={() => {
                    setTraySelectedId(item.char.id);
                    setJumpCount((c) => c + 1);
                  }}
                >
                  <img
                    key={isSelected ? `${item.char.id}-${jumpCount}` : item.char.id}
                    className={
                      isSelected && item.unlocked
                        ? `${homeStyles.stickerImg} ${homeStyles.stickerImgJumping}`
                        : homeStyles.stickerImg
                    }
                    src={
                      item.unlocked
                        ? (item.char.celebrationAsset ?? item.char.avatarAsset)
                        : item.char.avatarAsset
                    }
                    alt=""
                    aria-hidden="true"
                  />
                  <span className={homeStyles.stickerName}>{item.char.name}</span>
                  {item.unlocked && (
                    <span className={homeStyles.stickerStar} aria-hidden="true">
                      ★
                    </span>
                  )}
                  {isRecent && <span className={homeStyles.newPill}>Nou!</span>}
                </button>
              );
            })}
          </div>
          {selectedTrayItem && (
            <p className={homeStyles.stickerFeedback} role="status">
              {selectedTrayItem.unlocked ? (
                <>
                  <strong>{selectedTrayItem.char.name}</strong>: „{selectedTrayItem.char.tagline}”
                </>
              ) : (
                <>
                  Termină 100% setul „{selectedTrayItem.setTitle}” ({selectedTrayItem.percent}% acum) ca să
                  deblochezi stickerul <strong>{selectedTrayItem.char.name}</strong>!
                </>
              )}
            </p>
          )}
        </section>
      </section>

      <LongPressEmoteOverlay unlockedOverrideIds={simulationIds[emoteSimMode]} />
    </div>
  );
}
