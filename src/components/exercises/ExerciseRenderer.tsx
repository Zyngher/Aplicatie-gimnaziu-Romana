import type { Exercise } from '../../types/exercise';
import { MultipleChoice } from './MultipleChoice';
import { FillBlank } from './FillBlank';
import { WordBank } from './WordBank';
import { Ordering } from './Ordering';
import { ErrorCorrection } from './ErrorCorrection';
import { OpenText } from './OpenText';

export interface ExerciseRendererProps {
  exercise: Exercise;
  onSubmit: (correct: boolean) => void;
}

/** Randează componenta de exercițiu corespunzătoare modului de răspuns. */
export function ExerciseRenderer({ exercise, onSubmit }: ExerciseRendererProps) {
  switch (exercise.responseMode) {
    case 'multipleChoice':
      return <MultipleChoice exercise={exercise} onSubmit={onSubmit} />;
    case 'fillBlank':
      return <FillBlank exercise={exercise} onSubmit={onSubmit} />;
    case 'wordBank':
      return <WordBank exercise={exercise} onSubmit={onSubmit} />;
    case 'ordering':
      return <Ordering exercise={exercise} onSubmit={onSubmit} />;
    case 'errorCorrection':
      return <ErrorCorrection exercise={exercise} onSubmit={onSubmit} />;
    case 'openText':
      return <OpenText exercise={exercise} onSubmit={onSubmit} />;
    default: {
      const _exhaustive: never = exercise;
      return _exhaustive;
    }
  }
}
