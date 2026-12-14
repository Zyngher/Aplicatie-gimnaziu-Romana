import type { Screen } from './navigation';
import { getSetById } from './content-loader';
import {
  buildProgressKey,
  markExerciseCompleted,
  markOpenTextSelfCheck,
  replaceActiveProgress,
  setActiveProgressNamespace,
} from './progress';

const DEMO_COMPLETED_SET_IDS = [
  'set-01-i-a-circumflex',
  'set-02-m-inainte-de-b-p',
  'set-03-consoane-vocale-duble',
  'set-04-scrierea-cu-nn',
  'set-05-intr-o-dintr-o-printr-o',
  'set-06-sa-sau-ia-iau',
  'set-07-la-sai-nea-neam',
  'set-08-mai-sar-iar-nai-cai',
  'set-09-cai-ceai-deal-cam-car',
] as const;

export function initDevDemoSession(): Screen[] {
  setActiveProgressNamespace('dev-demo');
  replaceActiveProgress({});

  for (const setId of DEMO_COMPLETED_SET_IDS) {
    const set = getSetById(setId);
    const key = buildProgressKey('ortograme', set.id);
    for (const exercise of set.exercises) {
      if (exercise.responseMode === 'openText') {
        markOpenTextSelfCheck(key, exercise.id, true);
      } else {
        markExerciseCompleted(key, exercise.id);
      }
    }
  }

  return [
    { name: 'home' },
    { name: 'ortogrameHome' },
    { name: 'setDetail', setId: 'set-01-i-a-circumflex' },
    { name: 'setComplete', setId: 'set-01-i-a-circumflex' },
  ];
}
