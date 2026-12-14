import { useState, type CSSProperties } from 'react';
import { getStickerEffect } from '../lib/stickerEffects';
import type { GuideCharacter } from '../types/content';
import styles from './StickerEffectStage.module.css';

type CSSVars = CSSProperties & Record<`--${string}`, string>;

export interface StickerEffectStageProps {
  character: GuideCharacter;
  size?: 'hero' | 'card' | 'emote';
  replayKey?: number;
  interactive?: boolean;
  decorative?: boolean;
  ariaLabel?: string;
}

export function StickerEffectStage({
  character,
  size = 'hero',
  replayKey = 0,
  interactive = false,
  decorative = false,
  ariaLabel,
}: StickerEffectStageProps) {
  const [localReplay, setLocalReplay] = useState(0);
  const effect = getStickerEffect(character.id);
  const effectiveKey = `${replayKey}-${localReplay}`;

  const stageStyle = {
    '--glow-primary': effect.glowPrimary,
    '--glow-secondary': effect.glowSecondary,
  } as CSSVars;

  const sizeClass =
    size === 'card' ? styles.stageCard : size === 'emote' ? styles.stageEmote : styles.stageHero;
  const stageClass = `${styles.stage} ${sizeClass}`;
  const lightClass = `${styles.lightLayer} ${styles[`light_${effect.id}`]}`;
  const accentClass = `${styles.lightAccent} ${styles[`accent_${effect.id}`]}`;
  const motionClass = `${styles.stickerImg} ${styles[`motion_${effect.id}`]}`;
  const physicsClass = styles[`physics_${effect.physics}`];

  const inner = (
    <>
      <span className={lightClass} aria-hidden="true" />
      <span className={accentClass} aria-hidden="true" />
      <span key={effectiveKey} className={styles.particleLayer} aria-hidden="true">
        {effect.particles.map((particle, idx) => (
          <span
            key={idx}
            className={`${styles.particle} ${physicsClass} ${styles[`shape_${particle.shape}`]}`}
            style={
              {
                '--tx': particle.tx,
                '--ty': particle.ty,
                '--rot': particle.rot,
                '--delay': particle.delay,
                '--p-color': particle.color,
                '--p-scale': particle.scale,
              } as CSSVars
            }
          />
        ))}
      </span>
      {effect.id === 'dragon' ? (
        <span key={`rig-${effectiveKey}`} className={`${styles.dragonRig} ${styles.motion_dragon}`}>
          <img
            className={styles.stickerImg}
            src={character.celebrationAsset ?? character.avatarAsset}
            alt={decorative ? '' : character.name}
          />
          <svg
            className={styles.dragonBreath}
            viewBox="0 0 150 84"
            aria-hidden="true"
            focusable="false"
          >
            <path
              className={styles.flameOuter}
              fill="#e63b1c"
              d="M144 42 C128 32, 106 16, 78 18 C88 26, 62 10, 34 22 C44 30, 20 34, 14 42 C22 50, 44 54, 34 62 C62 74, 88 58, 78 66 C106 68, 128 52, 144 42 Z"
            />
            <path
              className={styles.flameMid}
              fill="#ff8c1a"
              d="M144 42 C130 34, 110 24, 86 27 C94 33, 66 22, 46 31 C52 37, 36 38, 34 42 C36 46, 52 47, 46 53 C66 62, 94 51, 86 57 C110 60, 130 50, 144 42 Z"
            />
            <path
              className={styles.flameCore}
              fill="#fff078"
              d="M144 42 C132 37, 116 32, 96 35 C100 39, 82 34, 68 42 C82 50, 100 45, 96 49 C116 52, 132 47, 144 42 Z"
            />
            <g className={styles.flameSparks}>
              <circle cx="24" cy="26" r="4.2" fill="#ffb703" />
              <circle cx="8" cy="43" r="3.6" fill="#ff5d1f" />
              <circle cx="26" cy="59" r="3.2" fill="#ffb703" />
            </g>
          </svg>
        </span>
      ) : (
        <img
          key={`img-${effectiveKey}`}
          className={motionClass}
          src={character.celebrationAsset ?? character.avatarAsset}
          alt={decorative ? '' : character.name}
        />
      )}
    </>
  );

  if (interactive) {
    return (
      <button
        type="button"
        className={`${stageClass} ${styles.stageInteractive}`}
        style={stageStyle}
        onClick={() => setLocalReplay((c) => c + 1)}
        aria-label={ariaLabel ?? `Reia animația pentru ${character.name}`}
      >
        {inner}
      </button>
    );
  }

  return (
    <div className={stageClass} style={stageStyle}>
      {inner}
    </div>
  );
}
