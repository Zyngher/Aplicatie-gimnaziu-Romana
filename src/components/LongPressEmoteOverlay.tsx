import { useCallback, useEffect, useRef, useState, type CSSProperties } from 'react';
import { useAuth } from '../lib/authContext';
import { subscribeProgressChanges } from '../lib/progress';
import {
  getEmoteWheelItems,
  hasSeenEmoteTip,
  markEmoteTipSeen,
  resolveQuickEmote,
  saveLastSelectedEmoteId,
  type EmoteWheelItem,
} from '../lib/stickerCollection';
import { LockIcon, SparkleIcon } from './NotebookIcons';
import { StickerEffectStage } from './StickerEffectStage';
import styles from './LongPressEmoteOverlay.module.css';

type CSSVars = CSSProperties & Record<`--${string}`, string>;

export interface LongPressEmoteOverlayProps {
  unlockedOverrideIds?: readonly string[];
}

const LONG_PRESS_MS = 480;
const QUICK_SPAWN_WINDOW_MS = 1000;
const HOLD_RING_DELAY_MS = 150;
const MOVE_CANCEL_PX = 12;
const FLOATING_DURATION_MS = 2400;

const INTERACTIVE_SELECTOR =
  'button, a, input, textarea, select, label, [role="button"], [role="dialog"], [contenteditable="true"], [data-emote-ignore="true"], [data-emote-coach="true"]';

interface Point {
  x: number;
  y: number;
}

interface PickerState extends Point {
  items: EmoteWheelItem[];
  hintAbove: boolean;
}

interface FloatingEmote {
  id: number;
  emote: EmoteWheelItem;
  x: number;
  y: number;
}

interface PendingPress {
  startX: number;
  startY: number;
  pointerId: number;
  holdTimer: number | null;
  openTimer: number | null;
  openedDuringPress: boolean;
  startedOnTarget: boolean;
}

function clampWheelCenter(x: number, y: number): Point & { hintAbove: boolean } {
  const vw = window.innerWidth || 360;
  const vh = window.innerHeight || 640;
  const baseMargin = vw < 420 ? 124 : 148;
  const marginX = Math.min(baseMargin, Math.max(24, Math.floor(vw / 2) - 8));
  const marginY = Math.min(baseMargin, Math.max(24, Math.floor(vh / 2) - 8));
  const cx = Math.min(Math.max(x, marginX), Math.max(marginX, vw - marginX));
  const cy = Math.min(Math.max(y, marginY), Math.max(marginY, vh - marginY));
  return {
    x: cx,
    y: cy,
    hintAbove: cy > vh - 225,
  };
}

export function LongPressEmoteOverlay({ unlockedOverrideIds }: LongPressEmoteOverlayProps) {
  const { progressVersion } = useAuth();
  const [progressTick, setProgressTick] = useState(0);
  const [tipSeen, setTipSeen] = useState<boolean>(() => hasSeenEmoteTip());
  const [targetStage, setTargetStage] = useState<'initial' | 'hintHold'>('initial');
  const [holdIndicator, setHoldIndicator] = useState<Point | null>(null);
  const [picker, setPicker] = useState<PickerState | null>(null);
  const [lockedHint, setLockedHint] = useState<string | null>(null);
  const [floatingEmotes, setFloatingEmotes] = useState<FloatingEmote[]>([]);

  void progressVersion;
  void progressTick;
  const wheelItems = getEmoteWheelItems(unlockedOverrideIds);
  const unlockedCount = wheelItems.filter((item) => item.unlocked).length;
  const totalCount = wheelItems.length;

  useEffect(() => {
    return subscribeProgressChanges(() => {
      setProgressTick((tick) => tick + 1);
    });
  }, []);

  const dismissTip = useCallback(() => {
    markEmoteTipSeen();
    setTipSeen(true);
  }, []);

  const openWheelAtCenter = useCallback(() => {
    const pos = clampWheelCenter((window.innerWidth || 360) / 2, (window.innerHeight || 640) / 2);
    const items = getEmoteWheelItems(unlockedOverrideIds);
    dismissTip();
    setHoldIndicator(null);
    setLockedHint(null);
    setPicker({ x: pos.x, y: pos.y, hintAbove: pos.hintAbove, items });
  }, [dismissTip, unlockedOverrideIds]);

  const pickerRef = useRef<PickerState | null>(null);
  const pendingRef = useRef<PendingPress | null>(null);
  const emoteSeqRef = useRef(0);
  const quickSpawnUntilRef = useRef<number>(0);
  const cleanupTimersRef = useRef<Set<number>>(new Set());

  useEffect(() => {
    pickerRef.current = picker;
  }, [picker]);

  const clearPendingTimers = useCallback((pending: PendingPress | null) => {
    if (!pending) return;
    if (pending.holdTimer !== null) window.clearTimeout(pending.holdTimer);
    if (pending.openTimer !== null) window.clearTimeout(pending.openTimer);
  }, []);

  const closePicker = useCallback(() => {
    quickSpawnUntilRef.current = 0;
    setPicker(null);
    setLockedHint(null);
  }, []);

  const launchEmote = useCallback(
    (emote: EmoteWheelItem, x: number, y: number, startSpawnWindow = false) => {
      const id = ++emoteSeqRef.current;
      saveLastSelectedEmoteId(emote.id);
      if (startSpawnWindow) {
        quickSpawnUntilRef.current = Date.now() + QUICK_SPAWN_WINDOW_MS;
      }
      setFloatingEmotes((prev) => [...prev, { id, emote, x, y }]);
      setPicker(null);
      setLockedHint(null);

      const timerId = window.setTimeout(() => {
        cleanupTimersRef.current.delete(timerId);
        setFloatingEmotes((prev) => prev.filter((item) => item.id !== id));
      }, FLOATING_DURATION_MS);
      cleanupTimersRef.current.add(timerId);
    },
    [],
  );

  const selectEmote = useCallback(
    (emote: EmoteWheelItem, x: number, y: number) => {
      if (!emote.unlocked) {
        setLockedHint(emote.unlockHint);
        return;
      }
      launchEmote(emote, x, y, true);
    },
    [launchEmote],
  );

  useEffect(() => {
    const timers = cleanupTimersRef.current;

    function handlePointerDown(event: PointerEvent) {
      if (event.pointerType === 'mouse' && event.button !== 0) return;
      if (pickerRef.current !== null) return;

      const target = event.target instanceof Element ? event.target : null;
      const onTarget = Boolean(target?.closest('[data-emote-target="true"]'));
      if (!onTarget && target?.closest(INTERACTIVE_SELECTOR)) return;

      clearPendingTimers(pendingRef.current);

      const startX = event.clientX;
      const startY = event.clientY;
      const pending: PendingPress = {
        startX,
        startY,
        pointerId: event.pointerId,
        holdTimer: null,
        openTimer: null,
        openedDuringPress: false,
        startedOnTarget: onTarget,
      };
      pendingRef.current = pending;

      pending.holdTimer = window.setTimeout(() => {
        if (pendingRef.current === pending) {
          setHoldIndicator({ x: startX, y: startY });
        }
      }, HOLD_RING_DELAY_MS);

      pending.openTimer = window.setTimeout(() => {
        if (pendingRef.current !== pending) return;
        pending.openedDuringPress = true;
        const pos = clampWheelCenter(startX, startY);
        const items = getEmoteWheelItems(unlockedOverrideIds);
        markEmoteTipSeen();
        setTipSeen(true);
        setHoldIndicator(null);
        setLockedHint(null);
        setPicker({ x: pos.x, y: pos.y, hintAbove: pos.hintAbove, items });
        try {
          navigator.vibrate?.(18);
        } catch {
          // Vibration API optional on desktop / restricted browsers.
        }
      }, LONG_PRESS_MS);
    }

    function handlePointerMove(event: PointerEvent) {
      const pending = pendingRef.current;
      if (!pending || event.pointerId !== pending.pointerId || pending.openedDuringPress) return;

      const distance = Math.hypot(event.clientX - pending.startX, event.clientY - pending.startY);
      if (distance > MOVE_CANCEL_PX) {
        clearPendingTimers(pending);
        pendingRef.current = null;
        setHoldIndicator(null);
      }
    }

    function finishPointer(event: PointerEvent, allowSelect: boolean) {
      const pending = pendingRef.current;
      if (!pending || event.pointerId !== pending.pointerId) return;

      const openedNow = pending.openedDuringPress;
      clearPendingTimers(pending);
      pendingRef.current = null;
      setHoldIndicator(null);

      if (!allowSelect) return;

      if (!openedNow) {
        if (Date.now() <= quickSpawnUntilRef.current) {
          const quickEmote = resolveQuickEmote(unlockedOverrideIds);
          if (quickEmote) {
            launchEmote(quickEmote, event.clientX, event.clientY, false);
          }
          return;
        }
        if (pending.startedOnTarget) {
          setTargetStage('hintHold');
        }
        return;
      }

      if (typeof document.elementFromPoint === 'function') {
        const hit = document
          .elementFromPoint(event.clientX, event.clientY)
          ?.closest<HTMLElement>('[data-emote-id]');
        const emoteId = hit?.dataset.emoteId;
        if (emoteId) {
          const currentPicker = pickerRef.current;
          const found = currentPicker?.items.find((item) => item.id === emoteId);
          if (found) {
            selectEmote(found, currentPicker?.x ?? event.clientX, currentPicker?.y ?? event.clientY);
          }
        }
      }
    }

    function handlePointerUp(event: PointerEvent) {
      finishPointer(event, true);
    }

    function handlePointerCancel(event: PointerEvent) {
      finishPointer(event, false);
    }

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        closePicker();
      }
    }

    function handleContextMenu(event: MouseEvent) {
      if (pickerRef.current !== null || pendingRef.current?.openedDuringPress) {
        event.preventDefault();
      }
    }

    window.addEventListener('pointerdown', handlePointerDown);
    window.addEventListener('pointermove', handlePointerMove);
    window.addEventListener('pointerup', handlePointerUp);
    window.addEventListener('pointercancel', handlePointerCancel);
    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('contextmenu', handleContextMenu);

    return () => {
      clearPendingTimers(pendingRef.current);
      pendingRef.current = null;
      for (const id of timers) {
        window.clearTimeout(id);
      }
      timers.clear();
      window.removeEventListener('pointerdown', handlePointerDown);
      window.removeEventListener('pointermove', handlePointerMove);
      window.removeEventListener('pointerup', handlePointerUp);
      window.removeEventListener('pointercancel', handlePointerCancel);
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('contextmenu', handleContextMenu);
    };
  }, [clearPendingTimers, closePicker, launchEmote, selectEmote, unlockedOverrideIds]);

  return (
    <div className={styles.overlayRoot}>
      {unlockedCount > 0 && !tipSeen && !picker && (
        <div className={styles.targetWrap}>
          <aside
            className={styles.targetBubble}
            data-emote-coach="true"
            aria-label="Cum folosești emoji-urile"
          >
            <button
              type="button"
              className={styles.bubbleClose}
              onClick={dismissTip}
              aria-label="Închide ghidul"
            >
              ×
            </button>
            <p className={styles.bubbleTitle}>
              {targetStage === 'initial' ? 'Încearcă emoji-urile!' : 'Ține apăsat puțin mai mult!'}
            </p>
            <p className={styles.bubbleText}>
              {targetStage === 'initial' ? (
                <>
                  <strong>Ține apăsat</strong> pe țintă (~0,5 sec) ca să deschizi roata și să alegi
                  un emoji!
                </>
              ) : (
                <>
                  Nu da drumul imediat — <strong>ține apăsat (~0,5 sec)</strong> pe țintă ca să
                  apară roata cu emoji-uri!
                </>
              )}
            </p>
          </aside>

          <div
            className={styles.targetHitbox}
            data-emote-target="true"
            role="button"
            tabIndex={0}
            aria-label="Țintă interactivă pentru emoji-uri: ține apăsat pentru a deschide roata cu emoji-uri"
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                openWheelAtCenter();
              }
            }}
          >
            <span className={styles.targetRipple} aria-hidden="true" />
            <svg
              className={styles.targetSvg}
              viewBox="0 0 64 64"
              aria-hidden="true"
              focusable="false"
            >
              <circle cx="32" cy="32" r="28" fill="#c23b33" />
              <circle cx="32" cy="32" r="20" fill="#fdfaf3" />
              <circle cx="32" cy="32" r="13" fill="#c23b33" />
              <circle cx="32" cy="32" r="6" fill="#f5cf5a" />
              <circle cx="32" cy="32" r="2.4" fill="#c23b33" />
              <line x1="32" y1="2" x2="32" y2="9" stroke="#241f1a" strokeWidth="2" strokeLinecap="round" />
              <line x1="32" y1="55" x2="32" y2="62" stroke="#241f1a" strokeWidth="2" strokeLinecap="round" />
              <line x1="2" y1="32" x2="9" y2="32" stroke="#241f1a" strokeWidth="2" strokeLinecap="round" />
              <line x1="55" y1="32" x2="62" y2="32" stroke="#241f1a" strokeWidth="2" strokeLinecap="round" />
            </svg>
          </div>
        </div>
      )}

      {unlockedCount > 0 && !picker && (
        <button
          type="button"
          className={styles.launcherPill}
          onClick={openWheelAtCenter}
          title="Deschide roata cu emoji-uri (sau ține apăsat oriunde pe spațiul liber)"
          aria-label={`Alege un emoji (${unlockedCount} din ${totalCount} deblocate)`}
        >
          <SparkleIcon size={16} className={styles.launcherSparkle} />
          <span>Emoji-uri</span>
          <span className={styles.launcherCount}>
            {unlockedCount}/{totalCount}
          </span>
        </button>
      )}

      {holdIndicator && (
        <span
          className={styles.holdIndicator}
          style={{ left: `${holdIndicator.x}px`, top: `${holdIndicator.y}px` }}
          aria-hidden="true"
        />
      )}

      {picker && (
        <>
          <div
            className={styles.backdrop}
            data-emote-ignore="true"
            onClick={closePicker}
            aria-hidden="true"
          />
          <div className={styles.wheel} role="dialog" aria-label="Alege un emote">
            <button
              type="button"
              className={styles.closeDot}
              style={{ left: `${picker.x}px`, top: `${picker.y}px` }}
              aria-label="Închide emote-urile"
              onClick={closePicker}
            >
              ×
            </button>
            {picker.items.map((emote, idx) => {
              const angle = -Math.PI / 2 + (idx * 2 * Math.PI) / picker.items.length;
              const ux = Math.cos(angle).toFixed(4);
              const uy = Math.sin(angle).toFixed(4);
              return (
                <button
                  key={emote.id}
                  type="button"
                  data-emote-id={emote.id}
                  className={emote.unlocked ? styles.wheelItem : styles.wheelItemLocked}
                  style={
                    {
                      '--cx': `${picker.x}px`,
                      '--cy': `${picker.y}px`,
                      '--ux': ux,
                      '--uy': uy,
                      '--pop-delay': `${idx * 35}ms`,
                    } as CSSVars
                  }
                  title={emote.unlocked ? emote.label : emote.unlockHint}
                  aria-label={
                    emote.unlocked
                      ? `Trimite emote ${emote.label}`
                      : `${emote.label} (blocat — ${emote.unlockHint})`
                  }
                  onClick={() => selectEmote(emote, picker.x, picker.y)}
                >
                  <img className={styles.wheelImg} src={emote.src} alt="" aria-hidden="true" />
                  {!emote.unlocked && (
                    <span className={styles.lockBadge} aria-hidden="true">
                      <LockIcon size={13} />
                    </span>
                  )}
                </button>
              );
            })}
            {lockedHint && (
              <p
                className={picker.hintAbove ? styles.lockedHintPillAbove : styles.lockedHintPill}
                style={{ left: `${picker.x}px`, top: `${picker.y}px` }}
                role="status"
              >
                {lockedHint}
              </p>
            )}
          </div>
        </>
      )}

      {floatingEmotes.map((item) => (
        <div
          key={item.id}
          className={styles.floatingEmote}
          style={{ left: `${item.x}px`, top: `${item.y}px` }}
          aria-hidden="true"
        >
          <StickerEffectStage character={item.emote.character} size="emote" decorative />
        </div>
      ))}
    </div>
  );
}
