import { useNavigation } from '../lib/navigation';
import { HomeIcon } from './NotebookIcons';
import styles from './HomeButton.module.css';

export function HomeButton() {
  const navigation = useNavigation();
  return (
    <button type="button" className={styles.button} onClick={() => navigation.goHome()}>
      <HomeIcon size={16} />
      <span>Acasă</span>
    </button>
  );
}
