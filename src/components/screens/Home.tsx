import { useState } from 'react';
import { useNavigation, type Screen } from '../../lib/navigation';
import { useAuth } from '../../lib/authContext';
import { getManifest } from '../../lib/content-loader';
import {
  getRecentlyUnlockedSticker,
  getStickerCollection,
  saveLastSelectedEmoteId,
} from '../../lib/stickerCollection';
import { countPhrase } from '../../lib/labels';
import { MascotMoment } from '../MascotMoment';
import {
  OpenBookIcon,
  PenNotebookIcon,
  StarIcon,
  SwapArrowsIcon,
  UserIcon,
} from '../NotebookIcons';
import styles from './Home.module.css';

interface UnitInfo {
  id: string;
  title: string;
  subtitle: string;
  active: boolean;
}

const UNITS: UnitInfo[] = [
  // Numarul vine din manifest — scris de mana, ramasese "20" dupa ce s-a adaugat set-21.
  { id: 'ortograme', title: 'Ortograme', subtitle: `${countPhrase(getManifest().sets.length, 'seturi')} de exersat`, active: true },
  {
    id: 'sinonime-antonime',
    title: 'Sinonime și Antonime',
    subtitle: 'Cuvinte cu înțeles asemănător sau opus',
    active: true,
  },
  { id: 'literatura', title: 'Literatură', subtitle: 'Texte și înțelegerea lor', active: false },
];

const UNIT_SCREENS: Record<string, Screen> = {
  ortograme: { name: 'ortogrameHome' },
  'sinonime-antonime': { name: 'sinonimeAntonimeHome' },
};

export function Home() {
  const navigation = useNavigation();
  const {
    user,
    activeProfile,
    isStudentSession,
    syncStatus,
    hasPendingGuestMerge,
    mergeGuestIntoActiveProfile,
    dismissGuestMerge,
    progressVersion,
  } = useAuth();
  void progressVersion;
  const [recentlyUnlockedId] = useState(() => getRecentlyUnlockedSticker());
  const [selectedStickerId, setSelectedStickerId] = useState<string | null>(null);
  const [jumpCount, setJumpCount] = useState(0);
  const stickers = getStickerCollection();
  const unlockedStickerCount = stickers.filter((s) => s.unlocked).length;
  const selectedSticker = stickers.find((s) => s.setId === selectedStickerId) ?? null;
  const stickerProgressPercent =
    stickers.length > 0 ? Math.round((unlockedStickerCount / stickers.length) * 100) : 0;

  const syncLabel =
    syncStatus === 'saving'
      ? 'Se salvează...'
      : syncStatus === 'error'
        ? 'Eroare la sincronizare'
        : 'Salvat în cloud';

  return (
    <div className={styles.screen}>
      <div className={styles.accountBar}>
        {activeProfile ? (
          <p className={styles.accountStatus}>
            Salut, <strong>{activeProfile.nickname}</strong>!{' '}
            <span className={styles.syncBadge}>• {syncLabel}</span>
          </p>
        ) : user ? (
          <p className={styles.accountStatus}>
            Cont conectat ({user.email ?? 'Cont adult'})
          </p>
        ) : (
          <p className={styles.accountStatus}>
            Mod vizitator (progres salvat doar pe acest dispozitiv)
          </p>
        )}
        <button
          type="button"
          className={styles.accountButton}
          onClick={() => navigation.push({ name: 'account' })}
        >
          <UserIcon size={16} />
          <span>
            {activeProfile
              ? isStudentSession
                ? 'Profilul meu'
                : 'Schimbă elevul'
              : user && !user.isAnonymous
                ? 'Alege elevul'
                : 'Intră / Salvează progresul'}
          </span>
        </button>
      </div>
      {hasPendingGuestMerge && activeProfile && (
        <div className={styles.mergeBanner} role="region" aria-label="Salvare progres vizitator">
          <p className={styles.mergeText}>
            Ai exerciții rezolvate ca vizitator pe acest dispozitiv. Vrei să le adaugi la profilul{' '}
            <strong>{activeProfile.nickname}</strong>?
          </p>
          <div className={styles.mergeActions}>
            <button
              type="button"
              className={styles.mergePrimary}
              onClick={() => {
                void mergeGuestIntoActiveProfile();
              }}
            >
              Salvează pe profil
            </button>
            <button
              type="button"
              className={styles.mergeSecondary}
              onClick={dismissGuestMerge}
            >
              Nu acum
            </button>
          </div>
        </div>
      )}
      <div className={styles.header}>
        <div>
          <h1 className={styles.title}>Dascăl în acțiune</h1>
          <p className={styles.subtitle}>Exersează limba română alături de personajele-ghid, în ritmul tău.</p>
        </div>
        <div className={styles.mascotSlot}>
          <MascotMoment variant="idle" size="companion" />
        </div>
      </div>
      <ul className={styles.unitList}>
        {UNITS.map((unit) => {
          const iconClass =
            unit.id === 'ortograme'
              ? styles.unitIconOrtograme
              : unit.id === 'sinonime-antonime'
                ? styles.unitIconSynAnt
                : styles.unitIconLiteratura;
          return (
            <li key={unit.id}>
              <button
                type="button"
                className={styles.unitButton}
                disabled={!unit.active}
                onClick={() => {
                  const target = UNIT_SCREENS[unit.id];
                  if (unit.active && target) navigation.push(target);
                }}
              >
                <span className={`${styles.unitIconWrap} ${iconClass}`} aria-hidden="true">
                  {unit.id === 'ortograme' ? (
                    <PenNotebookIcon size={22} />
                  ) : unit.id === 'sinonime-antonime' ? (
                    <SwapArrowsIcon size={22} />
                  ) : (
                    <OpenBookIcon size={22} />
                  )}
                </span>
                <span className={styles.unitBody}>
                  <span className={styles.unitTitle}>{unit.title}</span> — {unit.subtitle}
                  {!unit.active && <span className={styles.badge}> (În curând)</span>}
                </span>
              </button>
            </li>
          );
        })}
      </ul>
      {stickers.length > 0 && (
        <section className={styles.stickerTray} aria-label="Stickerele tale">
          <div className={styles.stickerTrayHeader}>
            <p className={styles.stickerTrayTitle}>
              Stickerele tale ({unlockedStickerCount} / {stickers.length})
            </p>
            <div className={styles.trayBarTrack} aria-hidden="true">
              <div
                className={styles.trayBarFill}
                style={{ width: `${stickerProgressPercent}%` }}
              />
            </div>
            <p className={styles.emoteGuide}>
              {unlockedStickerCount > 0
                ? 'Cum folosești emoji-urile: ține apăsat pe spațiul liber sau apasă ✨ Emoji-uri din stânga-jos ca să alegi un emoji.'
                : 'Termină un set 100% ca să câștigi primul sticker — apoi îl poți lansa ca emoji animat oriunde pe ecran!'}
            </p>
          </div>
          <div className={styles.stickerList}>
            {stickers.map((s) => {
              const isSelected = selectedStickerId === s.setId;
              const isRecent = s.unlocked && s.character.id === recentlyUnlockedId;
              return (
                <button
                  key={s.setId}
                  type="button"
                  aria-pressed={isSelected}
                  className={s.unlocked ? styles.stickerBadge : styles.stickerBadgeLocked}
                  title={
                    s.unlocked
                      ? `${s.character.name} — sticker deblocat!`
                      : `${s.character.name} — termină setul „${s.setTitle}” 100% pentru a debloca`
                  }
                  onClick={() => {
                    if (s.unlocked) {
                      saveLastSelectedEmoteId(s.character.id);
                    }
                    setSelectedStickerId(s.setId);
                    setJumpCount((c) => c + 1);
                  }}
                >
                  <img
                    key={isSelected ? `${s.setId}-${jumpCount}` : s.setId}
                    className={
                      isSelected && s.unlocked
                        ? `${styles.stickerImg} ${styles.stickerImgJumping}`
                        : styles.stickerImg
                    }
                    src={s.unlocked ? (s.character.celebrationAsset ?? s.character.avatarAsset) : s.character.avatarAsset}
                    alt=""
                    aria-hidden="true"
                  />
                  <span className={styles.stickerName}>{s.character.name}</span>
                  {s.unlocked && (
                    <span className={styles.stickerStar} aria-hidden="true">
                      <StarIcon size={12} filled />
                    </span>
                  )}
                  {isRecent && <span className={styles.newPill}>Nou!</span>}
                </button>
              );
            })}
          </div>
          {selectedSticker && (
            <p className={styles.stickerFeedback} role="status">
              {selectedSticker.unlocked ? (
                <>
                  <strong>{selectedSticker.character.name}</strong>: „{selectedSticker.character.tagline}”
                  {' · Îl poți lansa oricând din roata de emoji-uri (ține apăsat pe spațiul liber)!'}
                </>
              ) : (
                <>
                  Termină 100% setul „{selectedSticker.setTitle}” ({selectedSticker.percent}% acum) ca să
                  deblochezi stickerul <strong>{selectedSticker.character.name}</strong>!
                </>
              )}
            </p>
          )}
        </section>
      )}
    </div>
  );
}
