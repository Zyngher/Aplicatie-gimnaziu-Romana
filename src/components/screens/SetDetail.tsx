import { getSetById } from '../../lib/content-loader';
import { stageLabels } from '../../lib/labels';
import { useNavigation } from '../../lib/navigation';
import { buildProgressKey, loadProgress, getItemProgress, getCompletedExerciseIds } from '../../lib/progress';
import { HomeButton } from '../HomeButton';
import styles from './SetDetail.module.css';

const UNIT_ID = 'ortograme';

export function SetDetail() {
  const navigation = useNavigation();
  const screen = navigation.current;
  if (screen.name !== 'setDetail') return null;
  const set = getSetById(screen.setId);
  const progressKey = buildProgressKey(UNIT_ID, set.id);
  const itemProgress = getItemProgress(loadProgress(), progressKey);
  const completedIds = getCompletedExerciseIds(itemProgress);

  return (
    <div className={styles.screen}>
      <button type="button" className={styles.backButton} onClick={() => navigation.pop()}>
        ← Înapoi
      </button>
      <HomeButton />
      <h1 className={styles.title}>{set.title}</h1>
      <div className={styles.columns}>
        <div>
          <h2 className={styles.sectionHeading}>Exerciții</h2>
          <ol className={styles.exerciseList}>
            {set.exercises.map((exercise, index) => (
              <li key={exercise.id}>
                <button
                  type="button"
                  className={styles.exerciseButton}
                  onClick={() => navigation.push({ name: 'exercise', setId: set.id, exerciseIndex: index })}
                >
                  {stageLabels[exercise.stage]} — {exercise.prompt}
                  {completedIds.has(exercise.id) && (
                    <>
                      <span className={styles.completedMark} aria-hidden="true">✓</span>
                      <span className="sr-only"> (completat)</span>
                    </>
                  )}
                </button>
              </li>
            ))}
          </ol>
        </div>
        <div>
          <h2 className={styles.rulesHeading}>Ce trebuie să știi</h2>
          {set.pairs.map((pair) => (
            <section key={pair.id} className={styles.pair}>
              <h3 className={styles.pairTitle}>
                {pair.formA} / {pair.formB}
              </h3>
              <p className={styles.explanation}>{pair.explanation}</p>
              <ul className={styles.examples}>
                {pair.contrastExamples.map((example) => (
                  <li key={example} className={styles.example}>
                    {example}
                  </li>
                ))}
              </ul>
            </section>
          ))}
        </div>
      </div>
    </div>
  );
}
