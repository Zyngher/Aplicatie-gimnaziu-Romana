import { describe, it, expect, beforeEach, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { AuthContext, GUEST_AUTH_VALUE } from '../../lib/authContext';
import { NavigationProvider, useNavigation } from '../../lib/navigation';
import { getManifest, getSetById } from '../../lib/content-loader';
import { getLastSelectedEmoteId, getStickerCollection } from '../../lib/stickerCollection';
import { markExerciseCompleted, markOpenTextSelfCheck, buildProgressKey } from '../../lib/progress';
import { Home } from './Home';
import styles from './Home.module.css';

beforeEach(() => {
  window.localStorage.clear();
});

function completeAuthoredSet(setId: string) {
  const set = getSetById(setId);
  const progressKey = buildProgressKey('ortograme', set.id);
  for (const exercise of set.exercises) {
    if (exercise.responseMode === 'openText') {
      markOpenTextSelfCheck(progressKey, exercise.id, true);
    } else {
      markExerciseCompleted(progressKey, exercise.id);
    }
  }
}

function CurrentScreenProbe() {
  const navigation = useNavigation();
  return <p data-testid="current">{navigation.current.name}</p>;
}

describe('Home (selector de unități)', () => {
  it('afiseaza toate cele 3 unitati', () => {
    render(<NavigationProvider><Home /></NavigationProvider>);
    expect(screen.getByText('Ortograme')).toBeInTheDocument();
    expect(screen.getByText('Sinonime și Antonime')).toBeInTheDocument();
    expect(screen.getByText('Literatură')).toBeInTheDocument();
  });

  it('numarul de seturi Ortograme vine din manifest, nu e scris de mana', () => {
    // Regresie (2026-10-01): textul spunea "20 de seturi" si dupa ce s-a adaugat set-21.
    render(<NavigationProvider><Home /></NavigationProvider>);
    const count = getManifest().sets.length;
    expect(screen.getByRole('button', { name: /ortograme/i })).toHaveTextContent(`${count} de seturi de exersat`);
  });

  it('doar Literatura e dezactivata, cu eticheta "in curand"', () => {
    render(<NavigationProvider><Home /></NavigationProvider>);
    expect(screen.getByRole('button', { name: /ortograme/i })).not.toBeDisabled();
    expect(screen.getByRole('button', { name: /sinonime și antonime/i })).not.toBeDisabled();
    expect(screen.getByRole('button', { name: /literatură/i })).toBeDisabled();
    expect(screen.getAllByText(/în curând/i)).toHaveLength(1);
  });

  it('click pe Ortograme navigheaza la ortogrameHome', async () => {
    const user = userEvent.setup();
    render(
      <NavigationProvider>
        <Home />
        <CurrentScreenProbe />
      </NavigationProvider>,
    );
    await user.click(screen.getByRole('button', { name: /ortograme/i }));
    expect(screen.getByTestId('current')).toHaveTextContent('ortogrameHome');
  });

  it('click pe Sinonime si Antonime navigheaza la sinonimeAntonimeHome', async () => {
    const user = userEvent.setup();
    render(
      <NavigationProvider>
        <Home />
        <CurrentScreenProbe />
      </NavigationProvider>,
    );
    await user.click(screen.getByRole('button', { name: /sinonime și antonime/i }));
    expect(screen.getByTestId('current')).toHaveTextContent('sinonimeAntonimeHome');
  });

  it('foloseste clasele temei vizuale pe ecran si pe titlu', () => {
    const { container } = render(<NavigationProvider><Home /></NavigationProvider>);
    expect(container.firstElementChild).toHaveClass(styles.screen);
    expect(screen.getByRole('heading', { level: 1 })).toHaveClass(styles.title);
  });

  it('afiseaza colectia de stickere pe pagina principala si actualizeaza numarul cand un set cu personaj ajunge la 100%', () => {
    const totalStickers = getStickerCollection().length;
    expect(totalStickers).toBe(9);
    const { unmount } = render(<NavigationProvider><Home /></NavigationProvider>);
    expect(screen.getByText(`Stickerele tale (0 / ${totalStickers})`)).toBeInTheDocument();
    unmount();

    completeAuthoredSet('set-01-i-a-circumflex');
    render(<NavigationProvider><Home /></NavigationProvider>);
    expect(screen.getByText(`Stickerele tale (1 / ${totalStickers})`)).toBeInTheDocument();
  });

  it('click pe un sticker blocat sau deblocat afiseaza mesajul motivant sau deviza personajului', async () => {
    const user = userEvent.setup();
    completeAuthoredSet('set-01-i-a-circumflex');
    render(<NavigationProvider><Home /></NavigationProvider>);

    expect(screen.getByText(/cum folosești emoji-urile/i)).toBeInTheDocument();

    const lockedSticker = screen.getByRole('button', { name: /pepenele vesel/i });
    await user.click(lockedSticker);
    expect(screen.getByRole('status')).toHaveTextContent(/termină 100% setul/i);
    expect(screen.getByRole('status')).toHaveTextContent('Pepenele Vesel');
    expect(getLastSelectedEmoteId()).toBeNull();

    const unlockedSticker = screen.getByRole('button', { name: /frogo-gnom/i });
    await user.click(unlockedSticker);
    expect(screen.getByRole('status')).toHaveTextContent(/păzește regulile cu pălăria lui roșie\./i);
    expect(screen.getByRole('status')).toHaveTextContent(/roata de emoji-uri/i);
    expect(getLastSelectedEmoteId()).toBe('char-frogo-gnom');
  });

  it('afiseaza bara de cont in mod vizitator si navigheaza la ecranul de cont', async () => {
    const user = userEvent.setup();
    render(
      <NavigationProvider>
        <Home />
        <CurrentScreenProbe />
      </NavigationProvider>,
    );
    await user.click(screen.getByRole('button', { name: /intră \/ salvează progresul/i }));
    expect(screen.getByTestId('current')).toHaveTextContent('account');
  });

  it('afiseaza salutul elevului activ si bannerul de salvare a progresului vizitator', async () => {
    const user = userEvent.setup();
    const mergeGuestIntoActiveProfile = vi.fn().mockResolvedValue(undefined);

    render(
      <AuthContext.Provider
        value={{
          ...GUEST_AUTH_VALUE,
          configured: true,
          user: {
            uid: 'u1',
            email: 'prof@scoala.ro',
            displayName: null,
            providerIds: ['password'],
            isAnonymous: false,
          },
          account: {
            role: 'teacher',
            displayName: 'Prof',
            createdAt: '2026-12-14T00:00:00.000Z',
            updatedAt: '2026-12-14T00:00:00.000Z',
          },
          activeProfile: {
            id: 'p1',
            vaultId: 'a'.repeat(64),
            studentCode: 'andrei',
            nickname: 'Andrei',
            hasPin: false,
            progress: {},
            createdAt: '2026-12-14T00:00:00.000Z',
            updatedAt: '2026-12-14T00:00:00.000Z',
          },
          syncStatus: 'saved',
          hasPendingGuestMerge: true,
          mergeGuestIntoActiveProfile,
        }}
      >
        <NavigationProvider>
          <Home />
        </NavigationProvider>
      </AuthContext.Provider>,
    );

    expect(screen.getByText(/salut,/i)).toHaveTextContent('Salut, Andrei!');
    await user.click(screen.getByRole('button', { name: /salvează pe profil/i }));
    expect(mergeGuestIntoActiveProfile).toHaveBeenCalledTimes(1);
  });
});
