import { describe, it, expect, beforeEach } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { NavigationProvider, useNavigation, type Screen } from '../../lib/navigation';
import { SetDetail } from './SetDetail';
import styles from './SetDetail.module.css';
import { markExerciseCompleted } from '../../lib/progress';

function CurrentScreenProbe() {
  const navigation = useNavigation();
  return <p data-testid="current">{JSON.stringify(navigation.current)}</p>;
}

const initialStack: Screen[] = [{ name: 'home' }, { name: 'setDetail', setId: 'set-06-sa-sau-ia-iau' }];

describe('SetDetail', () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  it('afiseaza regula si exemplele contrastive pentru fiecare pereche', () => {
    render(<NavigationProvider initialStack={initialStack}><SetDetail /></NavigationProvider>);
    expect(screen.getByText(/adjectiv posesiv/i)).toBeInTheDocument();
    expect(screen.getByText(/ruta sa \(a lui\) de călătorie/i)).toBeInTheDocument();
  });

  it('fix #7: etapele exercitiilor apar in romana, nu ca enum englezesc', () => {
    render(<NavigationProvider initialStack={initialStack}><SetDetail /></NavigationProvider>);
    // Set 6 are mai multe exerciții "guided" (Ghidat) — getAllByText, nu getByText, pentru că
    // mai multe potriviri sunt corecte și așteptate aici, nu o eroare de ambiguitate.
    expect(screen.getAllByText(/ghidat/i).length).toBeGreaterThan(0);
    expect(screen.queryByText(/^guided$/)).not.toBeInTheDocument();
    expect(screen.queryByText(/^independent$/)).not.toBeInTheDocument();
  });

  it('click pe un exercitiu navigheaza la ExerciseScreen cu indexul corect', async () => {
    const user = userEvent.setup();
    render(
      <NavigationProvider initialStack={initialStack}>
        <SetDetail />
        <CurrentScreenProbe />
      </NavigationProvider>,
    );
    // Set 6 are 2 exerciții "Ghidat" cu exact același text afișat ("Ghidat — Alege forma
    // corectă."), la fel ca in App.test.tsx — getAllByRole, alegem primul (ex-set06-mcq-01,
    // exerciseIndex 0, verificat mai jos).
    await user.click(screen.getAllByRole('button', { name: 'Ghidat — Alege forma corectă.' })[0]);
    expect(screen.getByTestId('current')).toHaveTextContent('"name":"exercise"');
    expect(screen.getByTestId('current')).toHaveTextContent('"exerciseIndex":0');
  });

  it('foloseste clasele temei vizuale pe ecran, titlu si exemplele contrastive', () => {
    const { container } = render(<NavigationProvider initialStack={initialStack}><SetDetail /></NavigationProvider>);
    expect(container.firstElementChild).toHaveClass(styles.screen);
    expect(screen.getByRole('heading', { level: 1 })).toHaveClass(styles.title);
  });

  it('arata o bifa langa exercitiile deja completate', () => {
    markExerciseCompleted('ortograme:set-06-sa-sau-ia-iau', 'ex-set06-mcq-01');
    render(<NavigationProvider initialStack={initialStack}><SetDetail /></NavigationProvider>);
    const completedButtons = screen.getAllByRole('button', { name: /completat/i });
    expect(completedButtons.length).toBeGreaterThanOrEqual(1);
    const visualMark = completedButtons[0].querySelector('[aria-hidden="true"]');
    expect(visualMark).toHaveTextContent('✓');
  });

  it('pastreaza ierarhia de heading-uri h1 -> h2 (Exercitii, Ce trebuie sa stii) -> h3 in ordine DOM', () => {
    render(<NavigationProvider initialStack={initialStack}><SetDetail /></NavigationProvider>);
    const exercisesHeading = screen.getByRole('heading', { level: 2, name: 'Exerciții' });
    const rulesHeading = screen.getByRole('heading', { level: 2, name: 'Ce trebuie să știi' });
    const firstExerciseButton = screen.getAllByRole('button', { name: /ghidat/i })[0];
    const pairHeadings = screen.getAllByRole('heading', { level: 3 });

    expect(pairHeadings.length).toBeGreaterThan(0);
    expect(
      exercisesHeading.compareDocumentPosition(firstExerciseButton) & Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();
    expect(
      firstExerciseButton.compareDocumentPosition(rulesHeading) & Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();
    expect(
      rulesHeading.compareDocumentPosition(pairHeadings[0]) & Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();
  });
});
