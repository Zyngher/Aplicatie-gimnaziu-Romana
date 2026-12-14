import { useEffect, type CSSProperties } from 'react';
import { getCharacterById, getSetById } from '../../lib/content-loader';
import { buildProgressKey, getSetProgressPercent } from '../../lib/progress';
import { getStickerCollection, markRecentlyUnlockedSticker } from '../../lib/stickerCollection';
import { useNavigation } from '../../lib/navigation';
import { HomeButton } from '../HomeButton';
import { MascotMoment } from '../MascotMoment';
import { MarkerButton } from '../MarkerButton';
import { StarIcon } from '../NotebookIcons';
import { StickerEffectStage } from '../StickerEffectStage';
import styles from './SetComplete.module.css';

const UNIT_ID = 'ortograme';

type CSSVars = CSSProperties & Record<`--${string}`, string>;

export function SetComplete() {
  const navigation = useNavigation();
  const screen = navigation.current;

  const isSetComplete = screen.name === 'setComplete';
  const set = isSetComplete ? getSetById(screen.setId) : null;
  const percent = set
    ? getSetProgressPercent(buildProgressKey(UNIT_ID, set.id), set.exercises.length)
    : 0;
  const character = set ? getCharacterById(set.characterId) : null;

  useEffect(() => {
    if (character && percent === 100) {
      markRecentlyUnlockedSticker(character.id);
    }
  }, [character, percent]);

  if (!isSetComplete || !set) return null;

  const stickers = getStickerCollection();
  const unlockedCount = stickers.filter((s) => s.unlocked).length;
  const nextLocked = stickers.find((s) => !s.unlocked) ?? null;
  const collectionPercent =
    stickers.length > 0 ? Math.round((unlockedCount / stickers.length) * 100) : 0;

  function handleBackToTraseu() {
    navigation.pop();
    navigation.pop();
  }

  return (
    <div className={styles.screen}>
      <HomeButton />
      <MascotMoment variant="sarbatorire" size="hero" />
      <h1 className={styles.title}>Ai terminat setul!</h1>
      <p className={styles.percent}>{percent}% completat</p>

      {character && percent === 100 && (
        <section
          className={styles.stickerShowcase}
          style={{ '--sticker-theme': character.themeColorHex } as CSSVars}
          aria-label="Recompensa ta"
        >
          <span className={styles.unlockBadge}>
            <StarIcon size={14} filled />
            <span>Sticker nou deblocat!</span>
            <StarIcon size={14} filled />
          </span>
          <StickerEffectStage
            character={character}
            size="hero"
            interactive
            ariaLabel={`Sărbătorește din nou cu ${character.name}`}
          />

          <p className={styles.stickerUnlockText}>
            Ai deblocat stickerul: <strong>{character.name}</strong>!
          </p>
          <p className={styles.stickerTagline}>„{character.tagline}”</p>
          <p className={styles.tapHint}>
            Apasă pe sticker pentru reluare · Ține apăsat pe spațiul liber (sau apasă „✨ Emoji-uri” din stânga-jos) ca să alegi un emoji!
          </p>

          {stickers.length > 0 && (
            <div className={styles.collectionStrip}>
              <div className={styles.collectionHeader}>
                <span>
                  Colecția ta: <strong>{unlockedCount} / {stickers.length}</strong> stickere
                </span>
              </div>
              <div className={styles.collectionBarTrack} aria-hidden="true">
                <div
                  className={styles.collectionBarFill}
                  style={{ width: `${collectionPercent}%` }}
                />
              </div>
              <div className={styles.miniStickerRow} aria-hidden="true">
                {stickers.map((s) => (
                  <span
                    key={s.setId}
                    className={s.unlocked ? styles.miniStickerUnlocked : styles.miniStickerLocked}
                  >
                    <img
                      className={styles.miniStickerImg}
                      src={s.unlocked ? (s.character.celebrationAsset ?? s.character.avatarAsset) : s.character.avatarAsset}
                      alt=""
                    />
                  </span>
                ))}
              </div>
              <p className={styles.collectionNext}>
                {nextLocked
                  ? `Următorul sticker: ${nextLocked.character.name} (setul „${nextLocked.setTitle}”)`
                  : 'Super! Ai colecționat toate stickerele disponibile!'}
              </p>
            </div>
          )}
        </section>
      )}

      {character && percent < 100 && (
        <section className={styles.stickerTeaser} aria-label="Sticker de deblocat">
          <div className={styles.teaserAvatarWrap}>
            <img
              className={styles.teaserImg}
              src={character.avatarAsset}
              alt=""
              aria-hidden="true"
            />
          </div>
          <div className={styles.teaserBody}>
            <p className={styles.teaserTitle}>
              Ești aproape! Ajungi la 100% în acest set ca să îl câștigi pe{' '}
              <strong>{character.name}</strong>.
            </p>
            <div className={styles.collectionBarTrack} aria-hidden="true">
              <div className={styles.collectionBarFill} style={{ width: `${percent}%` }} />
            </div>
          </div>
        </section>
      )}

      <div className={styles.stamp}>Bravo!</div>

      {!character && stickers.length > 0 && (
        <div className={styles.collectionHint}>
          <p className={styles.collectionHintTitle}>
            Colecția ta de stickere: <strong>{unlockedCount} / {stickers.length}</strong>
          </p>
          <div className={styles.miniStickerRow} aria-hidden="true">
            {stickers.map((s) => (
              <span
                key={s.setId}
                className={s.unlocked ? styles.miniStickerUnlocked : styles.miniStickerLocked}
              >
                <img
                  className={styles.miniStickerImg}
                  src={s.unlocked ? (s.character.celebrationAsset ?? s.character.avatarAsset) : s.character.avatarAsset}
                  alt=""
                />
              </span>
            ))}
          </div>
          {nextLocked && (
            <p className={styles.collectionNext}>
              Pont: termină 100% setul „{nextLocked.setTitle}” pentru {nextLocked.character.name}!
            </p>
          )}
        </div>
      )}

      <MarkerButton color="var(--marker-ortograme)" onClick={handleBackToTraseu}>
        Înapoi la traseu
      </MarkerButton>
    </div>
  );
}
