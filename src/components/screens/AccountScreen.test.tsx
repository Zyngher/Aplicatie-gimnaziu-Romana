import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { AuthContext, GUEST_AUTH_VALUE, type AuthContextValue } from '../../lib/authContext';
import { NavigationProvider, useNavigation } from '../../lib/navigation';
import { AccountScreen } from './AccountScreen';
import type { KidProfile } from '../../types/auth';

function CurrentScreenProbe() {
  const nav = useNavigation();
  return <p data-testid="current">{nav.current.name}</p>;
}

function makeAuth(overrides: Partial<AuthContextValue> = {}): AuthContextValue {
  return {
    ...GUEST_AUTH_VALUE,
    configured: true,
    ...overrides,
  };
}

function renderAccount(authOverrides: Partial<AuthContextValue> = {}) {
  const value = makeAuth(authOverrides);
  return render(
    <AuthContext.Provider value={value}>
      <NavigationProvider initialStack={[{ name: 'home' }, { name: 'account' }]}>
        <AccountScreen />
        <CurrentScreenProbe />
      </NavigationProvider>
    </AuthContext.Provider>,
  );
}

describe('AccountScreen', () => {
  it('afiseaza fallback prietenos cand Firebase nu e configurat', () => {
    renderAccount({ configured: false });
    expect(screen.getByText(/autentificare neconfigurată/i)).toBeInTheDocument();
  });

  it('permite elevului sa intre direct cu nume de utilizator si PIN pe pad-ul virtual', async () => {
    const user = userEvent.setup();
    const signInAsStudent = vi
      .fn()
      .mockResolvedValueOnce({
        ok: false,
        error: 'Numele de utilizator sau PIN-ul nu se potrivesc.',
      })
      .mockResolvedValueOnce({ ok: true });

    renderAccount({ signInAsStudent });

    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('Intră ca elev');
    await user.type(screen.getByLabelText(/nume de utilizator/i), 'Pop Dorin');
    await user.click(screen.getByRole('button', { name: '0' }));
    await user.click(screen.getByRole('button', { name: '0' }));
    await user.click(screen.getByRole('button', { name: '0' }));
    await user.click(screen.getByRole('button', { name: '0' }));
    await user.click(screen.getByRole('button', { name: /^intră ca elev$/i }));

    expect(signInAsStudent).toHaveBeenCalledWith('Pop Dorin', '0000');
    expect(screen.getByRole('alert')).toHaveTextContent(/nu se potrivesc/i);

    await user.click(screen.getByRole('button', { name: /^șterge$/i }));
    await user.click(screen.getByRole('button', { name: '1' }));
    await user.click(screen.getByRole('button', { name: '2' }));
    await user.click(screen.getByRole('button', { name: '3' }));
    await user.click(screen.getByRole('button', { name: '4' }));
    await user.click(screen.getByRole('button', { name: /^intră ca elev$/i }));
    expect(signInAsStudent).toHaveBeenLastCalledWith('Pop Dorin', '1234');
    expect(screen.getByTestId('current')).toHaveTextContent('home');
  });

  it('afiseaza rezumatul profilului pentru un elev conectat si buton de iesire', async () => {
    const user = userEvent.setup();
    const signOutAccount = vi.fn().mockResolvedValue(undefined);

    renderAccount({
      user: { uid: 'anon1', email: null, displayName: null, providerIds: [], isAnonymous: true },
      isStudentSession: true,
      activeProfile: {
        id: 'p1',
        vaultId: 'a'.repeat(64),
        studentCode: 'pop dorin',
        nickname: 'Pop Dorin',
        hasPin: true,
        progress: {},
        createdAt: '2026-12-14T10:00:00.000Z',
        updatedAt: '2026-12-14T10:00:00.000Z',
      },
      signOutAccount,
    });

    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('Salut, Pop Dorin!');
    expect(screen.getByText(/nume de utilizator: pop dorin/i)).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /ieși din profil/i }));
    expect(signOutAccount).toHaveBeenCalledTimes(1);
  });

  it('permite autentificare adult cu email/parola, Google si resetare parola', async () => {
    const user = userEvent.setup();
    const signInWithEmail = vi.fn().mockResolvedValue(undefined);
    const signInWithGoogle = vi.fn().mockResolvedValue(undefined);
    const sendResetEmail = vi.fn().mockResolvedValue(undefined);

    renderAccount({ signInWithEmail, signInWithGoogle, sendResetEmail });

    await user.click(screen.getByRole('tab', { name: /părinte \/ profesor/i }));

    await user.click(screen.getByRole('button', { name: /continuă cu google/i }));
    expect(signInWithGoogle).toHaveBeenCalledTimes(1);

    await user.type(screen.getByLabelText(/email părinte \/ profesor/i), 'prof@scoala.ro');
    await user.type(screen.getByLabelText(/parolă/i), 'parola123');
    await user.click(screen.getByRole('button', { name: /^intră în cont$/i }));
    expect(signInWithEmail).toHaveBeenCalledWith('prof@scoala.ro', 'parola123');

    await user.click(screen.getByRole('tab', { name: /ai uitat parola/i }));
    await user.click(screen.getByRole('button', { name: /trimite link de resetare/i }));
    expect(sendResetEmail).toHaveBeenCalledWith('prof@scoala.ro');
    expect(screen.getByRole('status')).toHaveTextContent(/linkul de resetare/i);
  });

  it('cere alegerea rolului (Parinte / Profesor) la primul login Google', async () => {
    const user = userEvent.setup();
    const saveAccountRole = vi.fn().mockResolvedValue(undefined);

    renderAccount({
      user: {
        uid: 'u1',
        email: 'prof@scoala.ro',
        displayName: 'Elena',
        providerIds: ['google.com'],
        isAnonymous: false,
      },
      account: null,
      saveAccountRole,
    });

    await user.click(screen.getByLabelText(/profesor/i));
    await user.click(screen.getByRole('button', { name: /continuă/i }));
    expect(saveAccountRole).toHaveBeenCalledWith('teacher', '');
  });

  it('afiseaza profilurile elevilor si cere PIN cand profilul are PIN', async () => {
    const user = userEvent.setup();
    const selectProfile = vi
      .fn()
      .mockResolvedValueOnce({ ok: false, error: 'PIN incorect.' })
      .mockResolvedValueOnce({ ok: true });

    const profiles: KidProfile[] = [
      {
        id: 'p1',
        vaultId: 'a'.repeat(64),
        studentCode: 'pop dorin',
        nickname: 'Pop Dorin',
        hasPin: true,
        progress: {},
        createdAt: '2026-12-14T10:00:00.000Z',
        updatedAt: '2026-12-14T10:00:00.000Z',
      },
      {
        id: 'p2',
        vaultId: 'b'.repeat(64),
        studentCode: 'maria',
        nickname: 'Maria',
        hasPin: false,
        progress: {},
        createdAt: '2026-12-14T10:01:00.000Z',
        updatedAt: '2026-12-14T10:01:00.000Z',
      },
    ];

    renderAccount({
      user: {
        uid: 'u1',
        email: 'prof@scoala.ro',
        displayName: 'Prof',
        providerIds: ['password'],
        isAnonymous: false,
      },
      account: {
        role: 'teacher',
        displayName: 'Prof. Ionescu',
        createdAt: '2026-12-14T09:00:00.000Z',
        updatedAt: '2026-12-14T09:00:00.000Z',
      },
      profiles,
      selectProfile,
    });

    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('Elevii mei');

    await user.click(screen.getByRole('button', { name: /pop dorin/i }));
    expect(screen.getByLabelText(/pin pentru pop dorin/i)).toBeInTheDocument();

    await user.type(screen.getByLabelText(/pin pentru pop dorin/i), '0000');
    await user.click(screen.getByRole('button', { name: /^intră$/i }));
    expect(screen.getByRole('alert')).toHaveTextContent('PIN incorect.');

    await user.clear(screen.getByLabelText(/pin pentru pop dorin/i));
    await user.type(screen.getByLabelText(/pin pentru pop dorin/i), '1234');
    await user.click(screen.getByRole('button', { name: /^intră$/i }));
    expect(selectProfile).toHaveBeenLastCalledWith('p1', '1234');
    expect(screen.getByTestId('current')).toHaveTextContent('home');
  });

  it('afiseaza direct butoanele Resetează PIN, Editează numele și Șterge profilul pe cardul elevului', async () => {
    const user = userEvent.setup();
    const changeProfilePin = vi.fn().mockResolvedValue(undefined);
    const renameProfile = vi.fn().mockResolvedValue(undefined);
    const removeProfile = vi.fn().mockResolvedValue(undefined);

    const profiles: KidProfile[] = [
      {
        id: 'p1',
        vaultId: 'a'.repeat(64),
        studentCode: 'andrei',
        nickname: 'Andrei',
        hasPin: true,
        progress: {},
        createdAt: '2026-12-14T10:00:00.000Z',
        updatedAt: '2026-12-14T10:00:00.000Z',
      },
    ];

    renderAccount({
      user: {
        uid: 'u1',
        email: 'parinte@exemplu.ro',
        displayName: null,
        providerIds: ['password'],
        isAnonymous: false,
      },
      account: {
        role: 'parent',
        displayName: '',
        createdAt: '2026-12-14T09:00:00.000Z',
        updatedAt: '2026-12-14T09:00:00.000Z',
      },
      profiles,
      changeProfilePin,
      renameProfile,
      removeProfile,
    });

    await user.click(screen.getByRole('button', { name: /resetează pin/i }));
    await user.type(screen.getByLabelText(/pin nou pentru andrei/i), '4321');
    await user.click(screen.getByRole('button', { name: /salvează pin/i }));
    expect(changeProfilePin).toHaveBeenCalledWith('p1', '4321');

    await user.click(screen.getByRole('button', { name: /editează numele/i }));
    const nameInput = screen.getByLabelText(/nume nou pentru andrei/i);
    await user.clear(nameInput);
    await user.type(nameInput, 'Andrei 5A');
    await user.type(screen.getByLabelText(/pin la redenumire pentru andrei/i), '5678');
    await user.click(screen.getByRole('button', { name: /^salvează$/i }));
    expect(renameProfile).toHaveBeenCalledWith('p1', 'Andrei 5A', '5678');

    await user.click(screen.getByRole('button', { name: /șterge profilul/i }));
    await user.click(screen.getByRole('button', { name: /da, șterge/i }));
    expect(removeProfile).toHaveBeenCalledWith('p1');
  });
});
