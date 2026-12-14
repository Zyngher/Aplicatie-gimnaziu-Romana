import { useState } from 'react';
import { getCharacterById, getSetById } from '../../lib/content-loader';
import { buildProgressKey, markExerciseCompleted, markOpenTextSelfCheck } from '../../lib/progress';
import { getCorrectAnswerText } from '../../lib/correctAnswer';
import { useNavigation } from '../../lib/navigation';
import { HomeButton } from '../HomeButton';
import { MarkerButton } from '../MarkerButton';
import { MascotMoment } from '../MascotMoment';
import { ExerciseRenderer } from '../exercises/ExerciseRenderer';
import styles from './ExerciseScreen.module.css';

const UNIT_ID = 'ortograme';

export function ExerciseScreen() {
  const navigation = useNavigation();
  const screen = navigation.current;
  const [feedback, setFeedback] = useState<'correct' | 'incorrect' | null>(null);
  const [attempt, setAttempt] = useState(0);

  if (screen.name !== 'exercise') return null;
  const set = getSetById(screen.setId);
  const exerciseIndex = screen.exerciseIndex;
  const exercise = set.exercises[exerciseIndex];
  const progressKey = buildProgressKey(UNIT_ID, set.id);

  function handleSubmit(ok: boolean) {
    if (exercise.responseMode === 'openText') {
      markOpenTextSelfCheck(progressKey, exercise.id, ok);
    } else if (ok) {
      markExerciseCompleted(progressKey, exercise.id);
    }
    setFeedback(ok ? 'correct' : 'incorrect');
  }

  function handleRetry() {
    setFeedback(null);
    setAttempt((a) => a + 1);
  }

  function handleContinue() {
    setFeedback(null);
    const nextIndex = exerciseIndex + 1;
    if (nextIndex < set.exercises.length) {
      navigation.replace({ name: 'exercise', setId: set.id, exerciseIndex: nextIndex });
    } else {
      navigation.replace({ name: 'setComplete', setId: set.id });
    }
  }

  const correctAnswerText = getCorrectAnswerText(exercise);
  const exerciseKey = `${exercise.id}-${attempt}`;
  const character = getCharacterById(set.characterId);
  const reactionStickerSrc = character ? (character.celebrationAsset ?? character.avatarAsset) : null;

  return (
    <div className={styles.screen}>
      <button type="button" className={styles.backButton} onClick={() => navigation.pop()}>
        ← Înapoi
      </button>
      <HomeButton />
      <div className={styles.exerciseLayout}>
        <div className={styles.mascotSlot}>
          <MascotMoment variant={feedback === 'correct' ? 'ras' : 'idle'} size="companion" />
        </div>
        <div className={styles.exerciseContent}>
          <p className={styles.progress}>
            Exercițiul {exerciseIndex + 1} din {set.exercises.length}
          </p>
          <ExerciseRenderer key={exerciseKey} exercise={exercise} onSubmit={handleSubmit} />
          {feedback !== null && (
            <div>
              <p className={feedback === 'correct' ? styles.feedbackCorrect : styles.feedbackIncorrect}>
                {feedback === 'correct'
                  ? 'Corect!'
                  : 'Nu-i nimic! Mai încearcă o dată, sau treci mai departe.'}
                {feedback === 'correct' && reactionStickerSrc && (
                  <span className={styles.reactionWrap} aria-hidden="true">
                    <span className={`${styles.reactionSparkle} ${styles.sparkleTopLeft}`} />
                    <span className={`${styles.reactionSparkle} ${styles.sparkleTopRight}`} />
                    <span className={`${styles.reactionSparkle} ${styles.sparkleBottomLeft}`} />
                    <span className={`${styles.reactionSparkle} ${styles.sparkleBottomRight}`} />
                    <img className={styles.reactionSticker} src={reactionStickerSrc} alt="" aria-hidden="true" />
                  </span>
                )}
              </p>
              {feedback === 'correct' && character && exerciseIndex === set.exercises.length - 1 && (
                <p className={styles.lastStepHint}>
                  Ultimul exercițiu — apasă Continuă ca să-l vezi pe {character.name}!
                </p>
              )}
              {feedback === 'incorrect' && correctAnswerText && (
                <p className={styles.correctAnswerHint}>{correctAnswerText}</p>
              )}
              {feedback === 'incorrect' && (
                <button type="button" className={styles.retryButton} onClick={handleRetry}>
                  Încearcă din nou
                </button>
              )}
              <MarkerButton
                color="var(--marker-ortograme)"
                className={styles.continueButton}
                onClick={handleContinue}
              >
                Continuă
              </MarkerButton>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
